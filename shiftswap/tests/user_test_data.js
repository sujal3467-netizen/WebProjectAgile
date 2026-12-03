// Test data for the User class (Masrur – Employee App and login).
// One list per property. Each row is one line of the test log:
//   type     – the test type in the log (Extreme Min, Min -1, ...)
//   data     – what is written in the log's "Test Data" column
//   value    – the value actually tested (if different from data)
//   values   – several values that must all give the same result
//   expected – "" means valid, otherwise the exact error message
//   na       – true = this row has no meaning for the property (not run)

const OK = "";
const NAME_MISSING = "Please enter a name.";
const NAME_TEXT = "The name must be text.";
const NAME_LONG = "The name must be 50 characters or fewer.";
const EMAIL_MISSING = "Please enter an email.";
const EMAIL_TEXT = "The email must be text.";
const EMAIL_LENGTH = "The email must be 6 to 100 characters.";
const EMAIL_SHAPE = "The email must look like name@example.com.";
const PASSWORD_MISSING = "Please enter a password.";
const PASSWORD_TEXT = "The password must be text.";
const PASSWORD_LENGTH = "The password must be 8 to 64 characters.";
const ROLE_MISSING = "Please choose a role.";
const ROLE_TEXT = "The role must be text.";
const ROLE_LIST = "The role must be one of: employee, manager.";
const RATE_MISSING = "Please enter an hourly rate.";
const RATE_NUMBER = "The hourly rate must be a number.";
const RATE_RANGE = "The hourly rate must be from 0 to 100.";

// "A" repeated, e.g. text(3) = "AAA" – a name or password of an exact length
const text = (n) => "A".repeat(n);
// An email of an exact length: letters, then "@ex.com" (7 characters)
const email = (n) => "a".repeat(n - 7) + "@ex.com";

export const nameTests = [
  { type: "Extreme Min", data: "\"\" (empty)", value: "", expected: NAME_MISSING },
  { type: "Min -1", data: "\"   \" (only spaces, 0 characters after trimming)", value: "   ", expected: NAME_MISSING },
  { type: "Min (Boundary)", data: "\"A\" (1 character)", value: text(1), expected: OK },
  { type: "Min +1", data: "\"AA\" (2 characters)", value: text(2), expected: OK },
  { type: "Max -1", data: "\"AAA…\" (49 characters)", value: text(49), expected: OK },
  { type: "Max (Boundary)", data: "\"AAA…\" (50 characters)", value: text(50), expected: OK },
  { type: "Max +1", data: "\"AAA…\" (51 characters)", value: text(51), expected: NAME_LONG },
  { type: "Mid", data: "\"Tom Baker\"", value: "Tom Baker", expected: OK },
  { type: "Extreme Max", data: "\"AAA…\" (500 characters)", value: text(500), expected: NAME_LONG },
  { type: "Invalid data type", data: "123 (number), true (Boolean)", values: [123, true], expected: NAME_TEXT },
  { type: "Other tests", data: "null / left out", values: [null, undefined], expected: NAME_MISSING },
  { type: "Other tests", data: "\"  Tom  \" (spaces around the name)", value: "  Tom  ", expected: OK },
];

export const emailTests = [
  { type: "Extreme Min", data: "\"\" (empty)", value: "", expected: EMAIL_MISSING },
  { type: "Min -1", data: "\"a@b.c\" (5 characters)", value: "a@b.c", expected: EMAIL_LENGTH },
  { type: "Min (Boundary)", data: "\"a@b.co\" (6 characters)", value: "a@b.co", expected: OK },
  { type: "Min +1", data: "\"a@bb.co\" (7 characters)", value: "a@bb.co", expected: OK },
  { type: "Max -1", data: "\"aaa…@ex.com\" (99 characters)", value: email(99), expected: OK },
  { type: "Max (Boundary)", data: "\"aaa…@ex.com\" (100 characters)", value: email(100), expected: OK },
  { type: "Max +1", data: "\"aaa…@ex.com\" (101 characters)", value: email(101), expected: EMAIL_LENGTH },
  { type: "Mid", data: "\"tom@shiftswap.test\"", value: "tom@shiftswap.test", expected: OK },
  { type: "Extreme Max", data: "\"aaa…@ex.com\" (500 characters)", value: email(500), expected: EMAIL_LENGTH },
  { type: "Invalid data type", data: "123456 (number), true (Boolean)", values: [123456, true], expected: EMAIL_TEXT },
  { type: "Other tests", data: "\"tom.shiftswap.test\" (no @), \"tom@@shiftswap.test\" (two @)", values: ["tom.shiftswap.test", "tom@@shiftswap.test"], expected: EMAIL_SHAPE },
  { type: "Other tests", data: "\"tom @shiftswap.test\" (space), \"tom@shiftswap\" (no dot)", values: ["tom @shiftswap.test", "tom@shiftswap"], expected: EMAIL_SHAPE },
];

