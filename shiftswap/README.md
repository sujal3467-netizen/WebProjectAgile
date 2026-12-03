# ShiftSwap

A website that lets part-time workers (cafés, retail, warehouses) swap shifts without messy group chats. Works on phones and laptops. Two roles: **employees** and **managers**.

Agile Development Team Project – 6 one-week Scrum sprints. Jira space key: **SS**.

| Person | Part |
|---|---|
| Masrur | Employee app (`www/employee/`) and login page (`www/index.html`) |
| Lajja | Manager app (`www/manager/`) and the Jira board |
| Sujal | Backend: Deno server, SQLite database, API routes, `www/js/api.js` – and Scrum Master |
| Bikram | Style guide and `style.css`, notifications, responsive design, testing |

---

## Run it

You need **Deno 2.2 or newer** (`deno --version`; update with `deno upgrade`).

```bash
deno task start          # starts the server on port 8000
deno task reset-db       # wipes the database and reloads the test data
deno task check-access   # (server running, fresh data) tests who can call every route
deno task test           # runs the class tests (boundary tests for the test logs + other tests)
```

### Large test data (Sprint 3, SS-59)

```bash
deno task seed-large     # normal demo data + 80 extra employees + about a year of shifts
deno task reset-db       # back to the small demo data
```

`seed-large` keeps every demo account and this week's demo shifts exactly as in `seed.sql`, then adds about **10,700 shifts** and **1,160 swap requests** around them (six months back, six months ahead, swaps in every state). It then measures our filtered lists **with and without indexes** and prints SQLite's plan for each.

Measured on 10,720 shifts (average of 200 runs):

| List | Without indexes | With indexes | SQLite's plan |
|---|---|---|---|
| Tom's shifts, next 30 days | 0.41 ms | 0.06 ms | `USING INDEX idx_shifts_assigned` |
| Open shifts from today | 0.54 ms | 0.04 ms | `USING INDEX idx_shifts_status` |
| One week of the rota | 0.48 ms | 0.02 ms | `USING INDEX idx_shifts_date` |

Through the real API, a filtered, paged list on this data comes back in about 4 ms. The indexes are at the end of `server/schema.sql`. There is deliberately **no** index on `swap_requests.status`: measured, it made the query slower, because each status matches a large share of a small table.

> **After pulling a change to `server/schema.sql`, run `deno task reset-db`.** SQLite can't change a table's rules in place, so the database must be rebuilt. (Week 4: swap requests can now be `cancelled`.)

- Laptop: open http://localhost:8000 (use Chrome phone view: F12 → phone icon).
- Phone: connect to the same Wi-Fi/hotspot and open `http://<laptop-IP>:8000`
  (Windows: `ipconfig` → IPv4 Address). Allow Deno through the firewall if asked.
- The database (`server/shiftswap.db`) is created automatically on first start. It is **not** in Git – everyone has their own copy.

Check it works: http://localhost:8000/api/health shows the row count of every table.

## Test logins

All passwords are **password123**.

| id | Name | Email | Role |
|---|---|---|---|
| 1 | Priya Shah | priya@shiftswap.test | manager |
| 2 | Tom Baker | tom@shiftswap.test | employee |
| 3 | Aisha Khan | aisha@shiftswap.test | employee |
| 4 | Leo Martin | leo@shiftswap.test | employee |
| 5 | Sara Novak | sara@shiftswap.test | employee |

The test data always holds 10 shifts for the **current** week, two swaps (Leo's Thursday shift 7 waiting to be taken; Sara's Friday shift 8 accepted by Aisha, waiting for the manager) and two unread notifications.

## Folders

