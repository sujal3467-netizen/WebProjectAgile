// =============================================================
// notify.js – saving in-app notifications (owner: Bikram)
// Used by the swap routes (SS-47, SS-48) and the notification routes.
// The rules for a valid notification live in the middle layer:
// classes/Notification.js (Portfolio 2).
// =============================================================

import { db } from "./db.js";
import { Notification } from "./classes/Notification.js";

// Today as "YYYY-MM-DD" (the server's own date)
export function todayText() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Save an in-app notification for a ShiftSwap user.
 *
 * @param {number} userId - ID of the recipient.
 * @param {string} message - Notification text (1–255 characters).
 * @param {string|null} link - Optional ShiftSwap page to open, e.g. "/employee/".
 * @returns {number} ID of the new notification.
 * @throws {Error} if the Notification class finds a problem.
 */
export function notify(userId, message, link = null) {
  const problem = Notification.valid({ userId, message, link }, todayText());
  if (problem) {
    throw new Error("notify: " + problem);
  }

  const statement = db.prepare(`
    INSERT INTO notifications (user_id, message, link)
    VALUES (?, ?, ?)
  `);

  const result = statement.run(Notification.toWholeNumber(userId), message.trim(), link || null);

  return Number(result.lastInsertRowid);
}

// Send the same message to every user with a role ("employee" or "manager"),
// optionally leaving one person out (e.g. the employee who caused it).
// Used by the swap routes (SS-47, SS-48) and by managers' "Send a message".
// Returns how many notifications were saved.
export function notifyRole(role, message, link = null, exceptUserId = null) {
  const users = db.prepare("SELECT id FROM users WHERE role = ?").all(role);
  let sent = 0;
  for (const user of users) {
    if (user.id !== exceptUserId) {
      notify(user.id, message, link);
      sent++;
    }
  }
  return sent;
}

// Data minimisation (Portfolio 1 ethics): delete notifications older than
// Notification.KEEP_DAYS. Run when the server starts.
// Returns how many were deleted.
export function removeOldNotifications(today = todayText()) {
  const cutOff = Notification.addDays(today, -Notification.KEEP_DAYS);
  const result = db.prepare("DELETE FROM notifications WHERE date(created_at) < ?").run(cutOff);
  return Number(result.changes);
}
