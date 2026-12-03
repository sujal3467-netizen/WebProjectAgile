// Tests for the Notification class (Bikram – Notifications)
// Run with:  deno task test
//
// 1. Boundary tests for every property checked by valid()
//    (these are the tests written up in the Portfolio 2 test logs)
// 2. Other tests for the rest of the class (TDD tests – no test log needed)

import { Notification } from "../server/classes/Notification.js";
import {
  TODAY, valueOf,
  userIdTests, messageTests, linkTests, isReadTests, createdAtTests,
} from "./notification_test_data.js";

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
        assertEquals(check(value), row.expected, `${property} = ${JSON.stringify(value)?.slice(0, 40)}`);
      }
    });
  });
}

// ---------- 1. Boundary tests (test logs) ----------
boundaryTests("userId", userIdTests, (v) => Notification.checkUserId(v));
boundaryTests("message", messageTests, (v) => Notification.checkMessage(v));
boundaryTests("link", linkTests, (v) => Notification.checkLink(v));
boundaryTests("isRead", isReadTests, (v) => Notification.checkIsRead(v));
boundaryTests("createdAt", createdAtTests, (v) => Notification.checkCreatedAt(v, TODAY));

// ---------- 2. Other tests for the class ----------
const good = { userId: 2, message: "Your swap was approved", link: "/employee/my-swaps.html" };

Deno.test("valid() – a correct notification gives no error", () => {
  assertEquals(Notification.valid(good, TODAY), "", "valid notification");
});

Deno.test("valid() – no link and no date is allowed (new notification)", () => {
  assertEquals(Notification.valid({ userId: 2, message: "Hi" }, TODAY), "", "minimal");
});

Deno.test("valid() – returns the first problem it finds", () => {
  const bad = { ...good, userId: 0, message: "" };
  assertEquals(Notification.valid(bad, TODAY), "The user id must be a whole number from 1 to 2147483647.", "first error");
});

Deno.test("valid() – checks is_read and created_at when they are given", () => {
  assertEquals(Notification.valid({ ...good, isRead: "yes" }, TODAY), "is_read must be true or false (1 or 0).", "isRead");
  assertEquals(Notification.valid({ ...good, createdAt: "2026-12-04" }, TODAY), "The date can't be in the future.", "createdAt");
});

Deno.test("constructor – reads a row from the notifications table", () => {
  const n = new Notification({ id: 4, user_id: 2, message: "Hello", link: null, is_read: 0, created_at: "2026-12-03 09:00:00" });
  assertEquals(n.id, 4, "id");
  assertEquals(n.userId, 2, "userId");
  assertEquals(n.isRead, false, "0 -> false");
  assertEquals(n.isUnread(), true, "unread");
  assertEquals(n.hasLink(), false, "no link");
});

Deno.test("constructor – is_read 1 becomes true", () => {
  assertEquals(new Notification({ is_read: 1 }).isRead, true, "1 -> true");
});

Deno.test("preview() – shortens long messages and keeps short ones", () => {
  assertEquals(new Notification({ message: "Short" }).preview(10), "Short", "short");
  assertEquals(new Notification({ message: "A".repeat(20) }).preview(10), "AAAAAAAAA…", "long");
});

Deno.test("isExpired() – only notifications older than one year", () => {
  assertEquals(new Notification({ created_at: "2025-12-03 10:00:00" }).isExpired(TODAY), false, "365 days");
  assertEquals(new Notification({ created_at: "2025-12-02 10:00:00" }).isExpired(TODAY), true, "366 days");
});

Deno.test("toReadFlag() – turns true/false into 1/0 for SQLite", () => {
  assertEquals(Notification.toReadFlag(true), 1, "true");
  assertEquals(Notification.toReadFlag(false), 0, "false");
  assertEquals(Notification.toReadFlag(1), 1, "1");
});

Deno.test("addDays() – handles a leap year and a new year", () => {
  assertEquals(Notification.addDays("2028-03-01", -1), "2028-02-29", "leap year");
  assertEquals(Notification.addDays("2026-12-31", 1), "2027-01-01", "new year");
});