export const passwordTests = [
  { type: "Extreme Min", data: "\"\" (empty)", value: "", expected: PASSWORD_MISSING },
  { type: "Min -1", data: "\"AAAAAAA\" (7 characters)", value: text(7), expected: PASSWORD_LENGTH },
  { type: "Min (Boundary)", data: "\"AAAAAAAA\" (8 characters)", value: text(8), expected: OK },
  { type: "Min +1", data: "\"AAAAAAAAA\" (9 characters)", value: text(9), expected: OK },
  { type: "Max -1", data: "\"AAA…\" (63 characters)", value: text(63), expected: OK },
  { type: "Max (Boundary)", data: "\"AAA…\" (64 characters)", value: text(64), expected: OK },
  { type: "Max +1", data: "\"AAA…\" (65 characters)", value: text(65), expected: PASSWORD_LENGTH },
  { type: "Mid", data: "\"Pass1234!\"", value: "Pass1234!", expected: OK },
  { type: "Extreme Max", data: "\"AAA…\" (500 characters)", value: text(500), expected: PASSWORD_LENGTH },
  { type: "Invalid data type", data: "12345678 (number), true (Boolean)", values: [12345678, true], expected: PASSWORD_TEXT },
  { type: "Other tests", data: "null / left out", values: [null, undefined], expected: PASSWORD_MISSING },
  { type: "Other tests", data: "\"pässwörd1\" (8 characters with accents)", value: "pässwörd1", expected: OK },
];

export const roleTests = [
  { type: "Extreme Min", data: "\"\" (empty)", value: "", expected: ROLE_MISSING },
  { type: "Min -1", data: "\"manage\" (6 characters, one short of the shortest role)", value: "manage", expected: ROLE_LIST },
  { type: "Min (Boundary)", data: "\"manager\" (7 characters, shortest role)", value: "manager", expected: OK },
  { type: "Min +1", data: "N/A – only two roles", na: true },
  { type: "Max -1", data: "N/A – only two roles", na: true },
  { type: "Max (Boundary)", data: "\"employee\" (8 characters, longest role)", value: "employee", expected: OK },
  { type: "Max +1", data: "\"employees\" (9 characters)", value: "employees", expected: ROLE_LIST },
  { type: "Mid", data: "N/A – only two roles", na: true },
  { type: "Extreme Max", data: "\"AAA…\" (500 characters)", value: text(500), expected: ROLE_LIST },
  { type: "Invalid data type", data: "1 (number), true (Boolean)", values: [1, true], expected: ROLE_TEXT },
  { type: "Other tests", data: "\"Manager\" (capital M), \" manager \" (spaces), \"admin\" (not a role)", values: ["Manager", " manager ", "admin"], expected: ROLE_LIST },
  { type: "Other tests", data: "null / left out", values: [null, undefined], expected: ROLE_MISSING },
];

export const hourlyRateTests = [
  { type: "Extreme Min", data: "-1000", value: -1000, expected: RATE_RANGE },
  { type: "Min -1", data: "-0.01", value: -0.01, expected: RATE_RANGE },
  { type: "Min (Boundary)", data: "0", value: 0, expected: OK },
  { type: "Min +1", data: "0.01", value: 0.01, expected: OK },
  { type: "Max -1", data: "99.99", value: 99.99, expected: OK },
  { type: "Max (Boundary)", data: "100", value: 100, expected: OK },
  { type: "Max +1", data: "100.01", value: 100.01, expected: RATE_RANGE },
  { type: "Mid", data: "12.5", value: 12.5, expected: OK },
  { type: "Extreme Max", data: "100000", value: 100000, expected: RATE_RANGE },
  { type: "Invalid data type", data: "\"twelve\" (text), true (Boolean)", values: ["twelve", true], expected: RATE_NUMBER },
  { type: "Other tests", data: "\"12.5\" (number written as text by a form)", value: "12.5", expected: OK },
  { type: "Other tests", data: "null / \"\" / left out", values: [null, "", undefined], expected: RATE_MISSING },
];

export const valueOf = (row) => ("value" in row ? row.value : row.data);
