// =============================================================
// SwapRequest.js  –  the SwapRequest class (Sujal – Backend)
//
// Middle layer: one row of the swap_requests table and the rules
// that decide if a swap request is valid.
//
// Each check...() returns "" when the value is OK, or an error message.
// valid() runs the checks and returns the FIRST problem it finds.
//
// This file has no database code, so the same rules are used by the
// server (routes/swaps.js) and by the tests (tests/swap_request_test.js).
// =============================================================

export class SwapRequest {
  // Limits used by the checks (these are the boundaries in the test logs)
  static MAX_ID = 2147483647;      // largest whole-number id we accept
  static MAX_DAYS_AHEAD = 365;     // a swap can be for a shift up to one year ahead
  static STATUSES = ["pending", "accepted", "approved", "rejected", "cancelled"];
  static ACTIVE_STATUSES = ["pending", "accepted"];   // BR8: only one active swap per shift

  // Build a SwapRequest from a database row (or an API answer)
  constructor(row = {}) {
    this.id = row.id ?? null;
    this.shiftId = row.shift_id ?? null;
    this.fromUserId = row.from_user_id ?? null;
    this.toUserId = row.to_user_id ?? null;     // null = offered to anyone
    this.status = row.status ?? "pending";
    this.createdAt = row.created_at ?? null;
  }

  // ---------- what can happen to this request next ----------

  // Pending or accepted: still waiting for something
  isActive() {
    return SwapRequest.ACTIVE_STATUSES.includes(this.status);
  }

  // Only a pending request can be changed (SS-58)
  canBeChanged() {
    return this.status === "pending";
  }

  // A pending or accepted request can be cancelled (SS-58)
  canBeCancelled() {
    return this.isActive();
  }

  // A manager can only decide once a colleague has accepted it (BR10)
  canBeDecided() {
    return this.status === "accepted";
  }

  // Offered to anyone, rather than to one colleague
  isOpenToAnyone() {
    return this.toUserId === null;
  }

  // ---------- small helpers ----------

  // A whole number from 1 to MAX_ID, written as a number or as digits ("3").
  // Returns the number, or null if it isn't one.
  // (true, 2.5, "3a" and "" are all rejected.)
  static toWholeNumber(value) {
    if (typeof value === "number") {
      return Number.isInteger(value) && value >= 1 && value <= SwapRequest.MAX_ID ? value : null;
    }
    if (typeof value === "string" && /^\d+$/.test(value.trim())) {
      return SwapRequest.toWholeNumber(Number(value.trim()));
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

  // "2026-12-01" + 365 days -> "2027-12-01"
  static addDays(dateText, days) {
    const [y, m, d] = dateText.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d + days));
    return date.toISOString().slice(0, 10);
  }

  // ---------- one check per property ----------

  // shift_id: required, a whole number from 1 to MAX_ID
  static checkShiftId(value) {
    if (value === undefined || value === null || value === "") return "Please choose a shift to swap.";
    if (SwapRequest.toWholeNumber(value) === null) {
      return `The shift id must be a whole number from 1 to ${SwapRequest.MAX_ID}.`;
    }
    return "";
  }

  // to_user_id: optional (null or left out = offered to anyone),
  // otherwise a whole number from 1 to MAX_ID that is not the person offering it (BR9)
  static checkToUserId(value, fromUserId) {
    if (value === undefined || value === null || value === "") return "";
    const id = SwapRequest.toWholeNumber(value);
    if (id === null) return "to_user_id must be another employee's id, or null to offer to anyone";
    if (id === fromUserId) return "You can't offer a shift to yourself.";
    return "";
  }

  // The date of the shift being swapped: from today up to one year ahead (BR7)
  static checkShiftDate(value, today) {
    if (value === undefined || value === null || value === "") return "The shift has no date.";
    if (!SwapRequest.isRealDate(value)) return "The shift date must be a real date (YYYY-MM-DD).";
    if (value < today) return "You can only swap shifts that haven't happened yet";
    if (value > SwapRequest.addDays(today, SwapRequest.MAX_DAYS_AHEAD)) {
      return "You can only swap shifts up to one year ahead.";
    }
    return "";
  }

  // status: one of the five allowed words (lower case)
  static checkStatus(value) {
    if (value === undefined || value === null || value === "") return "Please give a status.";
    if (typeof value !== "string") return "The status must be text.";
    if (!SwapRequest.STATUSES.includes(value)) {
      return `The status must be one of: ${SwapRequest.STATUSES.join(", ")}.`;
    }
    return "";
  }

  // ---------- all the checks together ----------
  // data: { shiftId, fromUserId, toUserId, shiftDate, status }
  // Returns "" if everything is OK, otherwise the first problem.
  static valid(data, today) {
    return SwapRequest.checkShiftId(data.shiftId)
      || SwapRequest.checkToUserId(data.toUserId, data.fromUserId)
      || SwapRequest.checkShiftDate(data.shiftDate, today)
      || SwapRequest.checkStatus(data.status ?? "pending");
  }
}
