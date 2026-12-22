/**
 * Device persistence layer.
 * - Small secrets (auth token + basic user session) -> Expo SecureStore (localStorage on web)
 * - Growing list of timesheet entries -> AsyncStorage (no 2 KB native size limit)
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { AuthSession, TimesheetEntry } from '../types/timesheet';

const SESSION_KEY = 'nexbrix_timesheet_session_v1';
const entriesKey = (userId: string) => `nexbrix_timesheet_entries_v1_${userId}`;

function hasWebStorage(): boolean {
  return (
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    typeof window.localStorage !== 'undefined'
  );
}

export async function saveAuthSession(session: AuthSession): Promise<void> {
  const serialized = JSON.stringify(session);

  if (hasWebStorage()) {
    window.localStorage.setItem(SESSION_KEY, serialized);
    return;
  }

  const secureAvailable = await SecureStore.isAvailableAsync();
  if (secureAvailable) {
    await SecureStore.setItemAsync(SESSION_KEY, serialized);
  } else {
    await AsyncStorage.setItem(SESSION_KEY, serialized);
  }
}

export async function loadAuthSession(): Promise<AuthSession | null> {
  try {
    let raw: string | null = null;

    if (hasWebStorage()) {
      raw = window.localStorage.getItem(SESSION_KEY);
    } else {
      const secureAvailable = await SecureStore.isAvailableAsync();
      raw = secureAvailable
        ? await SecureStore.getItemAsync(SESSION_KEY)
        : await AsyncStorage.getItem(SESSION_KEY);
    }

    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed?.token || !parsed?.user?.id) return null;
    return parsed;
  } catch (error) {
    console.warn('Could not read saved session:', error);
    return null;
  }
}

export async function clearAuthSession(): Promise<void> {
  try {
    if (hasWebStorage()) {
      window.localStorage.removeItem(SESSION_KEY);
      return;
    }

    const secureAvailable = await SecureStore.isAvailableAsync();
    if (secureAvailable) {
      await SecureStore.deleteItemAsync(SESSION_KEY);
    } else {
      await AsyncStorage.removeItem(SESSION_KEY);
    }
  } catch (error) {
    console.warn('Could not clear saved session:', error);
  }
}

export async function loadTimesheetEntries(userId: string): Promise<TimesheetEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(entriesKey(userId));
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TimesheetEntry[]) : [];
  } catch (error) {
    console.warn('Could not load saved timesheets:', error);
    return [];
  }
}

export async function saveTimesheetEntries(
  userId: string,
  entries: TimesheetEntry[]
): Promise<void> {
  await AsyncStorage.setItem(entriesKey(userId), JSON.stringify(entries));
}
