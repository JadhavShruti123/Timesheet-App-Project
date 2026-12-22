/**
 * Data types for the NexBrix Timesheet app.
 * Keeping every shape in one file makes the app easy to read and explain.
 */

export type UserRole = 'Staff' | 'Server' | 'Manager';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  hourlyRate: number; // Stored in INR (₹) per hour
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthSession {
  token: string;
  user: UserProfile;
}

export type TimesheetStatus = 'Submitted';

export interface TimesheetEntry {
  id: string;
  userId: string;
  date: string; // Local date in YYYY-MM-DD format
  startTime: string; // 12-hour time in hh:mm AM/PM format (e.g. "09:00 AM")
  endTime: string; // 12-hour time in hh:mm AM/PM format (e.g. "05:00 PM")
  unpaidBreakMinutes: number;
  totalMinutes: number; // Net minutes after deducting unpaid break
  estimatedPay: number; // Calculated in INR (₹)
  note?: string;
  status: TimesheetStatus;
  createdAt: string; // ISO timestamp when submitted
}

export interface TimesheetFormValues {
  date: string;
  startTime: string;
  endTime: string;
  unpaidBreakMinutes: string;
  note: string;
}

export interface TimesheetFormErrors {
  date?: string;
  startTime?: string;
  endTime?: string;
  unpaidBreakMinutes?: string;
}

export interface TimesheetValidationResult {
  isValid: boolean;
  errors: TimesheetFormErrors;
  totalMinutes: number;
  parsedBreakMinutes: number;
}

export interface WeeklySummary {
  entryCount: number;
  totalMinutes: number;
  totalPay: number;
  weekLabel: string;
}
