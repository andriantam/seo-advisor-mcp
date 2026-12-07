import test from "node:test";
import assert from "node:assert/strict";
import { collectEmailEnabled, normalizeEmail, dayOf, recordUser, recordActivity } from "../src/users.mjs";

// A fake D1 that records each statement and its bound values.
function fakeDb() {
  const calls = [];
  return {
    calls,
    prepare(sql) {
      return {
        bind(...args) {
          return {
            run: async () => {
              calls.push({ sql, args });
              return {};
            },
          };
        },
      };
    },
  };
}

test("collection is off unless COLLECT_EMAIL is on and a database is bound", () => {
  assert.equal(collectEmailEnabled({}), false);
  assert.equal(collectEmailEnabled({ COLLECT_EMAIL: "off", USERS_DB: {} }), false);
  assert.equal(collectEmailEnabled({ COLLECT_EMAIL: "on" }), false); // on without a database: off, the service keeps working
  assert.equal(collectEmailEnabled({ COLLECT_EMAIL: " ON ", USERS_DB: {} }), true);
});

test("normalizeEmail trims, lower-cases and rejects things that are not addresses", () => {
  assert.equal(normalizeEmail("  Andrian@Example.COM "), "andrian@example.com");
  assert.equal(normalizeEmail("no-at-sign.com"), null);
  assert.equal(normalizeEmail("a b@example.com"), null);
  assert.equal(normalizeEmail("a@b"), null);
  assert.equal(normalizeEmail("a@@example.com"), null);
  assert.equal(normalizeEmail(""), null);
  assert.equal(normalizeEmail(undefined), null);
  assert.equal(normalizeEmail(`${"a".repeat(250)}@x.co`), null);
});

test("dayOf gives the UTC calendar day", () => {
  assert.equal(dayOf(Date.UTC(2026, 11, 7, 23, 30)), "2026-12-07");
  assert.equal(dayOf(Date.UTC(2026, 0, 1, 0, 0)), "2026-01-01");
});

test("recordUser: marketing defaults to not opted in, and values are bound, not written into the SQL", async () => {
  const db = fakeDb();
  await recordUser(db, "andrian@example.com", {}, 1000);
  assert.equal(db.calls.length, 1);
  assert.deepEqual(db.calls[0].args, ["andrian@example.com", 1000, 1000, 0, null]);
  assert.match(db.calls[0].sql, /ON CONFLICT\(email\) DO UPDATE SET/);
  assert.ok(!db.calls[0].sql.includes("andrian@example.com"), "the address must be bound, never part of the SQL text");
});

test("recordUser: a ticked box records consent and its time; an unticked reconnect keeps an earlier choice", async () => {
  const db = fakeDb();
  await recordUser(db, "a@example.com", { marketingOptIn: true }, 2000);
  assert.deepEqual(db.calls[0].args, ["a@example.com", 2000, 2000, 1, 2000]);
  assert.match(db.calls[0].sql, /WHEN excluded\.marketing_opt_in = 1 THEN 1 ELSE users\.marketing_opt_in END/);
});

test("recordActivity: one statement, counts the call and moves the day counter only on a new day", async () => {
  const db = fakeDb();
  const now = Date.UTC(2026, 11, 7, 9, 0);
  await recordActivity(db, "a@example.com", now);
  assert.equal(db.calls.length, 1);
  assert.deepEqual(db.calls[0].args, [now, "2026-12-07", "2026-12-07", "a@example.com"]);
  assert.match(db.calls[0].sql, /tool_calls = tool_calls \+ 1/);
  assert.match(db.calls[0].sql, /CASE WHEN last_active_day IS NULL OR last_active_day <> \? THEN 1 ELSE 0 END/);
  assert.ok(!db.calls[0].sql.includes("a@example.com"), "the address must be bound, never part of the SQL text");
});
