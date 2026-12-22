/**
 * Automated tests for the real src/utils/time.ts helpers.
 * Runs directly with Node.js (no Jest needed).
 */

import assert from 'node:assert/strict';
import {
  calculateNetMinutes,
  calculatePay,
  calculateWeeklySummary,
  formatCurrency,
  formatDecimalHours,
  formatDuration,
  formatLocalDate,
  formatMinutesTo12Hour,
  formatTime12Hour,
  hasEntryForToday,
  isDateInCurrentWeek,
  parseLocalDate,
  parseTimeToMinutes,
  validateTimesheetForm,
} from '../src/utils/time.ts';

console.log('Running NexBrix Timesheet logic checks...');

// 1. Local date parsing (catches impossible dates)
assert.ok(parseLocalDate('2026-12-19'));
assert.equal(parseLocalDate('2026-02-31'), null);
assert.equal(parseLocalDate('2026-13-01'), null);
assert.equal(parseLocalDate('19-12-2026'), null);
assert.equal(formatLocalDate(new Date(2026, 11, 19)), '2026-12-19');
console.log('  PASS: Local date parsing & formatting');

// 2. 12-hour time parsing & formatting
assert.equal(parseTimeToMinutes('12:00 AM'), 0);
assert.equal(parseTimeToMinutes('12:30 AM'), 30);
assert.equal(parseTimeToMinutes('09:30 AM'), 570);
assert.equal(parseTimeToMinutes('9:30 am'), 570);
assert.equal(parseTimeToMinutes('12:00 PM'), 720);
assert.equal(parseTimeToMinutes('12:30 PM'), 750);
assert.equal(parseTimeToMinutes('5:00pm'), 1020);
assert.equal(parseTimeToMinutes('11:59 PM'), 1439);
assert.equal(parseTimeToMinutes('00:00 AM'), null);
assert.equal(parseTimeToMinutes('13:00 PM'), null);
assert.equal(parseTimeToMinutes('09:60 AM'), null);
assert.equal(parseTimeToMinutes('09:30'), null);
assert.equal(parseTimeToMinutes('17:30'), null);
assert.equal(parseTimeToMinutes('24:00'), null);
assert.equal(parseTimeToMinutes('9:5 AM'), null);
assert.equal(formatMinutesTo12Hour(0), '12:00 AM');
assert.equal(formatMinutesTo12Hour(720), '12:00 PM');
assert.equal(formatMinutesTo12Hour(1050), '05:30 PM');
assert.equal(formatTime12Hour('9:30 am'), '09:30 AM');
assert.equal(formatTime12Hour('5:00pm'), '05:00 PM');
assert.equal(formatTime12Hour('17:30'), '05:30 PM'); // legacy 24h display fallback
assert.equal(formatTime12Hour('00:15'), '12:15 AM'); // legacy midnight fallback
console.log('  PASS: 12-hour time parsing & formatting');

// 3. Net duration & unpaid break subtraction
assert.equal(calculateNetMinutes('09:00 AM', '05:00 PM', 30), 450); // 8h - 30m = 7h 30m
assert.equal(calculateNetMinutes('05:00 PM', '09:00 AM', 0), 0); // end before start
assert.equal(calculateNetMinutes('12:00 AM', '01:00 PM', 60), 720); // 13h - 1h = 12h
assert.equal(formatDuration(450), '7h 30m');
assert.equal(formatDuration(480), '8h');
assert.equal(formatDuration(45), '45m');
assert.equal(formatDecimalHours(450), '7.50 hrs');
console.log('  PASS: Break deduction & formatting');

// 4. Pay calculation in INR (₹)
assert.equal(calculatePay(450, 30), 225); // 7.5 hrs * ₹30/hr = ₹225.00
assert.equal(calculatePay(210, 30), 105); // 3.5 hrs * ₹30/hr = ₹105.00
assert.equal(formatCurrency(225), '₹225.00');
console.log('  PASS: Pay calculation & INR formatting');

// 5. Validation: valid entry
const valid = validateTimesheetForm({
  date: '2026-12-19',
  startTime: '09:00 AM',
  endTime: '05:30 PM',
  unpaidBreakMinutes: '30',
  note: 'Morning shift',
});
assert.equal(valid.isValid, true);
assert.equal(valid.totalMinutes, 480);
assert.equal(valid.parsedBreakMinutes, 30);

// 5b. Validation: rejects 24-hour input without AM/PM
const missingMeridiem = validateTimesheetForm({
  date: '2026-12-19',
  startTime: '09:00',
  endTime: '17:30',
  unpaidBreakMinutes: '30',
  note: '',
});
assert.equal(missingMeridiem.isValid, false);
assert.ok(missingMeridiem.errors.startTime);
assert.ok(missingMeridiem.errors.endTime);

