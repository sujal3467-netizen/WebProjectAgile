// =============================================================
// Shift.js  –  the Shift class for the Manager App (Lajja)
//
// Middle layer: one shift and the rules that decide if it is valid.
// Each check returns "" when the value is OK, or an error message.
// valid() runs all the checks and returns the first problem.
//
// It works in the browser (a normal <script>) and in the Deno tests
// (tests/shift_test.js), so the same rules are tested and used.
// =============================================================

class Shift {
  // Limits used by the checks (the boundaries in the test logs)
  static MAX_DAYS_AHEAD = 365;     // a shift can be planned up to one year ahead
  static MIN_HOURS = 1;            // shortest shift: 1 hour
  static MAX_HOURS = 12;           // longest shift: 12 hours
  static MAX_POSITION_LENGTH = 50; // same limit as the server (routes/shifts.js)
  static MAX_ID = 2147483647;      // largest whole-number id we accept

  constructor(data = {}) {
    this.id = data.id ?? null;
    this.shiftDate = data.shift_date ?? "";
    this.startTime = data.start_time ?? "";
    this.endTime = data.end_time ?? "";
    this.position = data.position ?? "";
    this.assignedTo = data.assigned_to ?? null;
    this.status = data.status ?? (this.assignedTo ? "assigned" : "open");
  }

  // Length of the shift in hours, e.g. 09:00–17:30 -> 8.5
  hours() {
    return (Shift.minutes(this.endTime) - Shift.minutes(this.startTime)) / 60;
  }

  // An open shift has nobody assigned
  isOpen() {
    return this.status === "open";
  }

  // ---------- small helpers ----------

  // "HH:MM" -> minutes since midnight
  static minutes(time) {
    const parts = String(time).split(":");
    return Number(parts[0]) * 60 + Number(parts[1]);
  }

  // true for a real date written as YYYY-MM-DD (so 2026-02-30 is false)
  static isRealDate(text) {
    if (typeof text !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
    const [y, m, d] = text.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
  }

  // true for a time from 00:00 to 23:59
  static isTime(text) {
    return typeof text === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(text);
  }

  // whole days from date "a" to date "b"
  static daysBetween(a, b) {
    const [y1, m1, d1] = a.split("-").map(Number);
    const [y2, m2, d2] = b.split("-").map(Number);
    return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
  }

  // ---------- one check per property ----------

  // today = "YYYY-MM-DD"; isEdit = true when editing an existing shift
  static checkShiftDate(shiftDate, today, isEdit = false) {
    if (shiftDate === "" || shiftDate === null || shiftDate === undefined) return "Please choose a date.";
    if (!Shift.isRealDate(shiftDate)) return "The date must be a real date (YYYY-MM-DD).";
    const days = Shift.daysBetween(today, shiftDate);
    if (days < 0 && !isEdit) return "You can't create a shift in the past.";
    if (days > Shift.MAX_DAYS_AHEAD) return "A shift can only be planned up to one year ahead.";
    return "";
  }

  static checkStartTime(startTime) {
    if (startTime === "" || startTime === null || startTime === undefined) return "Please enter a start time.";
    if (!Shift.isTime(startTime)) return "The start time must be a time from 00:00 to 23:59.";
    return "";
  }

  static checkEndTime(endTime, startTime) {
    if (endTime === "" || endTime === null || endTime === undefined) return "Please enter an end time.";
    if (!Shift.isTime(endTime)) return "The end time must be a time from 00:00 to 23:59.";
    if (Shift.isTime(startTime) && Shift.minutes(endTime) <= Shift.minutes(startTime)) {
      return "The end time must be after the start time.";
    }
    return "";
  }

  // length rule: from 1 hour to 12 hours
  static checkLength(startTime, endTime) {
    if (!Shift.isTime(startTime) || !Shift.isTime(endTime)) return "Enter a valid start and end time first.";
    const hours = (Shift.minutes(endTime) - Shift.minutes(startTime)) / 60;
    if (hours <= 0) return "The end time must be after the start time.";
    if (hours < Shift.MIN_HOURS) return "A shift must be at least 1 hour long.";
    if (hours > Shift.MAX_HOURS) return "A shift can't be longer than 12 hours.";
    return "";
  }

  static checkPosition(position) {
    if (typeof position !== "string") return "The position must be text.";
    const text = position.trim();
    if (text.length === 0) return "Please choose a position.";
    if (text.length > Shift.MAX_POSITION_LENGTH) return "The position must be 50 characters or fewer.";
    return "";
  }

  // assignedTo: null or "" = open shift; otherwise an employee id (whole number from 1)
  static checkAssignedTo(assignedTo) {
    if (assignedTo === null || assignedTo === undefined || assignedTo === "") return "";
    const id = Number(assignedTo);
    if (typeof assignedTo === "boolean" || !Number.isInteger(id)) return "Please choose an employee from the list.";
    if (id < 1 || id > Shift.MAX_ID) return "Please choose an employee from the list.";
    return "";
  }

  // ---------- all checks together ----------

  // fields = { shiftDate, startTime, endTime, position, assignedTo }
  static valid(fields, today, isEdit = false) {
    return (
      Shift.checkShiftDate(fields.shiftDate, today, isEdit) ||
      Shift.checkStartTime(fields.startTime) ||
      Shift.checkEndTime(fields.endTime, fields.startTime) ||
      Shift.checkLength(fields.startTime, fields.endTime) ||
      Shift.checkPosition(fields.position) ||
      Shift.checkAssignedTo(fields.assignedTo)
    );
  }
}

// Make the class available to the Deno tests as well as the browser
globalThis.Shift = Shift;
