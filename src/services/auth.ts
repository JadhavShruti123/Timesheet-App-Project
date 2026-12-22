/**
 * Local mock authentication service.
 * Simulates a short API delay so loading states and errors work like a real backend.
 * Change DEFAULT_HOURLY_RATE below to adjust the INR (₹) hourly rate.
 */

import { AuthSession, LoginCredentials, UserProfile } from '../types/timesheet';

export const DEFAULT_HOURLY_RATE = 30; // ₹ per hour

export const DEMO_CREDENTIALS: LoginCredentials = {
  email: 'staff@nexbrix.demo',
  password: 'Password@123',
};

const DEMO_USER: UserProfile = {
  id: 'usr_demo_01',
  name: 'Shruti',
  email: DEMO_CREDENTIALS.email,
  role: 'Staff',
  hourlyRate: DEFAULT_HOURLY_RATE,
};

const DEMO_TOKEN = 'demo-session-token-nexbrix-2026';

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function signInRequest(credentials: LoginCredentials): Promise<AuthSession> {
  await delay(400);

  const email = credentials.email.trim().toLowerCase();
  const password = credentials.password;

  if (!email) {
    throw new Error('Please enter your email address.');
  }

  if (!password) {
    throw new Error('Please enter your password.');
  }

  if (email !== DEMO_CREDENTIALS.email.toLowerCase() || password !== DEMO_CREDENTIALS.password) {
    throw new Error('Incorrect email or password. Use the demo button to auto-fill.');
  }

  return {
    token: DEMO_TOKEN,
    user: DEMO_USER,
  };
}

export async function verifySessionToken(token: string): Promise<UserProfile> {
  await delay(250);

  if (token !== DEMO_TOKEN) {
    throw new Error('Your session expired. Please sign in again.');
  }

  return DEMO_USER;
}
