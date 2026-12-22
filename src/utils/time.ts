/**
 * Pure time, break deduction, validation, pay, and weekly summary helpers.
 * All date handling uses the device's LOCAL timezone (safe for IST and other zones).
 * Zero React or UI code lives here, so every function is easy to test and explain.
 */

import type {
  TimesheetEntry,
  TimesheetFormErrors,
  TimesheetFormValues,
  TimesheetValidationResult,
  WeeklySummary,
} from '../types/timesheet';

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_12H_PATTERN = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i;
const LEGACY_24H_PATTERN = /^(\d{2}):(\d{2})$/;
const WHOLE_NUMBER_PATTERN = /^\d+$/;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Formats a Date object as local YYYY-MM-DD (avoids UTC date shifting).
 */
export function formatLocalDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function getTodayLocalDate(): string {
  return formatLocalDate(new Date());
}

/**
 * Strictly parses a YYYY-MM-DD string into a local Date at midnight.
 * Rejects impossible calendar dates such as 2026-02-31.
 */
export function parseLocalDate(dateStr: string): Date | null {
  const trimmed = dateStr.trim();
  const match = DATE_PATTERN.exec(trimmed);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const parsed = new Date(year, month - 1, day, 0, 0, 0, 0);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }

  return parsed;
}

/**
 * Formats a YYYY-MM-DD string for display (e.g., "Sat, Dec 19, 2026").
 */
export function formatDisplayDate(dateStr: string): string {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return dateStr;

  return parsed.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Parses a strict 12-hour hh:mm AM/PM string (e.g. "09:00 AM", "5:30 pm")
 * into minutes since midnight (0 to 1439).
 * Rejects 24-hour times, hours outside 1–12, and missing AM/PM.
 */
export function parseTimeToMinutes(timeStr: string): number | null {
  const trimmed = timeStr.trim();
  const match = TIME_12H_PATTERN.exec(trimmed);
  if (!match) return null;

  const hours12 = Number(match[1]);
  const minutes = Number(match[2]);
  const period = match[3].toUpperCase();

  if (hours12 < 1 || hours12 > 12 || minutes < 0 || minutes > 59) {
    return null;
  }

  let hours24 = hours12 % 12; // 12 AM -> 0, 12 PM -> 12 after adding 12 below
  if (period === 'PM') {
    hours24 += 12;
  }

  return hours24 * 60 + minutes;
}

/**
 * Formats minutes since midnight (0 to 1439) as "hh:mm AM/PM".
 */
export function formatMinutesTo12Hour(minutesSinceMidnight: number): string {
  const normalized = ((Math.round(minutesSinceMidnight) % 1440) + 1440) % 1440;
  const hours24 = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;

  return `${pad2(hours12)}:${pad2(minutes)} ${period}`;
}

/**
 * Normalizes a valid 12-hour time string to "hh:mm AM/PM".
 * Also converts previously saved 24-hour strings (e.g. "17:30") for display.
 */
export function formatTime12Hour(timeStr: string): string {
  const parsed = parseTimeToMinutes(timeStr);
  if (parsed !== null) {
    return formatMinutesTo12Hour(parsed);
  }

  const legacyMatch = LEGACY_24H_PATTERN.exec(timeStr.trim());
  if (legacyMatch) {
    const hours = Number(legacyMatch[1]);
    const minutes = Number(legacyMatch[2]);
    if (hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59) {
      return formatMinutesTo12Hour(hours * 60 + minutes);
    }
  }

  return timeStr.trim();
}

/**
 * Calculates net worked minutes after subtracting the unpaid break.
 * Returns 0 if either time is invalid or end time is not after start time.
 */
export function calculateNetMinutes(
  startTime: string,
  endTime: string,
  unpaidBreakMinutes: number
): number {
  const start = parseTimeToMinutes(startTime);
  const end = parseTimeToMinutes(endTime);

  if (start === null || end === null || end <= start) {
    return 0;
  }

  const safeBreak = Number.isFinite(unpaidBreakMinutes) && unpaidBreakMinutes > 0
    ? unpaidBreakMinutes
    : 0;

  return Math.max(0, end - start - safeBreak);
}

/**
 * Formats minutes as readable hours and minutes (e.g., "7h 30m", "8h", "45m").
 */
export function formatDuration(totalMinutes: number): string {
  if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) {
    return '0m';
  }

  const rounded = Math.round(totalMinutes);
  const hours = Math.floor(rounded / 60);
  const minutes = rounded % 60;

  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

/**
 * Formats minutes as decimal hours (e.g., "7.50 hrs").
 */
export function formatDecimalHours(totalMinutes: number): string {
  if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) {
    return '0.00 hrs';
  }
  return `${(totalMinutes / 60).toFixed(2)} hrs`;
}

/**
 * Calculates pay in INR (₹) rounded to 2 decimal places.
 */
export function calculatePay(totalMinutes: number, hourlyRate: number): number {
  if (
    !Number.isFinite(totalMinutes) ||
    !Number.isFinite(hourlyRate) ||
    totalMinutes <= 0 ||
    hourlyRate <= 0
  ) {
    return 0;
  }

  return Math.round((totalMinutes / 60) * hourlyRate * 100) / 100;
}

export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `₹${safe.toFixed(2)}`;
}

