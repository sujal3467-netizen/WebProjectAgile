// Tests for the User class (Masrur – Employee App and login)
// Run with:  deno task test
//
// 1. Boundary tests for every property checked by valid()
//    (these are the tests written up in the Portfolio 2 test logs)
// 2. Other tests for the rest of the class (TDD tests – no test log needed)

import { User } from "../server/classes/User.js";
import {
  valueOf,
  nameTests, emailTests, passwordTests, roleTests, hourlyRateTests,
} from "./user_test_data.js";

function assertEquals(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(`${message}\n  expected: ${JSON.stringify(expected)}\n  actual:   ${JSON.stringify(actual)}`);
  }
}

// Runs one table of boundary tests: one Deno test per row
function boundaryTests(property, rows, check) {
  rows.filter((row) => !row.na).forEach((row) => {
    Deno.test(`${property} – ${row.type} – ${row.data}`, () => {
      const values = row.values ?? [valueOf(row)];
      for (const value of values) {
        assertEquals(check(value), row.expected, `${property} = ${JSON.stringify(value)?.slice(0, 40)}`);
      }
    });
  });
}

// ---------- 1. Boundary tests (test logs) ----------
boundaryTests("name", nameTests, (v) => User.checkName(v));
boundaryTests("email", emailTests, (v) => User.checkEmail(v));
boundaryTests("password", passwordTests, (v) => User.checkPassword(v));
boundaryTests("role", roleTests, (v) => User.checkRole(v));
boundaryTests("hourlyRate", hourlyRateTests, (v) => User.checkHourlyRate(v));

// ---------- 2. Other tests for the class ----------
const good = { name: "Tom Baker", email: "tom@shiftswap.test", password: "Pass1234!", role: "employee", hourlyRate: 12.5 };

Deno.test("valid() – a correct user gives no error", () => {
  assertEquals(User.valid(good), "", "valid user");
});

Deno.test("valid() – returns the first problem it finds", () => {
  const bad = { ...good, name: "", role: "admin" };
  assertEquals(User.valid(bad), "Please enter a name.", "first error");
});

Deno.test("valid() – checks every property in turn", () => {
  assertEquals(User.valid({ ...good, email: "tom" }), "The email must be 6 to 100 characters.", "email");
  assertEquals(User.valid({ ...good, password: "short" }), "The password must be 8 to 64 characters.", "password");
  assertEquals(User.valid({ ...good, role: "admin" }), "The role must be one of: employee, manager.", "role");
  assertEquals(User.valid({ ...good, hourlyRate: 500 }), "The hourly rate must be from 0 to 100.", "rate");
});

Deno.test("constructor – reads a row from the users table", () => {
  const u = new User({ id: 2, name: "Tom Baker", email: "tom@shiftswap.test", role: "employee", hourly_rate: 12.5 });
  assertEquals(u.id, 2, "id");
  assertEquals(u.hourlyRate, 12.5, "hourlyRate");
  assertEquals(u.isEmployee(), true, "employee");
  assertEquals(u.isManager(), false, "not a manager");
});

Deno.test("homePage() – managers and employees go to their own pages", () => {
  assertEquals(new User({ role: "manager" }).homePage(), "/manager/", "manager");
  assertEquals(new User({ role: "employee" }).homePage(), "/employee/", "employee");
});

Deno.test("firstName() and initials() – used by the sidebar", () => {
  const u = new User({ name: "  Tom Baker " });
  assertEquals(u.firstName(), "Tom", "firstName");
  assertEquals(u.initials(), "TB", "initials");
  assertEquals(new User({ name: "Priya" }).initials(), "P", "one name");
  assertEquals(new User({}).initials(), "", "no name");
});
