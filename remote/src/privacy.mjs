// The privacy policy for the hosted service, served at /privacy and linked from the connect page and the home page.
// It describes only what this deployment does. The user list and usage count sections appear only when they are
// actually switched on, so the page never describes data the service does not hold.
// The operator's name and contact come from wrangler.jsonc vars (OPERATOR_NAME, OPERATOR_CONTACT), not from the code.
// This is a starting point for review, not legal advice. See docs/self-hosting.md.

import { shell, esc } from "./page.mjs";
import { collectEmailEnabled } from "./users.mjs";
import { analyticsFor } from "./analytics.mjs";

/** The date shown at the top of the page. Change it whenever the text changes. */
export const POLICY_UPDATED = "2026-12-07";

const ul = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
const notSet = (name) => `<em>(${name} is not set: add it to the vars in wrangler.jsonc)</em>`;

/** The policy page for this deployment, built from its configuration. */
export function privacyPage(env = {}) {
  const name = env.OPERATOR_NAME ? esc(env.OPERATOR_NAME) : notSet("OPERATOR_NAME");
  const contact = env.OPERATOR_CONTACT ? esc(env.OPERATOR_CONTACT) : notSet("OPERATOR_CONTACT");
  const emails = collectEmailEnabled(env);
  const usage = analyticsFor(env).enabled;

  const stored = [
    "<strong>Connection keys.</strong> The service-account key, API keys and tokens you enter on the connect page. They are encrypted with a key that only your connection's token can unwrap. They expire 90 days after the connection was last used.",
    "<strong>Connection record.</strong> An internal connection ID and the time the connection was made. It is kept with your keys.",
  ];
  if (emails) {
    stored.push("<strong>Your email address</strong>, stored in lower case, with when you first and last connected and how many times you connected.");
    stored.push("<strong>Your marketing choice</strong>, and the time you made it.");
    stored.push("<strong>How you use the service</strong>: how many tool calls you made, on how many different days, and when you were last active.");
  }
  if (usage) {
    stored.push(
      "<strong>Anonymous usage counts</strong>: which tool was called, whether it succeeded, how long it took, a country code from the request, and a connection ID hashed with a secret so it cannot be read back. These counts are not linked to your email address.",
    );
  }

  const why = [
    "<strong>To run the service you asked for</strong>: keeping your keys, reading your data and answering your requests. The service needs this to work.",
    "<strong>To keep the service secure and reliable</strong>: rate limits, abuse protection and fixing faults. This is our legitimate interest.",
  ];
  if (emails || usage) {
    why.push(
      "<strong>To understand how the service is used</strong>: usage counts and, for a person on the user list, how often they use it. This is our legitimate interest in running the service well.",
    );
  }
  if (emails) why.push("<strong>Marketing email</strong>: only with your consent, given by ticking the box.");

  const keep = [
    "<strong>Connection keys</strong>: they expire 90 days after the connection was last used. Removing the connector in your AI client stops the service using them straight away, but the stored keys remain until they expire.",
  ];
  if (emails) keep.push("<strong>Your user list record</strong>: kept until you ask us to delete it.");
  if (usage) keep.push("<strong>Usage counts</strong>: aggregate, kept under the retention set for our Cloudflare account.");

  const rights = [
    "get a copy of the personal data we hold about you;",
    "correct it;",
  ];
  if (emails) rights.push("delete your user list record;", "stop marketing email to you (you can do this at any time);");

  const body = `
<h1>Privacy policy</h1>
<p class="mut">SEO Advisor, hosted service. Last updated ${POLICY_UPDATED}.</p>
<p>This policy covers the hosted service at this address. Anyone who runs their own copy of the open-source code sets their own policy.</p>

<h2>Who runs this service</h2>
<p>${name}. Privacy questions and requests: ${contact}.</p>

<h2>What the service does</h2>
<p>You connect SEO Advisor to an AI client such as Claude or Gemini. You give it access to your data in Google Search Console, Google Analytics, Bing Webmaster Tools, PageSpeed Insights and, optionally, Cloudflare. When you ask a question, the service reads that data and returns the results to your AI client.</p>

<h2>What we store</h2>
${ul(stored)}

<h2>What we do not store</h2>
${ul([
  "The inputs and results of tool calls: site addresses, search queries, traffic figures, page content and audit results. The service does not log them. Your AI client keeps its own record of the conversation, including tool results.",
  "Your IP address. It is used to apply rate limits while a request is handled, and this service does not keep it. Cloudflare, which hosts the service, may keep request logs under its own policy.",
  "Advertising or cross-site tracking cookies. The sign-in and consent steps set short-lived cookies, which they need in order to work.",
])}

<h2>Why we use it</h2>
${ul(why)}

<h2>Who helps us run it</h2>
${ul([
  "<strong>Cloudflare</strong>, which hosts the service and stores the data above (Workers, KV, D1 and Analytics Engine), and applies rate limits. Your data may be processed in countries other than your own.",
  "<strong>Google, Microsoft (Bing) and Cloudflare Radar</strong>, only if you add their keys or tokens. The service sends requests to their APIs to read data you asked for.",
  "<strong>Google PageSpeed Insights</strong>, when you run a PageSpeed check.",
  "<strong>Your AI client</strong>, for example Anthropic for Claude or Google for Gemini. It receives tool results in your conversation, and its own privacy policy applies to what it does with them.",
])}
<p>We do not sell your data, and we do not share it for advertising.</p>

${
  emails
    ? `<h2>Marketing email</h2>
<p>The box on the connect page is unticked by default. We send marketing email only to people who ticked it. To stop, write to ${contact} at any time and we will stop marketing email to you. Every marketing email will include a way to unsubscribe.</p>`
    : ""
}
<h2>How long we keep it</h2>
${ul(keep)}

<h2>Your choices and rights</h2>
<p>You can ask us, at ${contact}, to:</p>
${ul(rights)}
<p>You can remove the connector from your AI client at any time. You may also complain to your local data protection authority. We will answer requests without undue delay, and within one month.</p>

<h2>How we protect it</h2>
<p>Connection keys are encrypted at rest with AES-GCM, and each is wrapped by its connection's own token. Connection IDs in the usage counts are hashed with a secret. The Google and Cloudflare access the service asks you to set up is read-only, and the service does not log tool inputs or outputs. No system is perfectly secure. If you think something has gone wrong, write to ${contact}.</p>

<h2>Changes to this policy</h2>
<p>We change the date at the top when we update this policy. For a material change, we will say so on the connect page.</p>`;

  return shell("Privacy policy", body);
}
