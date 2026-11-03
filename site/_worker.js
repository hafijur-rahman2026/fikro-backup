/* Fikro server (Cloudflare Pages, advanced mode). 1.0.0-beta (build 15), 3 Nov 2026.
   - /api/sync           GET latest copy, PUT a new copy (optimistic: baseVersion must match)
   - /api/sync/snapshots GET list of daily snapshots (last 30 days)
   - /api/sync/snapshot?day=YYYY-MM-DD  GET one snapshot (for a manual restore)
   - /api/account        DELETE: removes the caller's cloud copy and all its snapshots (14.13, F03)
   - /share-target       Web Share Target -> /?share=1&...
   - everything else     static files (env.ASSETS), e.g. /privacy, /terms, /delete-account
   Auth: the whole site sits behind Cloudflare Access. On top of that every /api call checks the Access JWT
   (signature against the team's public keys, audience, issuer, expiry) and the email against ALLOWED_EMAILS.
   Data sets: by default one shared data set ("main") for all allowed emails, so every device and login sees the same Fikro.
   With PER_USER = "1" (14.13, F01, off unless set) every identity gets its own row: id = "u:" + the token's sub
   (or the lowercased email when there is no sub), taken from the verified token only, never from the request.
   OWNER_EMAIL (only with PER_USER = "1"): the first time that person calls and has no row yet, the "main" row and its
   snapshots are copied to their row, once (recorded in owner_copy). "main" itself is left as it is.
   14.14: GET/PUT/whoami also return `set` (see setLabel). The preview runs with PER_USER = "1" and no OWNER_EMAIL.
   Env: DB (D1), ACCESS_TEAM_DOMAIN (e.g. hafijur00.cloudflareaccess.com), ACCESS_AUD (app audience tag),
        ALLOWED_EMAILS (comma separated), PER_USER, OWNER_EMAIL. ACCESS_CERTS_URL is only for local tests. No secrets needed. */
const MAX_BYTES = 1900000; // D1 row limit is 2 MB; we store gzip, so the raw JSON can be far bigger
const KEEP_DAYS = 30;
const MAIN = "main";
const perUser = (env) => String(env.PER_USER || "").trim() === "1";
const docId = (env, auth) => (perUser(env) ? "u:" + (auth.sub || auth.email) : MAIN);

/* 14.14: a short, stable, non-secret label of the data set a caller is on ("main", or "u-" + 16 hex of SHA-256 of the row id).
   The app stores it to notice that its data set changed (e.g. the server went from shared to per-user). Never read from the client. */
const setLabel = async (id) => {
  if (id === MAIN) return "main";
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(id)));
  return "u-" + Array.from(h.slice(0, 8), (b) => b.toString(16).padStart(2, "0")).join("");
};

const json = (obj, status = 200, extra = {}) => new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", ...extra } });

