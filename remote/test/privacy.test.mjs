import test from "node:test";
import assert from "node:assert/strict";
import { privacyPage } from "../src/privacy.mjs";

const on = {
  COLLECT_EMAIL: "on",
  USERS_DB: {},
  ANALYTICS: "on",
  ANALYTICS_SECRET: "0123456789abcdef-test",
  ANALYTICS_ENGINE: { writeDataPoint() {} },
  OPERATOR_NAME: "Example Operator",
  OPERATOR_CONTACT: "privacy@example.org",
};

test("with the switches off, the page does not describe the user list or usage counts", () => {
  const html = privacyPage({});
  assert.ok(!html.includes("Your email address"));
  assert.ok(!html.includes("Marketing email"));
  assert.ok(!html.includes("Anonymous usage counts"));
  assert.ok(!html.includes("tool calls you made"));
  assert.match(html, /OPERATOR_NAME is not set/);
  assert.match(html, /OPERATOR_CONTACT is not set/);
});

test("with the user list and usage counts on, the page describes them and the marketing choice", () => {
  const html = privacyPage(on);
  assert.ok(html.includes("Your email address"));
  assert.ok(html.includes("Your marketing choice"));
  assert.ok(html.includes("how many tool calls you made"));
  assert.ok(html.includes("Anonymous usage counts"));
  assert.ok(html.includes("Marketing email"));
  assert.ok(html.includes("unticked by default"));
  assert.ok(html.includes("Example Operator"));
  assert.ok(html.includes("privacy@example.org"));
});

test("the user list counts as off when its database is not bound, so the page must not claim it", () => {
  const html = privacyPage({ COLLECT_EMAIL: "on" });
  assert.ok(!html.includes("Your email address"));
});

test("operator name and contact are escaped, so the page cannot be used to inject markup", () => {
  const html = privacyPage({ OPERATOR_NAME: "<img src=x onerror=alert(1)>", OPERATOR_CONTACT: "a\"b@example.org" });
  assert.ok(!html.includes("<img src=x"));
  assert.ok(html.includes("&#60;img"));
  assert.ok(html.includes("a&#34;b@example.org"));
});

test("the statements that always hold are on the page", () => {
  const html = privacyPage({});
  assert.ok(html.includes("expire 90 days after the connection was last used"));
  assert.ok(html.includes("We do not sell your data"));
  assert.ok(html.includes("Cloudflare"));
  assert.ok(html.includes("Last updated 2026-12-07"));
});
