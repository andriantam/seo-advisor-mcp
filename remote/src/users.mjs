// Optional user list for the hosted server: one row per email address. It counts real people (a reconnect is
// not a new person), records how each person uses the service, and keeps their marketing choice.
//
// Off unless the operator sets COLLECT_EMAIL=on AND binds a D1 database as USERS_DB (see docs/self-hosting.md).
// Stored per person: the address, first and last seen, number of connects, number of tool calls, number of
// distinct days with a tool call, and the marketing choice. Nothing else. This server never sends mail.

const MAX_EMAIL = 254;
// Deliberately loose: it rejects obvious typos and junk. It does not try to match every address the standard allows.
const SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** True only when the operator switched collection on AND bound the database. Misconfiguration turns it off. */
export function collectEmailEnabled(env = {}) {
  return String(env.COLLECT_EMAIL ?? "off").trim().toLowerCase() === "on" && Boolean(env.USERS_DB);
}

/** Trimmed, lower-cased address, or null when it does not look like one. */
export function normalizeEmail(raw) {
  const email = String(raw ?? "").trim().toLowerCase();
  return email.length <= MAX_EMAIL && SHAPE.test(email) ? email : null;
}

/** The UTC day (YYYY-MM-DD) a timestamp falls on. Activity is counted per day, not per call. */
export function dayOf(now) {
  return new Date(now).toISOString().slice(0, 10);
}

/**
 * Save a connect. A new address is added. A known one gets its last-seen time and connect count updated.
 * The marketing choice: a ticked box records consent and when it was given. An unticked box never clears an
 * earlier choice here. Withdrawing consent is a separate action, not a side effect of reconnecting.
 * Values are bound, never written into the SQL.
 */
export async function recordUser(db, email, { marketingOptIn = false } = {}, now = Date.now()) {
  const optIn = marketingOptIn ? 1 : 0;
  await db
    .prepare(
      "INSERT INTO users (email, first_seen, last_seen, connections, marketing_opt_in, marketing_opt_in_at) " +
        "VALUES (?, ?, ?, 1, ?, ?) " +
        "ON CONFLICT(email) DO UPDATE SET " +
        "last_seen = excluded.last_seen, " +
        "connections = users.connections + 1, " +
        "marketing_opt_in = CASE WHEN excluded.marketing_opt_in = 1 THEN 1 ELSE users.marketing_opt_in END, " +
        "marketing_opt_in_at = CASE WHEN excluded.marketing_opt_in = 1 THEN excluded.marketing_opt_in_at ELSE users.marketing_opt_in_at END",
    )
    .bind(email, now, now, optIn, optIn ? now : null)
    .run();
}

/**
 * Count one tool call for a person (errors included). The day counter moves only on the first call of each
 * UTC day, so active_days is the number of distinct days the person used the service. An unknown address
 * matches no row and does nothing.
 */
export async function recordActivity(db, email, now = Date.now()) {
  const day = dayOf(now);
  await db
    .prepare(
      "UPDATE users SET last_seen = ?, tool_calls = tool_calls + 1, " +
        "active_days = active_days + CASE WHEN last_active_day IS NULL OR last_active_day <> ? THEN 1 ELSE 0 END, " +
        "last_active_day = ? WHERE email = ?",
    )
    .bind(now, day, day, email)
    .run();
}