/* ---------- Access JWT ---------- */
let jwksCache = { at: 0, url: "", keys: [] };
const b64uBytes = (s) => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; const bin = atob(s); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
const b64uJson = (s) => JSON.parse(new TextDecoder().decode(b64uBytes(s)));
async function getKeys(env, force) {
  const url = env.ACCESS_CERTS_URL || "https://" + env.ACCESS_TEAM_DOMAIN + "/cdn-cgi/access/certs";
  if (!force && jwksCache.url === url && Date.now() - jwksCache.at < 3600e3 && jwksCache.keys.length) return jwksCache.keys;
  const r = await fetch(url, { cf: { cacheTtl: 300 } });
  if (!r.ok) throw new Error("certs " + r.status);
  const j = await r.json();
  jwksCache = { at: Date.now(), url, keys: j.keys || [] };
  return jwksCache.keys;
}
function cookieJwt(req) { const c = req.headers.get("cookie") || ""; const m = c.match(/(?:^|;\s*)CF_Authorization=([^;]+)/); return m ? m[1] : ""; }
async function verifyAccess(req, env) {
  if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD || !env.ALLOWED_EMAILS) return { ok: false, why: "server not configured" };
  const token = req.headers.get("cf-access-jwt-assertion") || cookieJwt(req);
  if (!token) return { ok: false, why: "no access token" };
  const parts = token.split(".");
  if (parts.length !== 3) return { ok: false, why: "bad token" };
  let head, pay;
  try { head = b64uJson(parts[0]); pay = b64uJson(parts[1]); } catch (e) { return { ok: false, why: "bad token" }; }
  if (head.alg !== "RS256") return { ok: false, why: "bad alg" };
  let keys = await getKeys(env, false), jwk = keys.find((k) => k.kid === head.kid);
  if (!jwk) { keys = await getKeys(env, true); jwk = keys.find((k) => k.kid === head.kid); }
  if (!jwk) return { ok: false, why: "unknown key" };
  const key = await crypto.subtle.importKey("jwk", { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const good = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64uBytes(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
  if (!good) return { ok: false, why: "bad signature" };
  const now = Math.floor(Date.now() / 1000);
  const aud = Array.isArray(pay.aud) ? pay.aud : [pay.aud];
  if (aud.indexOf(env.ACCESS_AUD) < 0) return { ok: false, why: "wrong audience" };
  if (env.ACCESS_TEAM_DOMAIN && pay.iss !== "https://" + env.ACCESS_TEAM_DOMAIN) return { ok: false, why: "wrong issuer" };
  if (!pay.exp || pay.exp < now - 30) return { ok: false, why: "expired" };
  if (pay.nbf && pay.nbf > now + 30) return { ok: false, why: "not yet valid" };
  const email = String(pay.email || "").toLowerCase();
  const allowed = String(env.ALLOWED_EMAILS).toLowerCase().split(",").map((s) => s.trim()).filter(Boolean);
  if (!email || allowed.indexOf(email) < 0) return { ok: false, why: "email not allowed", status: 403 };
  const sub = typeof pay.sub === "string" ? pay.sub.trim().slice(0, 200) : "";
  return { ok: true, email, sub };
}

/* F01: one-time copy of the shared "main" data set to the owner's own row (PER_USER = "1" and OWNER_EMAIL only).
   One transaction: the copies only run while owner_copy has no entry for this id and the row doesn't exist yet,
   and the entry is written last, so it happens at most once (also if the owner later deletes their cloud data).
   If the owner_copy table is missing (migration not run) nothing is copied and sync goes on as normal. */
async function ownerCopy(env, auth, id) {
  if (!perUser(env) || !env.OWNER_EMAIL || auth.email !== String(env.OWNER_EMAIL).trim().toLowerCase() || id === MAIN) return;
  try {
    const have = await env.DB.prepare("SELECT 1 AS x FROM docs WHERE id = ?").bind(id).first();
    if (have) return;
    const notDone = "NOT EXISTS (SELECT 1 FROM owner_copy WHERE id = ?1)";
    await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO docs (id, version, updated_at, device, email, body) SELECT ?1, version, updated_at, device, email, body FROM docs WHERE id = ?2 AND " + notDone).bind(id, MAIN),
      env.DB.prepare("INSERT OR IGNORE INTO snapshots (id, day, version, created_at, body) SELECT ?1, day, version, created_at, body FROM snapshots WHERE id = ?2 AND " + notDone).bind(id, MAIN),
      env.DB.prepare("INSERT OR IGNORE INTO owner_copy (id, from_id, at) VALUES (?1, ?2, ?3)").bind(id, MAIN, Date.now())
    ]);
  } catch (e) { /* no owner_copy table yet: skip the copy */ }
}

