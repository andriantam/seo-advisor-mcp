// Shared HTML helpers for the pages the hosted server shows: the connect page, the privacy policy and the
// home page. Kept apart from setup.mjs so they load without the OAuth library, which only runs in Workers.

export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const STYLE = `
:root{color-scheme:light dark;--bg:#fff;--fg:#1a1a1a;--mut:#666;--line:#d9d9d9;--acc:#1a56db;--card:#f7f7f8;--ok:#0a7a3d;--bad:#b42318}
@media (prefers-color-scheme:dark){:root{--bg:#161616;--fg:#eee;--mut:#a0a0a0;--line:#333;--acc:#6ea0ff;--card:#202020;--ok:#4cc38a;--bad:#ff8a80}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.5 system-ui,-apple-system,sans-serif}
main{max-width:640px;margin:0 auto;padding:24px 16px 64px}h1{font-size:1.5rem;margin:.2em 0}h2{font-size:1.05rem;margin:1.6em 0 .2em}
p,li{color:var(--fg)}.mut{color:var(--mut);font-size:.92rem}a{color:var(--acc)}
label{display:block;font-weight:600;margin-top:1.1em}textarea,input[type=password],input[type=text]{width:100%;margin-top:.3em;padding:10px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--fg);font:14px ui-monospace,monospace}
textarea{min-height:110px}.row{display:flex;gap:10px;flex-wrap:wrap;margin-top:1.6em}
button{font:inherit;padding:11px 18px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--fg);cursor:pointer}
button.p{background:var(--acc);color:#fff;border-color:var(--acc)}button:disabled{opacity:.6}
.box{border:1px solid var(--line);background:var(--card);border-radius:10px;padding:12px 14px;margin-top:1em}
.ok{color:var(--ok)}.bad{color:var(--bad)}#res div{margin:.3em 0}code{font-size:.9em}
.check{display:flex;gap:10px;align-items:flex-start;font-weight:400;margin-top:1em}.check input{margin-top:.35em;flex:none}`;

export function shell(title, body) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title><style>${STYLE}</style></head><body><main>${body}</main></body></html>`;
}

export function secHeaders(extra, nonce) {
  const h = new Headers(extra);
  h.set("content-type", "text/html; charset=utf-8");
  h.set("cache-control", "no-store");
  h.set("referrer-policy", "no-referrer");
  h.set("x-content-type-options", "nosniff");
  h.set("content-security-policy", `default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'; connect-src 'self'; img-src data:; frame-ancestors 'none'; base-uri 'none'`);
  return h;
}
