// Tests for the Shift class (Lajja – Manager App)
// Run with:  deno task test
//
// 1. Boundary tests for every property checked by valid()
//    (these are the tests written up in the Portfolio 2 test logs)
// 2. Other tests for the rest of the class (hours, isOpen, valid)

import "../www/manager/js/Shift.js";
import {
  TODAY, END_START, LENGTH_START, valueOf,
  shiftDateTests, startTimeTests, endTimeTests, lengthTests, positionTests, assignedToTests,
} from "./shift_test_data.js";

const Shift = globalThis.Shift;

function assertEquals(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(`${message}\n  expected: ${JSON.stringify(expected)}\n  actual:   ${JSON.stringify(actual)}`);
  }
}

// Runs one table of boundary tests: one Deno test per row
function boundaryTests(property, rows, check) {
  rows.forEach((row, n) => {
    Deno.test(`${property} – ${row.type} – ${row.data}`, () => {
      const values = row.values ?? [valueOf(row)];
      for (const value of values) {
        assertEquals(check(value, row), row.expected, `${property} = ${JSON.stringify(value)}`);
      }
    });
  });
}

// ---------- 1. Boundary tests (test logs) ----------
boundaryTests("shiftDate", shiftDateTests, (v, row) => Shift.checkShiftDate(v, TODAY, row.isEdit ?? false));
boundaryTests("startTime", startTimeTests, (v) => Shift.checkStartTime(v));
boundaryTests("endTime", endTimeTests, (v) => Shift.checkEndTime(v, END_START));
boundaryTests("shift length", lengthTests, (v, row) => Shift.checkLength(row.start ?? LENGTH_START, v));
boundaryTests("position", positionTests, (v) => Shift.checkPosition(v));
boundaryTests("assignedTo", assignedToTests, (v) => Shift.checkAssignedTo(v));

// ---------- 2. Other tests for the class ----------
const good = { shiftDate: "2026-12-10", startTime: "09:00", endTime: "17:00", position: "Barista", assignedTo: 2 };

Deno.test("valid() – a correct shift gives no error", () => {
  assertEquals(Shift.valid(good, TODAY), "", "valid shift");
});

Deno.test("valid() – an open shift (nobody assigned) is allowed", () => {
  assertEquals(Shift.valid({ ...good, assignedTo: null }, TODAY), "", "open shift");
});

Deno.test("valid() – returns the first problem it finds", () => {
  const bad = { ...good, shiftDate: "", position: "" };
  assertEquals(Shift.valid(bad, TODAY), "Please choose a date.", "first error");
});

Deno.test("valid() – a past date is allowed when editing", () => {
  assertEquals(Shift.valid({ ...good, shiftDate: "2026-11-20" }, TODAY, true), "", "edit past shift");
});

Deno.test("constructor – reads a shift from the API", () => {
  const shift = new Shift({ id: 5, shift_date: "2026-12-10", start_time: "09:00", end_time: "17:30", position: "Till", assigned_to: 3, status: "assigned" });
  assertEquals(shift.id, 5, "id");
  assertEquals(shift.position, "Till", "position");
  assertEquals(shift.assignedTo, 3, "assignedTo");
});

Deno.test("hours() – 09:00 to 17:30 is 8.5 hours", () => {
  const shift = new Shift({ start_time: "09:00", end_time: "17:30" });
  assertEquals(shift.hours(), 8.5, "hours");
});

Deno.test("isOpen() – true for an open shift, false for an assigned one", () => {
  assertEquals(new Shift({ status: "open" }).isOpen(), true, "open");
  assertEquals(new Shift({ assigned_to: 2, status: "assigned" }).isOpen(), false, "assigned");
  assertEquals(new Shift({}).isOpen(), true, "no one assigned defaults to open");
});
