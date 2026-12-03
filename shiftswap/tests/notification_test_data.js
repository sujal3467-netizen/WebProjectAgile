// Test data for the Notification class (Bikram – Notifications).
// One list per property. Each row is one line of the test log:
//   type     – the test type in the log (Extreme Min, Min -1, ...)
//   data     – what is written in the log's "Test Data" column
//   value    – the value actually tested (if different from data)
//   values   – several values that must all give the same result
//   expected – "" means valid, otherwise the exact error message
// "Today" is fixed so the date tests give the same result every day.

export const TODAY = "2026-12-03";

const OK = "";
const ID_ERROR = "The user id must be a whole number from 1 to 2147483647.";
const NO_MESSAGE = "Please write a message.";
const MESSAGE_TEXT = "The message must be text.";
const MESSAGE_LONG = "The message must be 255 characters or fewer.";
const LINK_TEXT = "The link must be text.";
const LINK_PAGE = "The link must be a ShiftSwap page starting with /";
const LINK_LONG = "The link must be 100 characters or fewer.";
const NOT_BOOLEAN = "is_read must be true or false (1 or 0).";
const NOT_DATE = "The date must be a real date (YYYY-MM-DD).";
const FUTURE = "The date can't be in the future.";
const TOO_OLD = "Notifications are only kept for one year.";

// "A" repeated, e.g. text(3) = "AAA" – a message of an exact length
const text = (n) => "A".repeat(n);
// A ShiftSwap link of an exact length: "/" followed by letters
const link = (n) => "/" + "e".repeat(n - 1);

export const userIdTests = [
  { type: "Extreme Min", data: "-2147483648", value: -2147483648, expected: ID_ERROR },
  { type: "Min -1", data: "0", value: 0, expected: ID_ERROR },
  { type: "Min (Boundary)", data: "1", value: 1, expected: OK },
  { type: "Min +1", data: "2", value: 2, expected: OK },
  { type: "Max -1", data: "2147483646", value: 2147483646, expected: OK },
  { type: "Max (Boundary)", data: "2147483647", value: 2147483647, expected: OK },
  { type: "Max +1", data: "2147483648", value: 2147483648, expected: ID_ERROR },
  { type: "Mid", data: "1073741824", value: 1073741824, expected: OK },
  { type: "Extreme Max", data: "999999999999999", value: 999999999999999, expected: ID_ERROR },
  { type: "Invalid data type", data: "\"Tom\" (text), 2.5 (decimal), true (Boolean)", values: ["Tom", 2.5, true], expected: ID_ERROR },
  { type: "Other tests", data: "\"\" / null (nobody chosen)", values: ["", null], expected: "Please choose who should get this notification." },
  { type: "Other tests", data: "\"3\" (id sent as text by the drop-down)", value: "3", expected: OK },
];

export const messageTests = [
  { type: "Extreme Min", data: "\"\" (empty, 0 characters)", value: "", expected: NO_MESSAGE },
  { type: "Min -1", data: "\"   \" (only spaces = 0 characters once trimmed)", value: "   ", expected: NO_MESSAGE },
  { type: "Min (Boundary)", data: "\"A\" (1 character)", value: text(1), expected: OK },
  { type: "Min +1", data: "\"AA\" (2 characters)", value: text(2), expected: OK },
  { type: "Max -1", data: "254 characters", value: text(254), expected: OK },
  { type: "Max (Boundary)", data: "255 characters", value: text(255), expected: OK },
  { type: "Max +1", data: "256 characters", value: text(256), expected: MESSAGE_LONG },
  { type: "Mid", data: "128 characters", value: text(128), expected: OK },
  { type: "Extreme Max", data: "10,000 characters", value: text(10000), expected: MESSAGE_LONG },
  { type: "Invalid data type", data: "123 (number), true (Boolean)", values: [123, true], expected: MESSAGE_TEXT },
  { type: "Other tests", data: "null (no message sent)", value: null, expected: NO_MESSAGE },
  { type: "Other tests", data: "255 characters with spaces at both ends (trimmed to 255)", value: "  " + text(255) + "  ", expected: OK },
  { type: "Other tests", data: "\"Leo’s shift 12:00–17:00 ✔\" (apostrophe, dash, symbol)", value: "Leo’s shift 12:00–17:00 ✔", expected: OK },
  { type: "Other tests", data: "\"'); DROP TABLE notifications;--\" (SQL injection, stored as plain text)", value: "'); DROP TABLE notifications;--", expected: OK },
];

