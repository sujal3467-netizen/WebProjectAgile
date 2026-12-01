// Test data for the Shift class (Lajja – Manager App).
// One list per property. Each row is one line of the test log:
//   type     – the test type in the log (Extreme Min, Min -1, ...)
//   data     – the value being tested
//   expected – "" means valid, otherwise the exact error message
// "Today" is fixed so the date tests give the same result every day.

export const TODAY = "2026-12-01";

const OK = "";
const fifty = "Barista and till supervisor for the weekend team.."; // 50 characters

export const shiftDateTests = [
  { type: "Extreme Min", data: "1900-01-01", expected: "You can't create a shift in the past." },
  { type: "Min -1", data: "2026-11-30", expected: "You can't create a shift in the past." },
  { type: "Min (Boundary)", data: "2026-12-01", expected: OK },
  { type: "Min +1", data: "2026-12-02", expected: OK },
  { type: "Max -1", data: "2027-11-30", expected: OK },
  { type: "Max (Boundary)", data: "2027-12-01", expected: OK },
  { type: "Max +1", data: "2027-12-02", expected: "A shift can only be planned up to one year ahead." },
  { type: "Mid", data: "2027-06-01", expected: OK },
  { type: "Extreme Max", data: "9999-12-31", expected: "A shift can only be planned up to one year ahead." },
  { type: "Invalid data type", data: "next Monday", expected: "The date must be a real date (YYYY-MM-DD)." },
  { type: "Other tests", data: "", expected: "Please choose a date." },
  { type: "Other tests", data: "2027-02-30", expected: "The date must be a real date (YYYY-MM-DD)." },
  { type: "Other tests", data: "2026-11-30 (editing an existing shift)", value: "2026-11-30", isEdit: true, expected: OK },
];

export const startTimeTests = [
  { type: "Extreme Min", data: "-99:00", expected: "The start time must be a time from 00:00 to 23:59." },
  { type: "Min -1", data: "-00:01", expected: "The start time must be a time from 00:00 to 23:59." },
  { type: "Min (Boundary)", data: "00:00", expected: OK },
  { type: "Min +1", data: "00:01", expected: OK },
  { type: "Max -1", data: "23:58", expected: OK },
  { type: "Max (Boundary)", data: "23:59", expected: OK },
  { type: "Max +1", data: "24:00", expected: "The start time must be a time from 00:00 to 23:59." },
  { type: "Mid", data: "12:00", expected: OK },
  { type: "Extreme Max", data: "99:99", expected: "The start time must be a time from 00:00 to 23:59." },
  { type: "Invalid data type", data: "nine am", expected: "The start time must be a time from 00:00 to 23:59." },
  { type: "Other tests", data: "", expected: "Please enter a start time." },
  { type: "Other tests", data: "9:00 (no leading zero)", value: "9:00", expected: "The start time must be a time from 00:00 to 23:59." },
];

// End time is tested with the start time fixed at 09:00
export const END_START = "09:00";
export const endTimeTests = [
  { type: "Extreme Min", data: "00:00", expected: "The end time must be after the start time." },
  { type: "Min -1", data: "09:00", expected: "The end time must be after the start time." },
  { type: "Min (Boundary)", data: "09:01", expected: OK },
  { type: "Min +1", data: "09:02", expected: OK },
  { type: "Max -1", data: "23:58", expected: OK },
  { type: "Max (Boundary)", data: "23:59", expected: OK },
  { type: "Max +1", data: "24:00", expected: "The end time must be a time from 00:00 to 23:59." },
  { type: "Mid", data: "16:30", expected: OK },
  { type: "Extreme Max", data: "99:99", expected: "The end time must be a time from 00:00 to 23:59." },
  { type: "Invalid data type", data: "five pm", expected: "The end time must be a time from 00:00 to 23:59." },
  { type: "Other tests", data: "", expected: "Please enter an end time." },
];

