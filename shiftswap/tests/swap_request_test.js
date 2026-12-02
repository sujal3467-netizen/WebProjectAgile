// Tests for the SwapRequest class (Sujal – Backend)
// Run with:  deno task test
//
// 1. Boundary tests for every property checked by valid()
//    (these are the tests written up in the Portfolio 2 test logs)
// 2. Other tests for the rest of the class (TDD tests – no test log needed)

import { SwapRequest } from "../server/classes/SwapRequest.js";
import {
  TODAY, FROM_USER, valueOf,
  shiftIdTests, toUserIdTests, shiftDateTests, statusTests,
} from "./swap_request_test_data.js";

function assertEquals(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(`${message}\n  expected: ${JSON.stringify(expected)}\n  actual:   ${JSON.stringify(actual)}`);
  }
}

// Runs one table of boundary tests: one Deno test per row
function boundaryTests(property, rows, check) {
  rows.forEach((row) => {
    Deno.test(`${property} – ${row.type} – ${row.data}`, () => {
      const values = row.values ?? [valueOf(row)];
      for (const value of values) {
        assertEquals(check(value), row.expected, `${property} = ${JSON.stringify(value)}`);
      }
    });
  });
}

// ---------- 1. Boundary tests (test logs) ----------
boundaryTests("shiftId", shiftIdTests, (v) => SwapRequest.checkShiftId(v));
boundaryTests("toUserId", toUserIdTests, (v) => SwapRequest.checkToUserId(v, FROM_USER));
boundaryTests("shiftDate", shiftDateTests, (v) => SwapRequest.checkShiftDate(v, TODAY));
boundaryTests("status", statusTests, (v) => SwapRequest.checkStatus(v));

// ---------- 2. Other tests for the class ----------
const good = { shiftId: 7, fromUserId: FROM_USER, toUserId: 3, shiftDate: "2026-12-10" };

Deno.test("valid() – a correct swap request gives no error", () => {
  assertEquals(SwapRequest.valid(good, TODAY), "", "valid request");
});

Deno.test("valid() – offered to anyone (toUserId null) is allowed", () => {
  assertEquals(SwapRequest.valid({ ...good, toUserId: null }, TODAY), "", "anyone");
});

Deno.test("valid() – returns the first problem it finds", () => {
  const bad = { ...good, shiftId: 0, shiftDate: "1900-01-01" };
  assertEquals(SwapRequest.valid(bad, TODAY), "The shift id must be a whole number from 1 to 2147483647.", "first error");
});

Deno.test("constructor – reads a row from the swap_requests table", () => {
  const swap = new SwapRequest({ id: 4, shift_id: 9, from_user_id: 2, to_user_id: null, status: "pending", created_at: "2026-12-01 10:00:00" });
  assertEquals(swap.id, 4, "id");
  assertEquals(swap.shiftId, 9, "shiftId");
  assertEquals(swap.isOpenToAnyone(), true, "offered to anyone");
});

Deno.test("isActive() – only pending and accepted are active (BR8)", () => {
  for (const status of SwapRequest.STATUSES) {
    const expected = status === "pending" || status === "accepted";
    assertEquals(new SwapRequest({ status }).isActive(), expected, status);
  }
});

Deno.test("canBeChanged() – only a pending request can be changed", () => {
  assertEquals(new SwapRequest({ status: "pending" }).canBeChanged(), true, "pending");
  assertEquals(new SwapRequest({ status: "accepted" }).canBeChanged(), false, "accepted");
});

Deno.test("canBeCancelled() – pending or accepted, but not once decided", () => {
  assertEquals(new SwapRequest({ status: "accepted" }).canBeCancelled(), true, "accepted");
  assertEquals(new SwapRequest({ status: "approved" }).canBeCancelled(), false, "approved");
  assertEquals(new SwapRequest({ status: "cancelled" }).canBeCancelled(), false, "cancelled");
});

Deno.test("canBeDecided() – a manager can only decide an accepted swap (BR10)", () => {
  assertEquals(new SwapRequest({ status: "accepted" }).canBeDecided(), true, "accepted");
  assertEquals(new SwapRequest({ status: "pending" }).canBeDecided(), false, "pending");
});

Deno.test("toWholeNumber() – turns \"12\" into 12 and rejects anything else", () => {
  assertEquals(SwapRequest.toWholeNumber("12"), 12, "\"12\"");
  assertEquals(SwapRequest.toWholeNumber(" 12 "), 12, "spaces around");
  assertEquals(SwapRequest.toWholeNumber("12a"), null, "\"12a\"");
  assertEquals(SwapRequest.toWholeNumber(true), null, "true");
});

Deno.test("addDays() – handles the end of a month and a year", () => {
  assertEquals(SwapRequest.addDays("2026-12-31", 1), "2027-01-01", "new year");
  assertEquals(SwapRequest.addDays("2026-12-01", 365), "2027-12-01", "one year");
});