```
server/            backend (Sujal; notify.js is Bikram's)
  server.js        starts the server, sends /api/ to the routes, serves www/
  db.js            the one database connection
  schema.sql       the 5 tables
  seed.sql         test data
  routes/          API route files (from Week 2)
  classes/         middle-layer classes: SwapRequest.js (Sujal), Notification.js (Bikram) – rules, no database code
www/               the website
  index.html       login page (Masrur)
  employee/        employee pages (Masrur)
  manager/         manager pages (Lajja)
  css/style.css    shared styles (Bikram)
  js/api.js        fetch helper – use this, don't write fetch yourself (Sujal)
  notifications.html, js/notifications.js   bell page (Bikram)
docs/testing/      test cases (Bikram)
tests/             class tests: shift_test.js (Lajja), swap_request_test.js (Sujal), notification_test.js (Bikram)
```

## Git workflow

One branch per Jira item, named after it: `SS-12-login-page`. Never commit straight to `main`.

```bash
git checkout main
git pull                          # get everyone's latest work
git checkout -b SS-12-login-page  # your branch
# ...work...
git add .
git commit -m "SS-12: login form posts to /api/login"
git push -u origin SS-12-login-page
```

Then open a pull request on GitHub and ask one teammate to review it.

---

## API

All routes start with `/api/`, send and return **JSON**, and are called through `www/js/api.js`. Add it to your page before your own script:

```html
<script src="/js/api.js"></script>
```

Then, inside an `async` function:

```js
const me     = await api.get("/api/me");
const result = await api.post("/api/swaps", { shift_id: 7 });
await api.put("/api/shifts/7", { position: "Till" });
await api.del("/api/shifts/7");
```

- If the server answers with an error, `api` **throws** it, with the server's message in `error.message`. Wrap calls in `try/catch` to show it on the page.
- If the user isn't logged in (401), `api` sends them to the login page automatically (except on the login page itself).
- Never write `fetch` yourself – if `api.js` is missing something, ask Sujal.

**Example – login form (for Masrur):**

```js
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const result = await api.post("/api/login", {
      email: emailInput.value,
      password: passwordInput.value,
    });
    // Send each role to its own pages
    location.href = result.user.role === "manager" ? "/manager/" : "/employee/";
  } catch (error) {
    message.textContent = error.message;   // "Email or password is wrong"
  }
});
```

**Example – check who is logged in (any page):**

```js
const me = await api.get("/api/me");          // not logged in -> goes to login page
welcome.textContent = `Hello, ${me.name}`;
```

### Rules every route follows

- **Logging in:** after `POST /api/login`, the server sets a secure cookie holding a session token. The browser sends it automatically, so pages never handle the token themselves.
- **Success:** status `200` (or `201` when something was created) and JSON data.
- **Errors:** always `{ "error": "message a human can read" }` with a status code:

| Code | Meaning | Example |
|---|---|---|
| 400 | Bad input | `{ "error": "end_time must be after start_time" }` |
| 401 | Not logged in | `{ "error": "Please log in" }` |
| 403 | Wrong role / not yours | `{ "error": "Only managers can approve swaps" }` |
| 404 | Doesn't exist | `{ "error": "Shift not found" }` |

- Dates are `"YYYY-MM-DD"`, times are `"HH:MM"` (24-hour).
- **Access is checked on the server, never only in the page.** Every protected route starts with `checkAccess(request)` (anyone logged in) or `checkAccess(request, "manager")` / `checkAccess(request, "employee")`. Ownership is checked too: you can only offer your own shift, can't accept your own swap, and only see your own swaps. `deno task check-access` tests all of this (34 checks).
- **Bikram – notification routes:** use `checkAccess(request)` and only touch the logged-in user's rows, e.g. `UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?`, so nobody can mark someone else's notifications as read.

### Route list (the contract)

**Who:** E = employee, M = manager, All = anyone logged in, Public = no login.

#### Login (Sprint 1)

| Method | Route | Who | Send | Returns |
|---|---|---|---|---|
| POST | `/api/login` | Public | `{ email, password }` | `{ user: { id, name, role } }` |
| POST | `/api/logout` | All | – | `{ ok: true }` |
| GET | `/api/me` | All | – | `{ id, name, email, role, hourly_rate }` |

After login, send managers to `/manager/` and employees to `/employee/` based on `user.role`.