// Shift length is tested with the start time fixed at 08:00
export const LENGTH_START = "08:00";
export const lengthTests = [
  { type: "Extreme Min", data: "08:01 (1 minute)", value: "08:01", expected: "A shift must be at least 1 hour long." },
  { type: "Min -1", data: "08:59 (59 minutes)", value: "08:59", expected: "A shift must be at least 1 hour long." },
  { type: "Min (Boundary)", data: "09:00 (1 hour)", value: "09:00", expected: OK },
  { type: "Min +1", data: "09:01 (1 hour 1 minute)", value: "09:01", expected: OK },
  { type: "Max -1", data: "19:59 (11 hours 59 minutes)", value: "19:59", expected: OK },
  { type: "Max (Boundary)", data: "20:00 (12 hours)", value: "20:00", expected: OK },
  { type: "Max +1", data: "20:01 (12 hours 1 minute)", value: "20:01", expected: "A shift can't be longer than 12 hours." },
  { type: "Mid", data: "14:30 (6.5 hours)", value: "14:30", expected: OK },
  { type: "Extreme Max", data: "23:59 (15 hours 59 minutes)", value: "23:59", expected: "A shift can't be longer than 12 hours." },
  { type: "Invalid data type", data: "start \"abc\", end 16:00", start: "abc", value: "16:00", expected: "Enter a valid start and end time first." },
  { type: "Other tests", data: "start 22:00, end 06:00 (overnight)", start: "22:00", value: "06:00", expected: "The end time must be after the start time." },
];

export const positionTests = [
  { type: "Extreme Min", data: "\"\" (empty, 0 characters)", value: "", expected: "Please choose a position." },
  { type: "Min -1", data: "\"   \" (only spaces = 0 characters)", value: "   ", expected: "Please choose a position." },
  { type: "Min (Boundary)", data: "\"T\" (1 character)", value: "T", expected: OK },
  { type: "Min +1", data: "\"Ti\" (2 characters)", value: "Ti", expected: OK },
  { type: "Max -1", data: "49 characters", value: fifty.slice(0, 49), expected: OK },
  { type: "Max (Boundary)", data: "50 characters", value: fifty, expected: OK },
  { type: "Max +1", data: "51 characters", value: fifty + "x", expected: "The position must be 50 characters or fewer." },
  { type: "Mid", data: "\"Barista\" (7 characters)", value: "Barista", expected: OK },
  { type: "Extreme Max", data: "500 characters", value: "x".repeat(500), expected: "The position must be 50 characters or fewer." },
  { type: "Invalid data type", data: "123 (a number, not text)", value: 123, expected: "The position must be text." },
  { type: "Other tests", data: "\"  Kitchen  \" (spaces around)", value: "  Kitchen  ", expected: OK },
];

export const assignedToTests = [
  { type: "Extreme Min", data: "-999999", value: -999999, expected: "Please choose an employee from the list." },
  { type: "Min -1", data: "0", value: 0, expected: "Please choose an employee from the list." },
  { type: "Min (Boundary)", data: "1", value: 1, expected: OK },
  { type: "Min +1", data: "2", value: 2, expected: OK },
  { type: "Max -1", data: "2147483646", value: 2147483646, expected: OK },
  { type: "Max (Boundary)", data: "2147483647", value: 2147483647, expected: OK },
  { type: "Max +1", data: "2147483648", value: 2147483648, expected: "Please choose an employee from the list." },
  { type: "Mid", data: "1000", value: 1000, expected: OK },
  { type: "Extreme Max", data: "999999999999999", value: 999999999999999, expected: "Please choose an employee from the list." },
  { type: "Invalid data type", data: "\"Tom\" (text) and 2.5 (decimal)", values: ["Tom", 2.5], expected: "Please choose an employee from the list." },
  { type: "Other tests", data: "null / \"\" (left open, nobody assigned)", values: [null, ""], expected: OK },
  { type: "Other tests", data: "\"3\" (id as text from the drop-down)", value: "3", expected: OK },
];

export const valueOf = (row) => ("value" in row ? row.value : row.data);
