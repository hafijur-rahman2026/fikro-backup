// Runs a connector-style script (async () => {...}) locally with cloudflare.request + accountId, using
// CLOUDFLARE_API_TOKEN_FIKRO from the environment. The token is never printed.
import fs from "node:fs";
const TOKEN = process.env.CLOUDFLARE_API_TOKEN_FIKRO;
if (!TOKEN) { console.error("token env var missing"); process.exit(2); }
const accountId = "921fe5ddad3657bdd0e3eed267b61ad9";
const API = "https://api.cloudflare.com/client/v4";
const cloudflare = { async request({ method, path, query, body, contentType }) {
  const u = new URL(API + path); if (query) for (const [k, v] of Object.entries(query)) if (v !== undefined) u.searchParams.set(k, String(v));
  const h = { authorization: "Bearer " + TOKEN }; let b;
  if (body instanceof FormData) b = body; else if (body !== undefined) { b = typeof body === "string" ? body : JSON.stringify(body); h["content-type"] = contentType || "application/json"; }
  const r = await fetch(u, { method, headers: h, body: b }); const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; }
  if (!r.ok || (j && j.success === false)) throw new Error(method + " " + path + " -> HTTP " + r.status + " " + JSON.stringify(j && j.errors ? j.errors : j).slice(0, 500));
  return j; } };
const src = fs.readFileSync(process.argv[2], "utf8").replace(/^(\s*\/\/.*\n)+/, "");
const fn = new Function("cloudflare", "accountId", "return (" + src + ")")(cloudflare, accountId);
try { const out = await fn(); console.log(JSON.stringify(out, null, 2)); } catch (e) { console.error("ERROR: " + String(e.message).split(TOKEN).join("[token]")); process.exit(1); }
