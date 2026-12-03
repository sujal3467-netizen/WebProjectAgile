// =============================================================
// Notification routes (Portfolio 2) – owner: Bikram
// Use cases: "View my notifications", "Mark as read", "Delete a notification",
//            "Send a message to staff" (managers)
//
//   GET    /api/notifications                       list MY notifications     (All)
//            ?read=unread|read  &q=text  &from=YYYY-MM-DD  &page= &limit=
//   GET    /api/notifications/count                 { unread }                (All)
//   GET    /api/notifications/recipients            people a manager can message (M)
//   POST   /api/notifications/read-all              mark all mine as read     (All)
//   POST   /api/notifications   { user_id | "all", message, link? }  send   (M)
//   GET    /api/notifications/:id                   find one of MINE          (All)
//   PUT    /api/notifications/:id   { is_read }     mark read / unread        (All)
//   DELETE /api/notifications/:id                   delete one of MINE        (All)
//
// Everyone only ever sees and changes THEIR OWN rows: every query has
// "AND user_id = ?" with the logged-in user's id (see README).
// The rules for a valid notification are in classes/Notification.js.
// =============================================================

import { db } from "../db.js";
import { checkAccess } from "../auth.js";
import { notify, notifyRole, todayText } from "../notify.js";
import { jsonResponse, errorResponse, readJson, toId, readPaging, readChoiceFilter } from "../helpers.js";
import { runList } from "../list.js";
import { Notification } from "../classes/Notification.js";   // middle layer

const FIELDS = "id, user_id, message, link, is_read, created_at";

// One of MY notifications, or undefined (someone else's looks the same as missing,
// so nobody can find out which ids exist).
function findMine(id, userId) {
  return db.prepare(`SELECT ${FIELDS} FROM notifications WHERE id = ? AND user_id = ?`).get(id, userId);
}

// ----- GET /api/notifications – List, Find (?q=) and Filter (?read=, ?from=) -----
export function handleListNotifications(request, url) {
  const { user, error } = checkAccess(request);
  if (error) return error;

  const paging = readPaging(url);
  if (paging.error) return errorResponse(paging.error, 400);

  const read = readChoiceFilter(url, "read", ["unread", "read"]);
  if (read.error) return errorResponse(read.error, 400);

  const conditions = ["user_id = ?"];
  const values = [user.id];

  if (read.value) {
    conditions.push("is_read = ?");
    values.push(read.value === "read" ? 1 : 0);
  }

  // Find: words in the message, e.g. ?q=Barista (up to 100 characters)
  const q = (url.searchParams.get("q") || "").trim();
  if (q.length > 100) return errorResponse("Search text must be 100 characters or fewer", 400);
  if (q) {
    conditions.push("message LIKE ? ESCAPE '\\'");
    values.push("%" + q.replace(/[\\%_]/g, (c) => "\\" + c) + "%");
  }

  // Filter: from a date – checked by the Notification class (last year up to today)
  const from = url.searchParams.get("from");
  if (from) {
    const problem = Notification.checkCreatedAt(from, todayText());
    if (problem) return errorResponse("from: " + problem, 400);
    conditions.push("date(created_at) >= ?");
    values.push(from);
  }

  return runList({
    fields: FIELDS,
    from: "FROM notifications",
    conditions,
    values,
    order: "ORDER BY is_read ASC, created_at DESC, id DESC",   // unread first, newest first
    paging,
  });
}

// ----- GET /api/notifications/count – for the badge on the bell -----
export function handleCountNotifications(request) {
  const { user, error } = checkAccess(request);
  if (error) return error;
  const row = db.prepare("SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND is_read = 0").get(user.id);
  return jsonResponse({ unread: row.n });
}

// ----- GET /api/notifications/recipients – who a manager can message -----
export function handleRecipients(request) {
  const { error } = checkAccess(request, "manager");
  if (error) return error;
  const people = db.prepare("SELECT id, name, role FROM users WHERE role = 'employee' ORDER BY name").all();
  return jsonResponse(people);
}

// ----- GET /api/notifications/:id – Find one -----
export function handleFindNotification(request, url, params) {
  const { user, error } = checkAccess(request);
  if (error) return error;
  const id = toId(params.id);
  const row = id && findMine(id, user.id);
  if (!row) return errorResponse("Notification not found", 404);
  return jsonResponse(row);
}

// ----- PUT /api/notifications/:id – Edit: mark read / unread -----
// Send { "is_read": true } or { "is_read": false }
export async function handleUpdateNotification(request, url, params) {
  const { user, error } = checkAccess(request);
  if (error) return error;
  const id = toId(params.id);
  if (!id || !findMine(id, user.id)) return errorResponse("Notification not found", 404);

  const body = await readJson(request);
  if (!body) return errorResponse("Please send JSON", 400);
  const problem = Notification.checkIsRead(body.is_read);
  if (problem) return errorResponse(problem, 400);

  db.prepare("UPDATE notifications SET is_read = ? WHERE id = ? AND user_id = ?")
    .run(Notification.toReadFlag(body.is_read), id, user.id);
  return jsonResponse(findMine(id, user.id));
}

// ----- POST /api/notifications/read-all -----
export function handleReadAll(request) {
  const { user, error } = checkAccess(request);
  if (error) return error;
  const result = db.prepare("UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0").run(user.id);
  return jsonResponse({ ok: true, updated: Number(result.changes) });
}

// ----- DELETE /api/notifications/:id -----
export function handleDeleteNotification(request, url, params) {
  const { user, error } = checkAccess(request);
  if (error) return error;
  const id = toId(params.id);
  if (!id || !findMine(id, user.id)) return errorResponse("Notification not found", 404);
  db.prepare("DELETE FROM notifications WHERE id = ? AND user_id = ?").run(id, user.id);
  return jsonResponse({ ok: true });
}

// ----- POST /api/notifications – Add: a manager sends a message -----
// { "user_id": 3, "message": "...", "link": "/employee/" }  one employee
// { "user_id": "all", "message": "..." }                  every employee
export async function handleCreateNotification(request) {
  const { user, error } = checkAccess(request, "manager");
  if (error) return error;

  const body = await readJson(request);
  if (!body) return errorResponse("Please send JSON", 400);
  const link = body.link === "" ? null : body.link ?? null;

  // Same rules as every other notification (Notification class).
  // For "all" the user id is checked per employee inside notify().
  const toAll = body.user_id === "all";
  const problem = Notification.valid(
    { userId: toAll ? user.id : body.user_id, message: body.message, link },
    todayText(),
  );
  if (problem) return errorResponse(problem, 400);

  const message = `${user.name}: ${body.message.trim()}`;
  if (message.length > Notification.MAX_MESSAGE) {
    return errorResponse(`The message must be ${Notification.MAX_MESSAGE - user.name.length - 2} characters or fewer.`, 400);
  }

  if (toAll) {
    const sent = notifyRole("employee", message, link);
    return jsonResponse({ ok: true, sent }, 201);
  }

  const recipientId = Notification.toWholeNumber(body.user_id);
  const person = db.prepare("SELECT id, role FROM users WHERE id = ?").get(recipientId);
  if (!person || person.role !== "employee") {
    return errorResponse("You can only message an employee", 400);
  }
  const id = notify(recipientId, message, link);
  return jsonResponse(db.prepare(`SELECT ${FIELDS} FROM notifications WHERE id = ?`).get(id), 201);
}
