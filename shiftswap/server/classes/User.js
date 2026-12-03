// =============================================================
// User.js  –  the User class (Masrur – Employee App and login)
//
// Middle layer: one row of the users table and the rules that
// decide if a user is valid.
//
//   users ( id, name, email, password_hash, role, hourly_rate )
//           PK  string string  string        string  number
//
// Each check...() returns "" when the value is OK, or an error message.
// valid() runs the checks and returns the FIRST problem it finds.
//
// This file has no database code, so the same rules can be used by the
// routes and by the tests (tests/user_test.js).
// The password itself is never stored: only the salted hash (see auth.js).
// =============================================================

export class User {
  // Limits used by the checks (these are the boundaries in the test logs)
  static MAX_NAME = 50;          // a name fits on one line of the sidebar
  static MIN_EMAIL = 6;          // shortest possible address: "a@b.co"
  static MAX_EMAIL = 100;
  static MIN_PASSWORD = 8;
  static MAX_PASSWORD = 64;
  static ROLES = ["employee", "manager"];
  static MIN_RATE = 0;           // pounds per hour
  static MAX_RATE = 100;

  // Build a User from a database row (or an API answer)
  constructor(row = {}) {
    this.id = row.id ?? null;
    this.name = row.name ?? "";
    this.email = row.email ?? "";
    this.role = row.role ?? "employee";
    this.hourlyRate = row.hourly_rate ?? 0;
  }

  // ---------- what the pages need ----------

  isManager() {
    return this.role === "manager";
  }

  isEmployee() {
    return this.role === "employee";
  }

  // "Tom Baker" -> "Tom"
  firstName() {
    return this.name.trim().split(/\s+/)[0] ?? "";
  }

  // "Tom Baker" -> "TB" (the round badge in the sidebar)
  initials() {
    return this.name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
  }

  // Where to send the user after logging in
  homePage() {
    return this.isManager() ? "/manager/" : "/employee/";
  }

  // ---------- one check per property ----------

  // name: required text, 1 to MAX_NAME characters after trimming spaces
  static checkName(value) {
    if (value === undefined || value === null) return "Please enter a name.";
    if (typeof value !== "string") return "The name must be text.";
    const name = value.trim();
    if (name.length === 0) return "Please enter a name.";
    if (name.length > User.MAX_NAME) return `The name must be ${User.MAX_NAME} characters or fewer.`;
    return "";
  }

  // email: required text, MIN_EMAIL to MAX_EMAIL characters, shaped like name@example.com
  static checkEmail(value) {
    if (value === undefined || value === null || value === "") return "Please enter an email.";
    if (typeof value !== "string") return "The email must be text.";
    if (value.length < User.MIN_EMAIL || value.length > User.MAX_EMAIL) {
      return `The email must be ${User.MIN_EMAIL} to ${User.MAX_EMAIL} characters.`;
    }
    // one @, something before it, a dot in the part after it, and no spaces
    if (!/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(value)) return "The email must look like name@example.com.";
    return "";
  }

  // password (the one typed in the form): required text, MIN_PASSWORD to MAX_PASSWORD characters
  static checkPassword(value) {
    if (value === undefined || value === null || value === "") return "Please enter a password.";
    if (typeof value !== "string") return "The password must be text.";
    if (value.length < User.MIN_PASSWORD || value.length > User.MAX_PASSWORD) {
      return `The password must be ${User.MIN_PASSWORD} to ${User.MAX_PASSWORD} characters.`;
    }
    return "";
  }

  // role: required, one of the allowed words (lower case)
  static checkRole(value) {
    if (value === undefined || value === null || value === "") return "Please choose a role.";
    if (typeof value !== "string") return "The role must be text.";
    if (!User.ROLES.includes(value)) return `The role must be one of: ${User.ROLES.join(", ")}.`;
    return "";
  }

  // hourly_rate: required number from MIN_RATE to MAX_RATE (digits in text like "12.5" are fine)
  static checkHourlyRate(value) {
    if (value === undefined || value === null || value === "") return "Please enter an hourly rate.";
    const isNumberText = typeof value === "string" && /^-?\d+(\.\d+)?$/.test(value.trim());
    if (typeof value !== "number" && !isNumberText) return "The hourly rate must be a number.";
    const rate = Number(value);
    if (!Number.isFinite(rate)) return "The hourly rate must be a number.";
    if (rate < User.MIN_RATE || rate > User.MAX_RATE) {
      return `The hourly rate must be from ${User.MIN_RATE} to ${User.MAX_RATE}.`;
    }
    return "";
  }

  // ---------- all the checks together ----------
  // data: { name, email, password, role, hourlyRate }
  // Returns "" if everything is OK, otherwise the first problem.
  static valid(data) {
    return User.checkName(data.name)
      || User.checkEmail(data.email)
      || User.checkPassword(data.password)
      || User.checkRole(data.role)
      || User.checkHourlyRate(data.hourlyRate);
  }
}
