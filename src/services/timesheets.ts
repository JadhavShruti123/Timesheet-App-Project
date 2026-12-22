/**
 * Local mock timesheet service.
 * Stores entries safely on the device via AsyncStorage and adds a short
 * delay so loading spinners, disabled buttons, and error/retry states are visible.
 */

import { TimesheetEntry, TimesheetFormValues } from '../types/timesheet';
import { calculatePay, formatTime12Hour, validateTimesheetForm } from '../utils/time';
import { loadTimesheetEntries, saveTimesheetEntries } from './storage';

let simulateError = false;

export function setSimulateError(enabled: boolean): void {
  simulateError = enabled;
}

export function isSimulatingError(): boolean {
  return simulateError;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sortEntriesNewestFirst(entries: TimesheetEntry[]): TimesheetEntry[] {
  return [...entries].sort((a, b) => {
    const dateCompare = b.date.localeCompare(a.date);
    if (dateCompare !== 0) return dateCompare;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export async function fetchEntries(userId: string): Promise<TimesheetEntry[]> {
  await delay(300);

  if (simulateError) {
    throw new Error('Could not reach the server (simulated error). Tap Retry.');
  }

  const saved = await loadTimesheetEntries(userId);
  return sortEntriesNewestFirst(saved);
}

export async function submitEntry(
  userId: string,
  hourlyRate: number,
  values: TimesheetFormValues
): Promise<TimesheetEntry[]> {
  await delay(350);

  if (simulateError) {
    throw new Error('Failed to submit timesheet (simulated error). Please try again.');
  }

  const validation = validateTimesheetForm(values);
  if (!validation.isValid) {
    const firstError =
      validation.errors.date ||
      validation.errors.startTime ||
      validation.errors.endTime ||
      validation.errors.unpaidBreakMinutes ||
      'Please fix the highlighted errors.';
    throw new Error(firstError);
  }

  const newEntry: TimesheetEntry = {
    id: `ts_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    userId,
    date: values.date.trim(),
    startTime: formatTime12Hour(values.startTime),
    endTime: formatTime12Hour(values.endTime),
    unpaidBreakMinutes: validation.parsedBreakMinutes,
    totalMinutes: validation.totalMinutes,
    estimatedPay: calculatePay(validation.totalMinutes, hourlyRate),
    note: values.note.trim() || undefined,
    status: 'Submitted',
    createdAt: new Date().toISOString(),
  };

  const existing = await loadTimesheetEntries(userId);
  const updated = sortEntriesNewestFirst([newEntry, ...existing]);
  await saveTimesheetEntries(userId, updated);
  return updated;
}

export async function deleteEntry(
  userId: string,
  entryId: string
): Promise<TimesheetEntry[]> {
  await delay(250);

  const existing = await loadTimesheetEntries(userId);
  const updated = sortEntriesNewestFirst(existing.filter((item) => item.id !== entryId));
  await saveTimesheetEntries(userId, updated);
  return updated;
}
