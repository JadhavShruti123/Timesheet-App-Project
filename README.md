
# NexBrix Timesheet App

A mobile timesheet submission app built with **React Native**, **Expo**, and **TypeScript** for the NexBrix Mobile App Developer assessment.

## How to Run

### Prerequisites
- Node.js (LTS recommended)
- npm
- **Expo Go** app on your Android/iOS phone (or an emulator/simulator)

### Steps
```bash
npm install
npx expo start
```
Scan the QR code with **Expo Go** on your phone (or press `w` for web preview, `a` for Android emulator, `i` for iOS simulator).

### Demo Sign-In Credentials
- **Email:** `staff@nexbrix.demo`
- **Password:** `Password@123`
- *(A **Fill Demo Account** button is included on the sign-in screen for quick testing.)*

## What I Built

### Core Assessment Features
- **Timesheet submission form** with date (`YYYY-MM-DD`), 12-hour start time (`hh:mm AM/PM`), 12-hour end time (`hh:mm AM/PM`) with quick **AM / PM** toggle buttons, unpaid break in minutes, and an optional note.
- **Automatic total hours calculation** (shown live as you type) after subtracting unpaid break minutes.
- **Clear inline validation errors**:
  - Empty required fields (date, start time, end time, break)
  - Invalid date format or impossible calendar dates (e.g. `2026-02-31`)
  - Invalid 12-hour time format (requires `hh:mm AM/PM`, rejects 24-hour times like `17:30` or missing `AM`/`PM`)
  - End time earlier than or equal to start time
  - Negative, decimal, or non-numeric break values
  - Break duration equal to or longer than the shift
- **Submitted entries list** displaying formatted date, time range, break, total hours (`7h 30m` and `7.50 hrs`), estimated pay (`₹`), optional note, and a **`Submitted`** status badge.
- **Weekly summary card** calculating total hours and estimated pay for the current **Monday–Sunday** week in the device's **local timezone** (safe for IST and other timezones).
- **Local persistence** so both your sign-in session and submitted entries remain after closing and reopening the app:
  - `expo-secure-store` (with `localStorage` fallback on web) stores the small auth session token.
  - `@react-native-async-storage/async-storage` stores the timesheet entries list (no 2 KB native size limit).

### Additional Features
- **Demo login & Sign Out** screen with password visibility toggle and session restore on app restart.
- **Simulated API delays** (250–400 ms) with loading spinners and disabled submit buttons to prevent double-submission.
- **Simulated Network Error toggle** at the bottom of the main screen to demonstrate error banner and **Retry** behavior.
- **Hourly pay calculation** in **INR (`₹`)** based on the staff member's hourly rate (default `₹30/hr`, configurable via `DEFAULT_HOURLY_RATE` in `src/services/auth.ts`).
- **Today's shift reminder banner** alerting the user when no timesheet has been submitted for today yet.
- **Delete entry** button with confirmation dialog on mobile.

## Project Structure

```text
nexbrix-timesheet/
├── App.tsx                         # App root: session check + switches Login / Timesheet screen
├── app.json                        # Expo configuration and plugins
├── src/
│   ├── theme/colors.ts             # Shared color palette
│   ├── types/timesheet.ts          # TypeScript interfaces and types
│   ├── utils/time.ts               # Pure date, time, break, pay, validation & weekly helpers
│   ├── services/
│   │   ├── storage.ts              # SecureStore (session) + AsyncStorage (entries)
│   │   ├── auth.ts                 # Demo sign-in and token check with simulated delay
│   │   └── timesheets.ts           # Load/save/delete entries with simulated delay & error toggle
│   ├── state/
│   │   ├── AuthContext.tsx         # Holds signed-in user and restores session
│   │   └── TimesheetContext.tsx    # Holds entries, weekly summary, today reminder & errors
│   └── components/
│       ├── LoginScreen.tsx         # Sign-in UI with demo auto-fill
│       ├── TimesheetScreen.tsx     # Main screen (summary, reminder, error banner, form, list)
│       ├── TimesheetForm.tsx       # Controlled form with live hours/pay preview & inline errors
│       └── EntryList.tsx           # Submitted entry cards with delete button
└── scripts/
    └── test-timesheet-logic.mjs    # Automated checks for math, validation & weekly totals
```

## Verification

```bash
npx tsc --noEmit
npm test
```

## What I Left Out
- No real backend server or database (local device storage only, as requested).
- No native calendar/time wheel picker (uses fast `YYYY-MM-DD` and 12-hour `hh:mm AM/PM` inputs with AM/PM toggle buttons and strict validation to keep the code minimal and cross-platform).
- No editing of submitted entries or multi-week browsing (kept focused on the core workflow within the 2-hour cap).
- No overnight shifts crossing midnight (end time must be later than start time on the same day).
- No push notifications, NFC, or camera receipt capture.

## Time Spent
- 2hr
