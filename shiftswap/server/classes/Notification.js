// =============================================================
// Notification.js  –  the Notification class (Bikram – Notifications)
//
// Middle layer: one row of the notifications table and the rules
// that decide if a notification is valid.
//
//   notifications ( id, user_id, message, link, is_read, created_at )
//                   PK  FK->users  string string Boolean  date
//
// Each check...() returns "" when the value is OK, or an error message.
// valid() runs the checks and returns the FIRST problem it finds.
//
// This file has no database code, so the same rules are used by
// notify.js, routes/notifications.js and the tests
// (tests/notification_test.js).
// =============================================================

export class Notification {
  // Limits used by the checks (these are the boundaries in the test logs)
  static MAX_ID = 2147483647;    // largest whole-number id we accept
  static MIN_MESSAGE = 1;        // a message needs at least 1 character (after trimming spaces)
  static MAX_MESSAGE = 255;      // and fits on a phone screen in two or three lines
  static MAX_LINK = 100;         // longest page address we store, e.g. "/employee/open-shifts.html"
  static KEEP_DAYS = 365;        // data minimisation: notifications are deleted after one year

  // Build a Notification from a database row (or an API answer)
  constructor(row = {}) {
    this.id = row.id ?? null;
    this.userId = row.user_id ?? null;
    this.message = row.message ?? "";
    this.link = row.link ?? null;
    this.isRead = row.is_read === 1 || row.is_read === true;   // SQLite stores 0/1
    this.createdAt = row.created_at ?? null;
  }

  // ---------- what the bell page needs ----------

  isUnread() {
    return !this.isRead;
  }

  hasLink() {
    return this.link !== null && this.link !== "";
  }

  // First part of a long message for the list, e.g. "Leo Martin posted a sh…"
  preview(length = 60) {
    return this.message.length <= length ? this.message : this.message.slice(0, length - 1).trimEnd() + "…";
  }

  // Older than KEEP_DAYS -> removed by removeOldNotifications() in notify.js
  isExpired(today) {
    if (!this.createdAt) return false;
    return this.createdAt.slice(0, 10) < Notification.addDays(today, -Notification.KEEP_DAYS);
  }

  // ---------- small helpers ----------

  // A whole number from 1 to MAX_ID, written as a number or as digits ("3").
  // Returns the number, or null if it isn't one. (true, 2.5, "3a" and "" are all rejected.)
  static toWholeNumber(value) {
    if (typeof value === "number") {
      return Number.isInteger(value) && value >= 1 && value <= Notification.MAX_ID ? value : null;
    }
    if (typeof value === "string" && /^\d+$/.test(value.trim())) {
      return Notification.toWholeNumber(Number(value.trim()));
    }
    return null;
  }

  // true for a real date written as YYYY-MM-DD (so 2026-02-30 is false)
  static isRealDate(text) {
    if (typeof text !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
    const [y, m, d] = text.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
  }

  // "2026-12-03" + -365 days -> "2025-12-03"
  static addDays(dateText, days) {
    const [y, m, d] = dateText.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
  }

  // is_read as the database stores it: true/1 -> 1, false/0 -> 0
  static toReadFlag(value) {
    return value === true || value === 1 ? 1 : 0;
  }

  // ---------- one check per property ----------

  // user_id: required, a whole number from 1 to MAX_ID (who should see it)
  static checkUserId(value) {
    if (value === undefined || value === null || value === "") {
      return "Please choose who should get this notification.";
    }
    if (Notification.toWholeNumber(value) === null) {
      return `The user id must be a whole number from 1 to ${Notification.MAX_ID}.`;
    }
    return "";
  }

  // message: required text, 1 to 255 characters once spaces at the ends are removed
  static checkMessage(value) {
    if (value === undefined || value === null) return "Please write a message.";
    if (typeof value !== "string") return "The message must be text.";
    const length = value.trim().length;
    if (length < Notification.MIN_MESSAGE) return "Please write a message.";
    if (length > Notification.MAX_MESSAGE) {
      return `The message must be ${Notification.MAX_MESSAGE} characters or fewer.`;
    }
    return "";
  }

  // link: optional (null or "" = no link). Otherwise a page on ShiftSwap:
  // starts with one "/", up to 100 characters. Outside websites are refused,
  // so a notification can never send someone to a fake login page.
  static checkLink(value) {
    if (value === undefined || value === null || value === "") return "";
    if (typeof value !== "string") return "The link must be text.";
    if (!value.startsWith("/") || value.startsWith("//") || /\s/.test(value)) {
      return "The link must be a ShiftSwap page starting with /";
    }
    if (value.length > Notification.MAX_LINK) {
      return `The link must be ${Notification.MAX_LINK} characters or fewer.`;
    }
    return "";
  }

  // is_read: a Boolean. true/false, or 1/0 as SQLite stores it. Nothing else.
  static checkIsRead(value) {
    if (value === undefined || value === null || value === "") return "Please say if the notification is read.";
    if (value === true || value === false || value === 0 || value === 1) return "";
    return "is_read must be true or false (1 or 0).";
  }

  // created_at: a real date (YYYY-MM-DD, or SQLite's "YYYY-MM-DD HH:MM:SS"),
  // from KEEP_DAYS ago up to today. Not in the future; older ones are deleted.
  // Also used for the bell page's "from" filter.
  static checkCreatedAt(value, today) {
    if (value === undefined || value === null || value === "") return "Please give a date.";
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}( \d{2}:\d{2}:\d{2})?$/.test(value)) {
      return "The date must be a real date (YYYY-MM-DD).";
    }
    const date = value.slice(0, 10);
    if (!Notification.isRealDate(date)) return "The date must be a real date (YYYY-MM-DD).";
    if (date > today) return "The date can't be in the future.";
    if (date < Notification.addDays(today, -Notification.KEEP_DAYS)) {
      return "Notifications are only kept for one year.";
    }
    return "";
  }

  // ---------- all the checks together ----------
  // data: { userId, message, link, isRead, createdAt }
  // isRead and createdAt are optional (a new notification is unread, dated now).
  // Returns "" if everything is OK, otherwise the first problem.
  static valid(data, today) {
    return Notification.checkUserId(data.userId)
      || Notification.checkMessage(data.message)
      || Notification.checkLink(data.link)
      || Notification.checkIsRead(data.isRead ?? false)
      || (data.createdAt === undefined ? "" : Notification.checkCreatedAt(data.createdAt, today));
  }
}