// 6. Validation: empty fields
const empty = validateTimesheetForm({
  date: '',
  startTime: '',
  endTime: '',
  unpaidBreakMinutes: '',
  note: '',
});
assert.equal(empty.isValid, false);
assert.ok(empty.errors.date);
assert.ok(empty.errors.startTime);
assert.ok(empty.errors.endTime);
assert.ok(empty.errors.unpaidBreakMinutes);

// 7. Validation: end before start
const reversed = validateTimesheetForm({
  date: '2026-12-19',
  startTime: '05:00 PM',
  endTime: '09:00 AM',
  unpaidBreakMinutes: '0',
  note: '',
});
assert.equal(reversed.isValid, false);
assert.ok(reversed.errors.endTime);

// 8. Validation: break negative, non-numeric, decimal, >= shift length
const badBreakLetters = validateTimesheetForm({
  date: '2026-12-19',
  startTime: '09:00 AM',
  endTime: '05:00 PM',
  unpaidBreakMinutes: 'abc',
  note: '',
});
assert.equal(badBreakLetters.isValid, false);
assert.ok(badBreakLetters.errors.unpaidBreakMinutes);

const badBreakNegative = validateTimesheetForm({
  date: '2026-12-19',
  startTime: '09:00 AM',
  endTime: '05:00 PM',
  unpaidBreakMinutes: '-15',
  note: '',
});
assert.equal(badBreakNegative.isValid, false);
assert.ok(badBreakNegative.errors.unpaidBreakMinutes);

const badBreakTooLong = validateTimesheetForm({
  date: '2026-12-19',
  startTime: '09:00 AM',
  endTime: '11:00 AM',
  unpaidBreakMinutes: '120',
  note: '',
});
assert.equal(badBreakTooLong.isValid, false);
assert.ok(badBreakTooLong.errors.unpaidBreakMinutes);
console.log('  PASS: Form validation (empty, 12h format, reversed times, invalid/excessive breaks)');

// 9. Weekly summary (Mon–Sun local week)
// 2026-12-19 is a Saturday -> week is Mon 2026-12-14 to Sun 2026-12-20
const refDate = new Date(2026, 11, 19, 12, 0, 0);
assert.equal(isDateInCurrentWeek('2026-12-14', refDate), true); // Monday
assert.equal(isDateInCurrentWeek('2026-12-20', refDate), true); // Sunday
assert.equal(isDateInCurrentWeek('2026-12-13', refDate), false); // Previous Sunday
assert.equal(isDateInCurrentWeek('2026-12-21', refDate), false); // Next Monday

const summary = calculateWeeklySummary(
  [
    {
      id: '1',
      userId: 'u1',
      date: '2026-12-14',
      startTime: '09:00 AM',
      endTime: '05:00 PM',
      unpaidBreakMinutes: 30,
      totalMinutes: 450,
      estimatedPay: 225,
      status: 'Submitted',
      createdAt: '2026-12-14T17:00:00.000Z',
    },
    {
      id: '2',
      userId: 'u1',
      date: '2026-12-19',
      startTime: '10:00 AM',
      endTime: '02:00 PM',
      unpaidBreakMinutes: 0,
      totalMinutes: 240,
      estimatedPay: 120,
      status: 'Submitted',
      createdAt: '2026-12-19T14:00:00.000Z',
    },
    {
      id: '3',
      userId: 'u1',
      date: '2026-12-10', // Last week -> excluded
      startTime: '09:00 AM',
      endTime: '05:00 PM',
      unpaidBreakMinutes: 0,
      totalMinutes: 480,
      estimatedPay: 240,
      status: 'Submitted',
      createdAt: '2026-12-10T17:00:00.000Z',
    },
  ],
  refDate
);
assert.equal(summary.entryCount, 2);
assert.equal(summary.totalMinutes, 690); // 11h 30m
assert.equal(summary.totalPay, 345);
console.log('  PASS: Weekly summary (Monday–Sunday boundary check)');

// 10. Missed-shift reminder (Option B)
assert.equal(hasEntryForToday([], '2026-12-19'), false);
assert.equal(
  hasEntryForToday(
    [
      {
        id: '2',
        userId: 'u1',
        date: '2026-12-19',
        startTime: '10:00 AM',
        endTime: '02:00 PM',
        unpaidBreakMinutes: 0,
        totalMinutes: 240,
        estimatedPay: 120,
        status: 'Submitted',
        createdAt: '2026-12-19T14:00:00.000Z',
      },
    ],
    '2026-12-19'
  ),
  true
);
console.log('  PASS: Today reminder check');

console.log('\nAll 11 NexBrix Timesheet logic checks passed!');