export const linkTests = [
  { type: "Extreme Min", data: "null (no link)", value: null, expected: OK },
  { type: "Min -1", data: "\"\" (0 characters = no link)", value: "", expected: OK },
  { type: "Min (Boundary)", data: "\"/\" (1 character)", value: link(1), expected: OK },
  { type: "Min +1", data: "\"/e\" (2 characters)", value: link(2), expected: OK },
  { type: "Max -1", data: "\"/eee…\" (99 characters)", value: link(99), expected: OK },
  { type: "Max (Boundary)", data: "\"/eee…\" (100 characters)", value: link(100), expected: OK },
  { type: "Max +1", data: "\"/eee…\" (101 characters)", value: link(101), expected: LINK_LONG },
  { type: "Mid", data: "\"/employee/open-shifts.html\" (26 characters)", value: "/employee/open-shifts.html", expected: OK },
  { type: "Extreme Max", data: "\"/eee…\" (2,000 characters)", value: link(2000), expected: LINK_LONG },
  { type: "Invalid data type", data: "5 (number), true (Boolean)", values: [5, true], expected: LINK_TEXT },
  { type: "Other tests", data: "\"https://evil.example/login\", \"//evil.example\" (outside websites)", values: ["https://evil.example/login", "//evil.example"], expected: LINK_PAGE },
  { type: "Other tests", data: "\"employee/\" (no / at the start), \"/my shifts\" (space)", values: ["employee/", "/my shifts"], expected: LINK_PAGE },
];

export const isReadTests = [
  { type: "Extreme Min", data: "-2147483648", value: -2147483648, expected: NOT_BOOLEAN },
  { type: "Min -1", data: "-1", value: -1, expected: NOT_BOOLEAN },
  { type: "Min (Boundary)", data: "0 (unread, as SQLite stores false)", value: 0, expected: OK },
  { type: "Min +1", data: "1 (read)", value: 1, expected: OK },
  { type: "Max -1", data: "0 (unread)", value: 0, expected: OK },
  { type: "Max (Boundary)", data: "1 (read, as SQLite stores true)", value: 1, expected: OK },
  { type: "Max +1", data: "2", value: 2, expected: NOT_BOOLEAN },
  { type: "Mid", data: "false, true (the two Boolean values)", values: [false, true], expected: OK },
  { type: "Extreme Max", data: "2147483647", value: 2147483647, expected: NOT_BOOLEAN },
  { type: "Invalid data type", data: "\"true\" (text), \"yes\" (text), 0.5 (decimal)", values: ["true", "yes", 0.5], expected: NOT_BOOLEAN },
  { type: "Other tests", data: "null / \"\" (nothing sent)", values: [null, ""], expected: "Please say if the notification is read." },
];

export const createdAtTests = [
  { type: "Extreme Min", data: "1900-01-01", expected: TOO_OLD },
  { type: "Min -1", data: "2025-12-02 (366 days ago)", value: "2025-12-02", expected: TOO_OLD },
  { type: "Min (Boundary)", data: "2025-12-03 (365 days ago)", value: "2025-12-03", expected: OK },
  { type: "Min +1", data: "2025-12-04 (364 days ago)", value: "2025-12-04", expected: OK },
  { type: "Max -1", data: "2026-12-02 (yesterday)", value: "2026-12-02", expected: OK },
  { type: "Max (Boundary)", data: "2026-12-03 (today)", value: "2026-12-03", expected: OK },
  { type: "Max +1", data: "2026-12-04 (tomorrow)", value: "2026-12-04", expected: FUTURE },
  { type: "Mid", data: "2026-06-03", expected: OK },
  { type: "Extreme Max", data: "9999-12-31", expected: FUTURE },
  { type: "Invalid data type", data: "\"yesterday\" (text), 20261203 (number)", values: ["yesterday", 20261203], expected: NOT_DATE },
  { type: "Other tests", data: "\"2026-12-03 09:36:00\" (date and time, as SQLite saves it)", value: "2026-12-03 09:36:00", expected: OK },
  { type: "Other tests", data: "2026-02-30 (not a real date)", value: "2026-02-30", expected: NOT_DATE },
  { type: "Other tests", data: "\"\" (no date)", value: "", expected: "Please give a date." },
];

export const valueOf = (row) => ("value" in row ? row.value : row.data);
