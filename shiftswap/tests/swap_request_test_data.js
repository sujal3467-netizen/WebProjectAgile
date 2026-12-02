// Test data for the SwapRequest class (Sujal – Backend).
// One list per property. Each row is one line of the test log:
//   type     – the test type in the log (Extreme Min, Min -1, ...)
//   data     – what is written in the log's "Test Data" column
//   value    – the value actually tested (if different from data)
//   values   – several values that must all give the same result
//   expected – "" means valid, otherwise the exact error message
// "Today" is fixed so the date tests give the same result every day.

export const TODAY = "2026-12-01";
export const FROM_USER = 50;   // the employee offering the shift in these tests

const OK = "";
const ID_ERROR = "The shift id must be a whole number from 1 to 2147483647.";
const TO_ERROR = "to_user_id must be another employee's id, or null to offer to anyone";
const PAST = "You can only swap shifts that haven't happened yet";
const TOO_FAR = "You can only swap shifts up to one year ahead.";
const NOT_DATE = "The shift date must be a real date (YYYY-MM-DD).";
const BAD_STATUS = "The status must be one of: pending, accepted, approved, rejected, cancelled.";

export const shiftIdTests = [
  { type: "Extreme Min", data: "-2147483648", value: -2147483648, expected: ID_ERROR },
  { type: "Min -1", data: "0", value: 0, expected: ID_ERROR },
  { type: "Min (Boundary)", data: "1", value: 1, expected: OK },
  { type: "Min +1", data: "2", value: 2, expected: OK },
  { type: "Max -1", data: "2147483646", value: 2147483646, expected: OK },
  { type: "Max (Boundary)", data: "2147483647", value: 2147483647, expected: OK },
  { type: "Max +1", data: "2147483648", value: 2147483648, expected: ID_ERROR },
  { type: "Mid", data: "1073741824", value: 1073741824, expected: OK },
  { type: "Extreme Max", data: "999999999999999", value: 999999999999999, expected: ID_ERROR },
  { type: "Invalid data type", data: "\"abc\" (text), 2.5 (decimal), true (Boolean)", values: ["abc", 2.5, true], expected: ID_ERROR },
  { type: "Other tests", data: "\"\" / null (no shift chosen)", values: ["", null], expected: "Please choose a shift to swap." },
  { type: "Other tests", data: "\"7\" (id sent as text by the form)", value: "7", expected: OK },
];

export const toUserIdTests = [
  { type: "Extreme Min", data: "-2147483648", value: -2147483648, expected: TO_ERROR },
  { type: "Min -1", data: "0", value: 0, expected: TO_ERROR },
  { type: "Min (Boundary)", data: "1", value: 1, expected: OK },
  { type: "Min +1", data: "2", value: 2, expected: OK },
  { type: "Max -1", data: "2147483646", value: 2147483646, expected: OK },
  { type: "Max (Boundary)", data: "2147483647", value: 2147483647, expected: OK },
  { type: "Max +1", data: "2147483648", value: 2147483648, expected: TO_ERROR },
  { type: "Mid", data: "1000", value: 1000, expected: OK },
  { type: "Extreme Max", data: "999999999999999", value: 999999999999999, expected: TO_ERROR },
  { type: "Invalid data type", data: "\"Leo\" (text), 2.5 (decimal), true (Boolean)", values: ["Leo", 2.5, true], expected: TO_ERROR },
  { type: "Other tests", data: "null / \"\" / left out (offered to anyone)", values: [null, "", undefined], expected: OK },
  { type: "Other tests", data: "50 (the employee's own id)", value: FROM_USER, expected: "You can't offer a shift to yourself." },
  { type: "Other tests", data: "\"3\" (id sent as text by the drop-down)", value: "3", expected: OK },
];

export const shiftDateTests = [
  { type: "Extreme Min", data: "1900-01-01", expected: PAST },
  { type: "Min -1", data: "2026-11-30 (yesterday)", value: "2026-11-30", expected: PAST },
  { type: "Min (Boundary)", data: "2026-12-01 (today)", value: "2026-12-01", expected: OK },
  { type: "Min +1", data: "2026-12-02 (tomorrow)", value: "2026-12-02", expected: OK },
  { type: "Max -1", data: "2027-11-30 (364 days ahead)", value: "2027-11-30", expected: OK },
  { type: "Max (Boundary)", data: "2027-12-01 (365 days ahead)", value: "2027-12-01", expected: OK },
  { type: "Max +1", data: "2027-12-02 (366 days ahead)", value: "2027-12-02", expected: TOO_FAR },
  { type: "Mid", data: "2027-06-01", expected: OK },
  { type: "Extreme Max", data: "9999-12-31", expected: TOO_FAR },
  { type: "Invalid data type", data: "\"next Friday\" (text), 20261201 (number)", values: ["next Friday", 20261201], expected: NOT_DATE },
  { type: "Other tests", data: "\"\" (no date)", value: "", expected: "The shift has no date." },
  { type: "Other tests", data: "2027-02-29 (not a leap year)", value: "2027-02-29", expected: NOT_DATE },
];

export const statusTests = [
  { type: "Extreme Min", data: "\"\" (empty)", value: "", expected: "Please give a status." },
  { type: "Min -1", data: "\"pendin\" (6 characters, one short of the shortest status)", value: "pendin", expected: BAD_STATUS },
  { type: "Min (Boundary)", data: "\"pending\" (7 characters, shortest status)", value: "pending", expected: OK },
  { type: "Min +1", data: "\"accepted\" (8 characters)", value: "accepted", expected: OK },
  { type: "Max -1", data: "\"rejected\" (8 characters)", value: "rejected", expected: OK },
  { type: "Max (Boundary)", data: "\"cancelled\" (9 characters, longest status)", value: "cancelled", expected: OK },
  { type: "Max +1", data: "\"cancelledx\" (10 characters)", value: "cancelledx", expected: BAD_STATUS },
  { type: "Mid", data: "\"approved\"", value: "approved", expected: OK },
  { type: "Extreme Max", data: "500 characters", value: "x".repeat(500), expected: BAD_STATUS },
  { type: "Invalid data type", data: "1 (number), true (Boolean)", values: [1, true], expected: "The status must be text." },
  { type: "Other tests", data: "\"Pending\" (capital P), \" pending \" (spaces)", values: ["Pending", " pending "], expected: BAD_STATUS },
];

export const valueOf = (row) => ("value" in row ? row.value : row.data);
