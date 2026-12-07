-- Optional user list (COLLECT_EMAIL=on with a USERS_DB binding). See docs/self-hosting.md.
-- Times are milliseconds since the Unix epoch. These are the only columns kept about a person.
-- marketing_opt_in defaults to 0 on purpose: nobody is opted in unless they ticked the box themselves.
CREATE TABLE IF NOT EXISTS users (
  email               TEXT PRIMARY KEY,
  first_seen          INTEGER NOT NULL,
  last_seen           INTEGER NOT NULL,            -- last connect or tool call
  connections         INTEGER NOT NULL DEFAULT 1,  -- connects; re-logins = connections - 1
  tool_calls          INTEGER NOT NULL DEFAULT 0,  -- tool calls, errors included
  active_days         INTEGER NOT NULL DEFAULT 0,  -- distinct UTC days with at least one tool call
  last_active_day     TEXT,                        -- YYYY-MM-DD of the last day counted in active_days
  marketing_opt_in    INTEGER NOT NULL DEFAULT 0,  -- 1 only when the person ticked the box
  marketing_opt_in_at INTEGER                      -- when they ticked it (ms)
);