/**
 * Validates every field in the timesheet form and returns clear error messages.
 */
export function validateTimesheetForm(
  values: TimesheetFormValues
): TimesheetValidationResult {
  const errors: TimesheetFormErrors = {};

  // 1. Date validation
  const dateTrimmed = values.date.trim();
  if (!dateTrimmed) {
    errors.date = 'Date is required (use YYYY-MM-DD).';
  } else if (!parseLocalDate(dateTrimmed)) {
    errors.date = 'Enter a valid date in YYYY-MM-DD format (e.g. 2026-12-19).';
  }

  // 2. Start time validation
  const startTrimmed = values.startTime.trim();
  const startMinutes = startTrimmed ? parseTimeToMinutes(startTrimmed) : null;
  if (!startTrimmed) {
    errors.startTime = 'Start time is required (use 12-hour hh:mm AM/PM).';
  } else if (startMinutes === null) {
    errors.startTime = 'Enter a valid 12-hour time (e.g. 09:00 AM).';
  }

  // 3. End time validation
  const endTrimmed = values.endTime.trim();
  const endMinutes = endTrimmed ? parseTimeToMinutes(endTrimmed) : null;
  if (!endTrimmed) {
    errors.endTime = 'End time is required (use 12-hour hh:mm AM/PM).';
  } else if (endMinutes === null) {
    errors.endTime = 'Enter a valid 12-hour time (e.g. 05:30 PM).';
  } else if (startMinutes !== null && endMinutes <= startMinutes) {
    errors.endTime = 'End time must be later than start time.';
  }

  // 4. Unpaid break validation (catches blank, letters, decimals, negative, too long)
  const breakTrimmed = values.unpaidBreakMinutes.trim();
  let parsedBreakMinutes = 0;

  if (!breakTrimmed) {
    errors.unpaidBreakMinutes = 'Enter unpaid break in minutes (type 0 if none).';
  } else if (!WHOLE_NUMBER_PATTERN.test(breakTrimmed)) {
    errors.unpaidBreakMinutes = 'Break must be a whole number of minutes (0 or more).';
  } else {
    parsedBreakMinutes = Number(breakTrimmed);
    if (startMinutes !== null && endMinutes !== null && endMinutes > startMinutes) {
      const shiftDuration = endMinutes - startMinutes;
      if (parsedBreakMinutes >= shiftDuration) {
        errors.unpaidBreakMinutes = `Break must be less than shift length (${formatDuration(shiftDuration)}).`;
      }
    }
  }

  const isValid = Object.keys(errors).length === 0;
  const totalMinutes =
    startMinutes !== null && endMinutes !== null && endMinutes > startMinutes
      ? calculateNetMinutes(startTrimmed, endTrimmed, errors.unpaidBreakMinutes ? 0 : parsedBreakMinutes)
      : 0;

  return {
    isValid,
    errors,
    totalMinutes: isValid ? totalMinutes : 0,
    parsedBreakMinutes,
  };
}

/**
 * Returns Monday 00:00:00.000 of the week containing referenceDate (local time).
 */
export function getStartOfWeek(referenceDate: Date = new Date()): Date {
  const start = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    0,
    0,
    0,
    0
  );
  // JS getDay(): 0 = Sun, 1 = Mon ... 6 = Sat -> convert so Mon = 0, Sun = 6
  const daysSinceMonday = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - daysSinceMonday);
  return start;
}

/**
 * Returns Sunday 23:59:59.999 of the week containing referenceDate (local time).
 */
export function getEndOfWeek(referenceDate: Date = new Date()): Date {
  const end = getStartOfWeek(referenceDate);
  end.setDate(end.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return end;
}

export function getWeekRangeLabel(referenceDate: Date = new Date()): string {
  const start = getStartOfWeek(referenceDate);
  const end = getEndOfWeek(referenceDate);

  const fmt = (d: Date) =>
    d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

  return `${fmt(start)} – ${fmt(end)}`;
}

export function isDateInCurrentWeek(
  dateStr: string,
  referenceDate: Date = new Date()
): boolean {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return false;

  const startMs = getStartOfWeek(referenceDate).getTime();
  const endMs = getEndOfWeek(referenceDate).getTime();
  const targetMs = parsed.getTime();

  return targetMs >= startMs && targetMs <= endMs;
}

/**
 * Aggregates count, total net minutes, and total pay for the current Mon–Sun week.
 */
export function calculateWeeklySummary(
  entries: TimesheetEntry[],
  referenceDate: Date = new Date()
): WeeklySummary {
  const weekEntries = entries.filter((entry) =>
    isDateInCurrentWeek(entry.date, referenceDate)
  );

  const totalMinutes = weekEntries.reduce((sum, entry) => sum + entry.totalMinutes, 0);
  const totalPay = weekEntries.reduce((sum, entry) => sum + entry.estimatedPay, 0);

  return {
    entryCount: weekEntries.length,
    totalMinutes,
    totalPay: Math.round(totalPay * 100) / 100,
    weekLabel: getWeekRangeLabel(referenceDate),
  };
}

/**
 * Option B missed-shift reminder: returns true if today already has an entry.
 */
export function hasEntryForToday(
  entries: TimesheetEntry[],
  todayStr: string = getTodayLocalDate()
): boolean {
  return entries.some((entry) => entry.date === todayStr);
}
