/**
 * React Context that keeps the signed-in user's timesheet entries in sync
 * with AsyncStorage, and calculates weekly totals + today's reminder automatically.
 */

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { TimesheetEntry, TimesheetFormValues, WeeklySummary } from '../types/timesheet';
import {
  deleteEntry as deleteEntryRequest,
  fetchEntries,
  isSimulatingError,
  setSimulateError as setServiceSimulateError,
  submitEntry as submitEntryRequest,
} from '../services/timesheets';
import { calculateWeeklySummary, hasEntryForToday } from '../utils/time';
import { useAuth } from './AuthContext';

interface TimesheetContextValue {
  entries: TimesheetEntry[];
  weeklySummary: WeeklySummary;
  submittedToday: boolean;
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  simulateError: boolean;
  toggleSimulateError: () => void;
  refreshEntries: () => Promise<void>;
  addEntry: (values: TimesheetFormValues) => Promise<boolean>;
  removeEntry: (entryId: string) => Promise<void>;
  clearError: () => void;
}

const TimesheetContext = createContext<TimesheetContextValue | undefined>(undefined);

export function TimesheetProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [entries, setEntries] = useState<TimesheetEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [simulateError, setSimulateError] = useState(isSimulatingError());

  const loadForUser = useCallback(async (userId: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const saved = await fetchEntries(userId);
      setEntries(saved);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load timesheets.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.id) {
      loadForUser(user.id);
    } else {
      setEntries([]);
      setError(null);
      setIsLoading(false);
    }
  }, [user?.id, loadForUser]);

  const refreshEntries = useCallback(async () => {
    if (!user?.id) return;
    await loadForUser(user.id);
  }, [user?.id, loadForUser]);

  const addEntry = useCallback(
    async (values: TimesheetFormValues): Promise<boolean> => {
      if (!user) return false;
      setIsSaving(true);
      setError(null);
      try {
        const updated = await submitEntryRequest(user.id, user.hourlyRate, values);
        setEntries(updated);
        return true;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to save timesheet.';
        setError(message);
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [user]
  );

  const removeEntry = useCallback(
    async (entryId: string): Promise<void> => {
      if (!user) return;
      setIsSaving(true);
      setError(null);
      try {
        const updated = await deleteEntryRequest(user.id, entryId);
        setEntries(updated);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to delete entry.';
        setError(message);
      } finally {
        setIsSaving(false);
      }
    },
    [user]
  );

  const toggleSimulateError = useCallback(() => {
    setSimulateError((prev) => {
      const next = !prev;
      setServiceSimulateError(next);
      return next;
    });
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const weeklySummary = useMemo(() => calculateWeeklySummary(entries), [entries]);
  const submittedToday = useMemo(() => hasEntryForToday(entries), [entries]);

  const value = useMemo<TimesheetContextValue>(
    () => ({
      entries,
      weeklySummary,
      submittedToday,
      isLoading,
      isSaving,
      error,
      simulateError,
      toggleSimulateError,
      refreshEntries,
      addEntry,
      removeEntry,
      clearError,
    }),
    [
      entries,
      weeklySummary,
      submittedToday,
      isLoading,
      isSaving,
      error,
      simulateError,
      toggleSimulateError,
      refreshEntries,
      addEntry,
      removeEntry,
      clearError,
    ]
  );

  return (
    <TimesheetContext.Provider value={value}>{children}</TimesheetContext.Provider>
  );
}

export function useTimesheets(): TimesheetContextValue {
  const ctx = useContext(TimesheetContext);
  if (!ctx) {
    throw new Error('useTimesheets must be used inside TimesheetProvider.');
  }
  return ctx;
}
