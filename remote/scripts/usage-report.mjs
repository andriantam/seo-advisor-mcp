#!/usr/bin/env node
// Prints anonymous usage counts from the Analytics Engine dataset that the Worker writes to.
// Read-only: it sends SELECT queries only. It shows no emails, because the usage counts never hold them.
//
// Needs an API token with the permission "Account | Account Analytics | Read" and your account ID
// (the 32-character ID shown in the Cloudflare dashboard). Keep the token in your shell, not in a file:
//
//   CLOUDFLARE_ACCOUNT_ID=... CLOUDFLARE_API_TOKEN=... node scripts/usage-report.mjs [days]
//
// [days] is optional, 1 to 365, and defaults to 30.

const DATASET = process.env.ANALYTICS_DATASET || "seo-advisor-mcp-analytics";
const account = process.env.CLOUDFLARE_ACCOUNT_ID;
const token = process.env.CLOUDFLARE_API_TOKEN;
const days = Math.min(365, Math.max(1, Math.floor(Number(process.argv[2] ?? 30)) || 30));

if (!account || !token) {
  console.error("Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN first (see the comment at the top of this file).");
  process.exit(1);
}

// Column meanings, as written by remote/src/analytics.mjs:
//   blob1 event (tool_call or connection_created), blob2 tool name, blob3 outcome (ok or error),
//   blob4 error kind, blob5 country code, double1 duration in ms, index1 hashed connection ID.
// Counts use SUM(_sample_interval) so they stay correct if Cloudflare samples the data.
// Double quotes, as SQL requires for a name with hyphens. Backticks were rejected by the API (HTTP 422).
const table = `"${DATASET}"`;
const since = `timestamp > NOW() - INTERVAL '${days}' DAY`;

const sections = [
  [
    `Tool calls by tool, last ${days} days`,
    `SELECT blob2 AS tool, SUM(_sample_interval) AS calls, SUM(double1 * _sample_interval) / SUM(_sample_interval) AS avg_ms FROM ${table} WHERE blob1 = 'tool_call' AND ${since} GROUP BY tool ORDER BY calls DESC`,
  ],
  [
    "Outcomes by tool (ok or error)",
    `SELECT blob2 AS tool, blob3 AS outcome, SUM(_sample_interval) AS calls FROM ${table} WHERE blob1 = 'tool_call' AND ${since} GROUP BY tool, outcome ORDER BY tool, outcome`,
  ],
  [
    "Tool calls by country (top 10)",
    `SELECT blob5 AS country, SUM(_sample_interval) AS calls FROM ${table} WHERE blob1 = 'tool_call' AND ${since} GROUP BY country ORDER BY calls DESC LIMIT 10`,
  ],
  [
    `Connections created, last ${days} days`,
    `SELECT SUM(_sample_interval) AS connections FROM ${table} WHERE blob1 = 'connection_created' AND ${since}`,
  ],
  [
    `Distinct connections that made tool calls, last ${days} days`,
    `SELECT COUNT(DISTINCT index1) AS connections FROM ${table} WHERE blob1 = 'tool_call' AND ${since}`,
  ],
];

async function query(sql) {
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account)}/analytics_engine/sql`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
    body: sql,
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`HTTP ${res.status}: ${text.slice(0, 300)}`);
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${JSON.stringify(json.errors ?? json).slice(0, 300)}`);
  return json.data ?? [];
}

console.log(`Usage counts, last ${days} days (dataset ${DATASET})\n`);
for (const [title, sql] of sections) {
  console.log(title);
  try {
    const rows = await query(sql);
    console.table(rows.length ? rows : [{ result: "no rows" }]);
  } catch (err) {
    console.error(`  failed: ${err.message}`);
    process.exitCode = 1;
  }
  console.log();
}
