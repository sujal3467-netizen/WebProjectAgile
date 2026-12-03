// =============================================================
// notifications.js – the bell page (owner: Bikram, Portfolio 2)
// Presentation layer for the Notification component:
//   List, Find (search), Filter (unread/read, from date), Edit (read/unread),
//   Delete, and – for managers – Add (send a message).
// All checks are done again on the server by the Notification class;
// the page only shows the server's error messages.
// Needs /js/api.js loaded first.
// =============================================================

const PAGE_SIZE = 10;
const MAX_MESSAGE = 255;                  // same limit as Notification.MAX_MESSAGE

const listBox = document.getElementById("notification-list");
const messageBox = document.getElementById("message");
const badge = document.getElementById("unread-badge");
const filterForm = document.getElementById("filter-form");
const pageInfo = document.getElementById("page-info");
const prevButton = document.getElementById("prev-page");
const nextButton = document.getElementById("next-page");

let me = null;
let page = 1;
let pages = 1;

// ---------- small helpers ----------

// Show a success or error message at the top of the page
function showMessage(text, isError = false) {
  messageBox.textContent = text;
  messageBox.className = "alert " + (isError ? "alert-error" : "alert-success");
  messageBox.hidden = false;
}

// "2026-12-03 09:36:00" (UTC from SQLite) -> "3 Dec, 09:36" in the user's time
function formatTime(createdAt) {
  const date = new Date(createdAt.replace(" ", "T") + "Z");
  if (isNaN(date)) return createdAt;
  return date.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

// Only follow links to our own pages (the server refuses others too)
function safeLink(link) {
  return typeof link === "string" && link.startsWith("/") && !link.startsWith("//") ? link : null;
}

// ---------- List, Find and Filter ----------

function currentFilters() {
  const params = new URLSearchParams({ page, limit: PAGE_SIZE });
  const q = document.getElementById("filter-q").value.trim();
  const read = document.getElementById("filter-read").value;
  const from = document.getElementById("filter-from").value;
  if (q) params.set("q", q);
  if (read) params.set("read", read);
  if (from) params.set("from", from);
  return params;
}

async function loadList() {
  try {
    const result = await api.get("/api/notifications?" + currentFilters());
    pages = result.pages;
    drawList(result.items, result.total);
  } catch (error) {
    listBox.innerHTML = "";
    pageInfo.textContent = "";            // don't show the old count next to an error
    showMessage(error.message, true);
  }
  loadCount();
}

function drawList(items, total) {
  listBox.innerHTML = "";
  if (items.length === 0) {
    const empty = document.createElement("li");
    empty.className = "text-muted";
    empty.textContent = "No notifications match.";
    listBox.append(empty);
  }

  for (const item of items) {
    const li = document.createElement("li");
    li.className = "notification" + (item.is_read ? "" : " unread");

    const text = document.createElement("p");
    text.className = "notification-text";
    text.textContent = item.message;        // textContent: a message can never inject HTML

    const meta = document.createElement("p");
    meta.className = "text-muted notification-meta";
    meta.textContent = formatTime(item.created_at) + (item.is_read ? " · Read" : " · New");

    const actions = document.createElement("div");
    actions.className = "notification-actions";

    const link = safeLink(item.link);
    if (link) {
      const open = document.createElement("a");
      open.className = "btn btn-secondary btn-small";
      open.href = link;
      open.textContent = "Open";
      open.addEventListener("click", () => setRead(item.id, true, false));
      actions.append(open);
    }

    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "btn btn-secondary btn-small";
    toggle.textContent = item.is_read ? "Mark unread" : "Mark read";
    toggle.addEventListener("click", () => setRead(item.id, !item.is_read));

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "btn btn-danger btn-small";
    remove.textContent = "Delete";
    remove.setAttribute("aria-label", "Delete notification: " + item.message.slice(0, 40));
    remove.addEventListener("click", () => deleteOne(item.id));

    actions.append(toggle, remove);
    li.append(text, meta, actions);
    listBox.append(li);
  }

  pageInfo.textContent = `Page ${page} of ${pages} · ${total} notification${total === 1 ? "" : "s"}`;
  prevButton.disabled = page <= 1;
  nextButton.disabled = page >= pages;
}

async function loadCount() {
  try {
    const { unread } = await api.get("/api/notifications/count");
    badge.textContent = unread;
    badge.hidden = unread === 0;
    document.title = (unread ? `(${unread}) ` : "") + "Notifications – ShiftSwap";
  } catch {
    badge.hidden = true;
  }
}

// ---------- Edit and Delete ----------

async function setRead(id, isRead, reload = true) {
  try {
    await api.put(`/api/notifications/${id}`, { is_read: isRead });
    if (reload) loadList();
  } catch (error) {
    showMessage(error.message, true);
  }
}

async function deleteOne(id) {
  // A normal page confirm keeps the user from deleting by accident
  if (!confirm("Delete this notification?")) return;
  try {
    await api.del(`/api/notifications/${id}`);
    showMessage("Notification deleted.");
    loadList();
  } catch (error) {
    showMessage(error.message, true);
  }
}

document.getElementById("read-all").addEventListener("click", async () => {
  try {
    const { updated } = await api.post("/api/notifications/read-all");
    showMessage(updated ? `${updated} marked as read.` : "Everything is already read.");
    loadList();
  } catch (error) {
    showMessage(error.message, true);
  }
});

// ---------- Filters and paging ----------

filterForm.addEventListener("submit", (event) => {
  event.preventDefault();
  page = 1;
  loadList();
});
filterForm.addEventListener("reset", () => {
  page = 1;
  setTimeout(loadList, 0);        // after the browser has cleared the fields
});
prevButton.addEventListener("click", () => { page--; loadList(); });
nextButton.addEventListener("click", () => { page++; loadList(); });

// ---------- Managers: send a message (Add) ----------

async function setUpSendForm() {
  document.getElementById("send-section").hidden = false;
  document.getElementById("subtitle").textContent = "Swap updates – and messages you can send to staff";

  const toSelect = document.getElementById("send-to");
  const people = await api.get("/api/notifications/recipients");
  for (const person of people) {
    const option = document.createElement("option");
    option.value = person.id;
    option.textContent = person.name;
    toSelect.append(option);
  }

  const textBox = document.getElementById("send-text");
  const counter = document.getElementById("send-count");
  textBox.addEventListener("input", () => {
    const length = textBox.value.trim().length;
    counter.textContent = `${length} / ${MAX_MESSAGE}`;
    counter.style.color = length > MAX_MESSAGE ? "var(--danger)" : "";
  });

  document.getElementById("send-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      const result = await api.post("/api/notifications", {
        user_id: toSelect.value === "all" ? "all" : Number(toSelect.value),
        message: textBox.value,
        link: document.getElementById("send-link").value,
      });
      showMessage(result.sent !== undefined ? `Sent to ${result.sent} employees.` : "Message sent.");
      textBox.value = "";
      counter.textContent = `0 / ${MAX_MESSAGE}`;
    } catch (error) {
      showMessage(error.message, true);      // e.g. "Please write a message."
    }
  });
}

// ---------- Log out and start ----------

document.getElementById("logout-button").addEventListener("click", async () => {
  try { await api.post("/api/logout"); } finally { location.href = "/"; }
});

async function start() {
  me = await api.get("/api/me");
  document.getElementById("home-link").href = me.role === "manager" ? "/manager/dashboard.html" : "/employee/shifts.html";
  if (me.role === "manager") await setUpSendForm();
  loadList();
}

start();