- Email is not case-sensitive (`Tom@ShiftSwap.test` works).
- Wrong email **or** wrong password both give `401 { "error": "Email or password is wrong" }` – on purpose, so attackers can't find out which emails exist.
- Missing email/password gives `400 { "error": "Please send an email and a password" }`.
- A login lasts **8 hours**; after that `/api/me` returns 401 and `api.js` sends the user to the login page.

#### Shifts (Sprint 1)

| Method | Route | Who | Send | Returns |
|---|---|---|---|---|
| GET | `/api/shifts/mine` | All | – | my shifts from today, earliest first |
| GET | `/api/shifts/week?start=YYYY-MM-DD` | All | `start` = a Monday | all shifts Mon–Sun, with the employee's name |
| GET | `/api/shifts/open` | All | – | shifts with status `open` |
| POST | `/api/shifts` | M | `{ shift_date, start_time, end_time, position, assigned_to }` | the new shift (201) |
| PUT | `/api/shifts/:id` | M | any of the fields above | the updated shift |
| DELETE | `/api/shifts/:id` | M | – | `{ ok: true }` |

A shift looks like this:

```json
{ "id": 7, "shift_date": "2026-10-29", "start_time": "12:00", "end_time": "17:00",
  "position": "Barista", "assigned_to": 4, "assigned_name": "Leo Martin", "status": "open" }
```

- `/mine` and `/open` show shifts from **today onwards**; `/week` shows the 7 days from `start`, past or future.
- `assigned_name` is `null` for an open shift with nobody on it.
- **Create:** `assigned_to` is optional. Leave it out (or send `null`) for an open shift. It must be an **employee's** id.
- **Edit:** send only the fields you change, e.g. `{ "position": "Till" }`. Changing `assigned_to` also updates `status` (`null` → `open`, an id → `assigned`).
- **Delete** also deletes any swap requests for that shift.
- If a manager gives a shift to a **different employee**, any pending or accepted swap request for it is closed (`rejected`), because it was made by the previous employee.
- Checks that give a `400`: dates must be real (`2026-02-31` is rejected), times are `HH:MM`, `end_time` must be after `start_time` (BR6), `position` is required (max 50 characters).
- Employees calling create, edit or delete get `403 { "error": "Only managers can do this" }`.

**Example – my shifts (for Masrur, SS-42):**

```js
const shifts = await api.get("/api/shifts/mine");
if (shifts.length === 0) list.textContent = "No upcoming shifts";
for (const shift of shifts) {
  const item = document.createElement("li");
  item.textContent = `${shift.shift_date} ${shift.start_time}–${shift.end_time} · ${shift.position}`;
  list.append(item);
}
```

**Example – weekly rota and saving a shift (for Lajja, SS-43 / SS-44):**

```js
const week = await api.get("/api/shifts/week?start=2026-11-02");   // a Monday

try {
  const shift = await api.post("/api/shifts", {
    shift_date: "2026-11-10", start_time: "09:00", end_time: "17:00",
    position: "Till", assigned_to: 3,        // or null for an open shift
  });
} catch (error) {
  message.textContent = error.message;     // e.g. "end_time must be after start_time"
}

await api.put("/api/shifts/7", { assigned_to: 4 });
await api.del("/api/shifts/7");
```

#### Filters, search and paging (Sprint 3, SS-57)

Lists can be filtered **on the server**, so pages never load more than they show. Add the filters you need to the URL as query parameters; leave out any you don't need.