/* ---------- storage helpers (gzip in D1) ---------- */
async function gz(str) { const s = new Blob([str]).stream().pipeThrough(new CompressionStream("gzip")); return new Uint8Array(await new Response(s).arrayBuffer()); }
async function gunzip(buf) { const s = new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip")); return await new Response(s).text(); }
const toBytes = (v) => (v instanceof Uint8Array ? v : v instanceof ArrayBuffer ? new Uint8Array(v) : Array.isArray(v) ? new Uint8Array(v) : new Uint8Array(0));
const dhakaDay = (ms) => new Date(ms + 6 * 3600e3).toISOString().slice(0, 10); // Asia/Dhaka, UTC+6, no DST

async function handleApi(req, env, url) {
  const auth = await verifyAccess(req, env).catch((e) => ({ ok: false, why: "auth error" }));
  if (!auth.ok) return json({ error: "unauthorized", why: auth.why }, auth.status || 401);
  if (!env.DB) return json({ error: "no database" }, 500);
  const path = url.pathname.replace(/\/+$/, "");
  const now = Date.now();
  const DOC = docId(env, auth); // "main", or the caller's own row with PER_USER = "1"
  const SET = await setLabel(DOC);
  await ownerCopy(env, auth, DOC);
  if (path === "/api/sync" && req.method === "GET") {
    const row = await env.DB.prepare("SELECT version, updated_at, device, body FROM docs WHERE id = ?").bind(DOC).first();
    if (!row) return json({ version: 0, updatedAt: 0, serverTime: now, doc: null, set: SET });
    const doc = JSON.parse(await gunzip(toBytes(row.body)));
    return json({ version: row.version, updatedAt: row.updated_at, device: row.device, serverTime: now, doc, set: SET });
  }
  if (path === "/api/sync" && req.method === "PUT") {
    const origin = req.headers.get("origin");
    if (origin && origin !== url.origin) return json({ error: "bad origin" }, 403);
    if (!/^application\/json/.test(req.headers.get("content-type") || "")) return json({ error: "json only" }, 415);
    let body; try { body = await req.json(); } catch (e) { return json({ error: "bad json" }, 400); }
    const base = Number(body && body.baseVersion);
    const doc = body && body.doc;
    if (!Number.isInteger(base) || base < 0 || !doc || typeof doc !== "object" || doc.app !== "fikro" || !doc.data || !Array.isArray(doc.data.tasks)) return json({ error: "bad doc" }, 400);
    const device = String(body.device || "").slice(0, 60);
    const raw = JSON.stringify(doc), packed = await gz(raw);
    if (packed.byteLength > MAX_BYTES) return json({ error: "too big", bytes: packed.byteLength }, 413);
    const cur = await env.DB.prepare("SELECT version, body FROM docs WHERE id = ?").bind(DOC).first();
    const curV = cur ? cur.version : 0;
    if (curV !== base) return json({ error: "conflict", version: curV, serverTime: now, set: SET }, 409);
    let res;
    if (!cur) res = await env.DB.prepare("INSERT OR IGNORE INTO docs (id, version, updated_at, device, email, body) VALUES (?, 1, ?, ?, ?, ?)").bind(DOC, now, device, auth.email, packed).run();
    else res = await env.DB.prepare("UPDATE docs SET version = version + 1, updated_at = ?, device = ?, email = ?, body = ? WHERE id = ? AND version = ?").bind(now, device, auth.email, packed, DOC, base).run();
    if (!res.meta || res.meta.changes !== 1) return json({ error: "conflict", serverTime: now }, 409);
    // Daily snapshot: the copy as it stood before the day's first change (so a bad edit today can be undone),
    // or today's first copy when there was none. Keep 30 days.
    const day = dhakaDay(now);
    await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO snapshots (id, day, version, created_at, body) VALUES (?, ?, ?, ?, ?)").bind(DOC, day, cur ? curV : 1, now, cur ? toBytes(cur.body) : packed),
      env.DB.prepare("DELETE FROM snapshots WHERE id = ? AND day < ?").bind(DOC, dhakaDay(now - KEEP_DAYS * 864e5))
    ]);
    return json({ ok: true, version: base + 1, updatedAt: now, serverTime: now, bytes: packed.byteLength, set: SET });
  }
  if (path === "/api/sync/snapshots" && req.method === "GET") {
    const r = await env.DB.prepare("SELECT day, version, created_at, length(body) AS bytes FROM snapshots WHERE id = ? ORDER BY day DESC").bind(DOC).all();
    return json({ snapshots: r.results || [], serverTime: now });
  }
  if (path === "/api/sync/snapshot" && req.method === "GET") {
    const day = url.searchParams.get("day") || "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return json({ error: "bad day" }, 400);
    const row = await env.DB.prepare("SELECT version, created_at, body FROM snapshots WHERE id = ? AND day = ?").bind(DOC, day).first();
    if (!row) return json({ error: "not found" }, 404);
    const doc = JSON.parse(await gunzip(toBytes(row.body)));
    return json({ day, version: row.version, createdAt: row.created_at, doc });
  }
  if (path === "/api/account" && req.method === "DELETE") {
    // F03: delete the caller's cloud copy and every snapshot of it (with PER_USER = "1" only the caller's own rows;
    // otherwise the shared "main" set). The data on the devices is not touched by this.
    const origin = req.headers.get("origin");
    if (origin && origin !== url.origin) return json({ error: "bad origin" }, 403);
    const res = await env.DB.batch([
      env.DB.prepare("DELETE FROM docs WHERE id = ?").bind(DOC),
      env.DB.prepare("DELETE FROM snapshots WHERE id = ?").bind(DOC)
    ]);
    const n = (r) => (r && r.meta && r.meta.changes) || 0;
    return json({ ok: true, deleted: { docs: n(res[0]), snapshots: n(res[1]) }, serverTime: now });
  }
  if (path === "/api/whoami" && req.method === "GET") return json({ email: auth.email, perUser: perUser(env), serverTime: now, set: SET });
  return json({ error: "not found" }, 404);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith("/api/")) {
      try { return await handleApi(req, env, url); } catch (e) { return json({ error: "server error" }, 500); }
    }
    if (url.pathname === "/share-target") {
      const q = new URLSearchParams(url.search); q.set("share", "1");
      return Response.redirect(url.origin + "/?" + q.toString(), 303);
    }
    return env.ASSETS.fetch(req);
  }
};