| Route | Filters |
|---|---|
| `GET /api/shifts/mine` | `from`, `to` (dates), `position` (part of the word, any case: `bar` finds Barista), `include_past=true` (default: from today only), `page`, `limit` |
| `GET /api/shifts/open` | `from`, `to`, `position`, `page`, `limit` |
| `GET /api/swaps/mine` | `status` (`pending`, `accepted`, `approved`, `rejected`, `cancelled`), `side` (`given` = swaps I gave away, `taken` = swaps I took or was offered), `from`, `to` (the shift's date), `page`, `limit` |
| `GET /api/shifts/week` | `employee` (a user id), `position`, `status` (`assigned` or `open`) — never paged |

**Paging:** without `page`, a route returns a plain list, exactly as before, so existing pages keep working. With `page` (and optionally `limit`, default 20, max 100) it returns:

```json
{ "items": [ ...this page's shifts... ], "total": 57, "page": 2, "limit": 20, "pages": 3 }
```

Bad filter values give a `400` with a clear message, e.g. `"from must be a date like 2026-11-01"`, `"from must be before to"`, `"status must be one of: assigned, open"`.

**Example – My shifts with a filter bar and pages (for Masrur, SS-60):**

```js
// Build the URL only from the filters the user filled in
const params = new URLSearchParams({ page: currentPage, limit: 10 });
if (fromInput.value) params.set("from", fromInput.value);       // <input type="date"> gives YYYY-MM-DD
if (toInput.value) params.set("to", toInput.value);
if (positionInput.value.trim()) params.set("position", positionInput.value.trim());
if (pastCheckbox.checked) params.set("include_past", "true");

const result = await api.get("/api/shifts/mine?" + params);
// result.items -> the shifts to show,  result.total -> e.g. "57 shifts"
pageLabel.textContent = `Page ${result.page} of ${result.pages}`;
prevButton.disabled = result.page <= 1;
nextButton.disabled = result.page >= result.pages;
```

**Example – rota filter bar (for Lajja, SS-62):**

```js
const params = new URLSearchParams({ start: monday });
if (employeeSelect.value) params.set("employee", employeeSelect.value);
if (statusSelect.value) params.set("status", statusSelect.value);   // "assigned" or "open"
const week = await api.get("/api/shifts/week?" + params);
```

#### Swaps (Sprint 2)

| Method | Route | Who | Send | Returns |
|---|---|---|---|---|
| POST | `/api/swaps` | E (own shift) | `{ shift_id, to_user_id }` (`to_user_id` optional – leave it out to offer to anyone) | the new request (201); shift becomes `open` |
| GET | `/api/swaps/mine` | E | – | requests I made or that were offered to me |
| POST | `/api/swaps/:id/accept` | E (not the giver) | – | request now `accepted` |
| GET | `/api/swaps/pending` | M | – | requests waiting for a manager (`accepted`) |
| POST | `/api/swaps/:id/approve` | M | – | request `approved`; shift moves to the new employee |
| POST | `/api/swaps/:id/reject` | M | – | request `rejected`; shift goes back to the original employee |
| PUT | `/api/swaps/:id` | E (own request) | `{ to_user_id }` (an employee's id, or `null` for anyone) | the request, now offered to someone else – only while `pending` |
| POST | `/api/swaps/:id/cancel` | E (own request) | – | request `cancelled`; the shift is `assigned` to you again – while `pending` or `accepted` |
| GET | `/api/swaps/:id` | E (giver or colleague) or M | – | one swap request with its shift and names (Find) – 403 if you're not part of it, 404 if it doesn't exist |

**Validation – the `SwapRequest` class (`server/classes/SwapRequest.js`).** The swap routes check their input with this class, so the same rules are used by the server and by the tests:

| Property | Rule | Error |
|---|---|---|
| `shift_id` | required; whole number 1 – 2,147,483,647 | "Please choose a shift to swap." / "The shift id must be a whole number from 1 to 2147483647." |
| `to_user_id` | optional (null = anyone); whole number 1 – 2,147,483,647; not yourself; must be an employee | "to_user_id must be another employee's id, or null to offer to anyone" / "You can't offer a shift to yourself." |
| shift date | from today up to 365 days ahead | "You can only swap shifts that haven't happened yet" / "You can only swap shifts up to one year ahead." |
| `status` | one of `pending`, `accepted`, `approved`, `rejected`, `cancelled` | "The status must be one of: …" |

`deno task test` runs the boundary tests for each property (`tests/swap_request_test_data.js` holds the data, one row per line of the test log) plus tests for the class methods (`isActive`, `canBeChanged`, `canBeCancelled`, `canBeDecided`).

**Swap flow:** `pending` (posted) → `accepted` (a colleague takes it) → `approved` or `rejected` (manager decides). Each step sends a notification to the people involved.

Before the manager decides, the employee who posted it can **cancel** it (`cancelled`), and while it is still `pending` they can **change who it's offered to**. A cancelled request frees the shift, so it can be offered again later.

A swap looks like this:

```json
{ "id": 1, "status": "accepted", "created_at": "2026-11-12 10:56:36",
  "shift_id": 7, "shift_date": "2026-11-12", "start_time": "12:00", "end_time": "17:00", "position": "Barista",
  "from_user_id": 4, "from_name": "Leo Martin", "to_user_id": 2, "to_name": "Tom Baker" }
```

- `GET /api/shifts/open` now also returns **`swap_id`** (the swap to accept) and **`offered_to`** (null = anyone). A shift a manager left empty has `swap_id: null` – it can't be accepted, only assigned by a manager. Shifts someone has already accepted are hidden.
- Approve and reject each change the request **and** the shift in one transaction (BR11): approve gives the shift to `to_user_id`; reject gives it back to `from_user_id`.

| Situation | Error |
|---|---|
| Offering a shift that isn't yours | 403 "You can only swap your own shifts" (BR7) |
| Offering a shift in the past | 400 "You can only swap shifts that haven't happened yet" |
| Shift already has a pending/accepted request | 400 "This shift already has a swap request" (BR8) |
| `to_user_id` is yourself or a manager | 400 "to_user_id must be another employee's id, …" |
| Accepting your own swap | 400 "You can't accept your own swap" (BR9) |
| Someone already took it | 400 "This swap is no longer available" |
| It was offered to a different colleague | 403 "This swap was offered to someone else" (BR9) |
| Approving/rejecting before anyone accepted | 400 "Only accepted swaps can be approved – …" (BR10) |
| Approving/rejecting twice | 400 "This swap has already been decided" |
| Accepting a swap for a shift that has passed | 400 "This shift has already happened" |
| Changing or cancelling someone else's request | 403 "You can only change your own swap requests" |
| Changing a request a colleague already accepted | 400 "Only pending swap requests can be changed – you can still cancel it" |
| Cancelling twice | 400 "This swap request is already cancelled" |
| Changing or cancelling after the manager decided | 400 "This swap has already been decided" |
| Wrong role | 403 "Only employees can do this" / "Only managers can do this" |

**Example – offer a shift, open shifts, my swaps (for Masrur):**

```js
// "Offer shift" button on My shifts (leave out to_user_id to offer to anyone)
await api.post("/api/swaps", { shift_id: shift.id, to_user_id: 3 });

// Open shifts page: only show Accept when there is a swap to accept
const open = await api.get("/api/shifts/open");
for (const shift of open) {
  if (shift.swap_id && shift.assigned_to !== me.id) {
    // Accept button:
    await api.post(`/api/swaps/${shift.swap_id}/accept`);
  }
}

const mySwaps = await api.get("/api/swaps/mine");   // newest first, with status
```

**Example – edit and cancel on My swaps (for Masrur, SS-61):**

```js
// Show the buttons only on MY requests that are still undecided
const mine = swap.from_user_id === me.id;
editButton.hidden   = !(mine && swap.status === "pending");
cancelButton.hidden = !(mine && (swap.status === "pending" || swap.status === "accepted"));

await api.put(`/api/swaps/${swap.id}`, { to_user_id: 3 });     // offer to Aisha instead
await api.put(`/api/swaps/${swap.id}`, { to_user_id: null });  // offer to anyone
await api.post(`/api/swaps/${swap.id}/cancel`);                // take it back
```

**Example – pending swaps page (for Lajja):**

```js
const waiting = await api.get("/api/swaps/pending");
// each has from_name, to_name, shift_date, start_time, end_time, position
await api.post(`/api/swaps/${swap.id}/approve`);
await api.post(`/api/swaps/${swap.id}/reject`);
```

**Notifications:** `server/notify.js` has `notify(userId, message, link)`. A starter version is included so the swap routes work; Bikram owns the file and the bell page.

#### Hours and staff (Sprint 3)

| Method | Route | Who | Send | Returns |
|---|---|---|---|---|
| GET | `/api/hours/mine` | E | – | `{ hours, hourly_rate, pay }` for my shifts |
| GET | `/api/staff` | M | – | every employee with their hours and pay |

#### Notifications (Bikram, Portfolio 2)

Everyone only sees and changes **their own** notifications (every query has `AND user_id = ?`). Someone else's notification answers 404, as if it didn't exist. The rules are in `server/classes/Notification.js`.

| Method | Route | Who | Send | Returns |
|---|---|---|---|---|
| GET | `/api/notifications` | All | `?read=unread\|read` `&q=text` `&from=YYYY-MM-DD` `&page=&limit=` | my notifications, unread first, newest first |
| GET | `/api/notifications/count` | All | – | `{ unread }` for the badge |
| GET | `/api/notifications/:id` | All (own only) | – | one notification |
| PUT | `/api/notifications/:id` | All (own only) | `{ is_read: true\|false }` | the notification |
| POST | `/api/notifications/read-all` | All | – | `{ ok, updated }` |
| DELETE | `/api/notifications/:id` | All (own only) | – | `{ ok: true }` |
| POST | `/api/notifications` | M | `{ user_id: 3 \| "all", message, link? }` | the notification (201), or `{ ok, sent }` for "all" |
| GET | `/api/notifications/recipients` | M | – | employees a manager can message |

- `message`: 1–255 characters. `link`: optional, must be a ShiftSwap page starting with `/` (no outside websites), up to 100 characters.
- Notifications older than one year are deleted when the server starts (data minimisation).
- Page: http://localhost:8000/notifications.html ("Alerts" in every menu).

#### Working now

| Method | Route | Who | Returns |
|---|---|---|---|
| GET | `/api/health` | Public | `{ ok, message, database: { table: rowCount } }` |
| POST | `/api/login` | Public | `{ user: { id, name, role } }` + session cookie |
| POST | `/api/logout` | All | `{ ok: true }` |
| GET | `/api/me` | All | `{ id, name, email, role, hourly_rate }` |
| GET | `/api/shifts/mine` | All | my shifts from today, earliest first (filters and paging: see SS-57 section) |
| GET | `/api/shifts/week?start=` | All | 7 days of shifts with names |
| GET | `/api/shifts/open` | All | open shifts from today |
| POST | `/api/shifts` | M | the new shift (201) |
| PUT | `/api/shifts/:id` | M | the updated shift |
| DELETE | `/api/shifts/:id` | M | `{ ok: true }` |
| POST | `/api/swaps` | E | the new swap (201) |
| GET | `/api/swaps/mine` | E | my swaps, newest first |
| POST | `/api/swaps/:id/accept` | E | the swap, now `accepted` |
| GET | `/api/swaps/pending` | M | swaps waiting for a decision |
| POST | `/api/swaps/:id/approve` | M | the swap, now `approved` |
| POST | `/api/swaps/:id/reject` | M | the swap, now `rejected` |
| PUT | `/api/swaps/:id` | E | the swap, offered to someone else |
| POST | `/api/swaps/:id/cancel` | E | the swap, now `cancelled` |
| GET/PUT/DELETE | `/api/notifications…` | All / M | see the Notifications section |

**Quick test without a login page:** start the server, open http://localhost:8000, press F12 → **Console**, and type:

```js
await api.post("/api/login", { email: "tom@shiftswap.test", password: "password123" })
await api.get("/api/me")
```

---

*Route shapes may change slightly while building – any change gets agreed with the person who uses it and updated here first.*
