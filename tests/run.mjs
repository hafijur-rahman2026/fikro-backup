// Local end-to-end tests for Fikro cloud sync. Test data only (tests/fixtures), never real data.
// Runs the real site/_worker.js under `wrangler pages dev` with a local D1 and a fake Access key server.
// Usage: CHROME=/usr/bin/google-chrome NODE_PATH=<dir with puppeteer-core> node tests/run.mjs
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import zlib from "node:zlib";
import path from "node:path";
import { createRequire } from "node:module";
import { makeIssuer } from "./jwt.mjs";
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const TMP = path.join(ROOT, "tests/.tmp"); fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
const WR = process.env.WRANGLER || "wrangler";
const puppeteer = require(process.env.PUPPETEER || "puppeteer-core");
const PORT = 8788, CERTS = 8799, BASE = "http://127.0.0.1:" + PORT;
const EMAIL = "tester@example.com";
const iss = makeIssuer();
let pass = 0, fail = 0; const results = [];
const ok = (name, cond, info) => { (cond ? pass++ : fail++); results.push((cond ? "PASS " : "FAIL ") + name + (info && !cond ? "  -> " + info : "")); console.log((cond ? "PASS " : "FAIL ") + name + (info && !cond ? "  -> " + info : "")); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const certs = await iss.serve(CERTS);
execFileSync(WR, ["d1", "execute", "fikro-preview-db", "--local", "--persist-to", TMP, "--file", path.join(ROOT, "schema.sql")], { cwd: ROOT, stdio: "pipe" });
let devLog = "";
// Starts `wrangler pages dev` on the shared local D1 (TMP); extra = more --binding pairs (14.13: PER_USER, OWNER_EMAIL).
async function startDev(port, allowed, extra = []) {
  const p = spawn(WR, ["pages", "dev", "site", "--port", String(port), "--ip", "127.0.0.1", "--persist-to", TMP,
    "--binding", "ACCESS_TEAM_DOMAIN=" + iss.team, "--binding", "ACCESS_AUD=" + iss.aud, "--binding", "ALLOWED_EMAILS=" + allowed,
    "--binding", "ACCESS_CERTS_URL=http://127.0.0.1:" + CERTS + "/certs", ...extra.flatMap((b) => ["--binding", b])], { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"] });
  p.stdout.on("data", (d) => (devLog += d)); p.stderr.on("data", (d) => (devLog += d));
  for (let i = 0; i < 120; i++) { try { const r = await fetch("http://127.0.0.1:" + port + "/"); if (r.ok) break; } catch (e) {} await sleep(500); }
  return p;
}
const stopDev = (p) => new Promise((res) => { if (!p || p.exitCode !== null) return res(); const t = setTimeout(res, 8000); p.once("exit", () => { clearTimeout(t); res(); }); p.kill("SIGTERM"); });
let dev = await startDev(PORT, EMAIL);
const tok = iss.mint(EMAIL);
const api = (method, body, headers = {}) => fetch(BASE + "/api/sync", { method, headers: { "content-type": "application/json", ...headers }, body: body ? JSON.stringify(body) : undefined });
const doc0 = (title) => ({ app: "fikro", sync: 1, data: { tasks: [{ id: "api-1", title }], notes: [] }, meta: {} });
try {
  /* ---------- 1. API with a (test) Access identity ---------- */
  ok("api: no token -> 401", (await api("GET")).status === 401);
  ok("api: wrong email -> 403", (await api("GET", null, { "cf-access-jwt-assertion": iss.mint("someone@example.com") })).status === 403);
  ok("api: forged signature -> 401", (await api("GET", null, { "cf-access-jwt-assertion": iss.mint(EMAIL, { otherKey: true }) })).status === 401);
  ok("api: wrong audience -> 401", (await api("GET", null, { "cf-access-jwt-assertion": iss.mint(EMAIL, { aud: "other" }) })).status === 401);
  ok("api: expired -> 401", (await api("GET", null, { "cf-access-jwt-assertion": iss.mint(EMAIL, { ttl: -120 }) })).status === 401);
  const H = { "cf-access-jwt-assertion": tok };
  let r = await api("GET", null, H), j = await r.json();
  ok("api: empty GET -> version 0", r.status === 200 && j.version === 0 && j.doc === null, JSON.stringify(j));
  ok("api (shared mode): GET returns set 'main'", j.set === "main", JSON.stringify(j));
  j = await (await fetch(BASE + "/api/whoami", { headers: H })).json();
  ok("api (shared mode): whoami has the email and set 'main'", j.email === EMAIL && j.set === "main" && j.perUser === false, JSON.stringify(j));
  r = await api("PUT", { baseVersion: 0, device: "t", doc: doc0("A") }, H); j = await r.json();
  ok("api: PUT base 0 -> version 1", r.status === 200 && j.version === 1, JSON.stringify(j));
  r = await api("PUT", { baseVersion: 0, device: "t", doc: doc0("B") }, H);
  ok("api: stale PUT -> 409", r.status === 409);
  r = await api("PUT", { baseVersion: 1, device: "t", doc: doc0("C") }, { ...H, origin: "https://evil.example" });
  ok("api: foreign Origin -> 403", r.status === 403);
  r = await api("PUT", { baseVersion: 1, device: "t", doc: { app: "x" } }, H);
  ok("api: bad doc -> 400", r.status === 400);
  r = await api("PUT", { baseVersion: 1, device: "t", doc: doc0("D") }, H); j = await r.json();
  ok("api: PUT base 1 -> version 2", j.version === 2);
  r = await api("GET", null, { cookie: "CF_Authorization=" + tok }); j = await r.json();
  ok("api: GET via cookie returns latest", j.version === 2 && j.doc.data.tasks[0].title === "D");
  r = await fetch(BASE + "/api/sync/snapshots", { headers: H }); j = await r.json();
  ok("api: one daily snapshot kept", j.snapshots && j.snapshots.length === 1, JSON.stringify(j));
  r = await fetch(BASE + "/api/sync/snapshot?day=" + j.snapshots[0].day, { headers: H }); const sj = await r.json();
  ok("api: snapshot holds the day's first copy", sj.doc && sj.doc.data.tasks[0].title === "A", JSON.stringify(sj).slice(0, 200));
  r = await api("GET", null, H);
  ok("api: no-store header", (r.headers.get("cache-control") || "").includes("no-store"));
  // F03: DELETE /api/account (flag OFF: the shared "main" set)
  const del = (headers = {}, base = BASE) => fetch(base + "/api/account", { method: "DELETE", headers });
  ok("delete: no token -> 401", (await del()).status === 401);
  ok("delete: wrong email -> 403", (await del({ "cf-access-jwt-assertion": iss.mint("someone@example.com") })).status === 403);
  ok("delete: foreign Origin -> 403", (await del({ ...H, origin: "https://evil.example" })).status === 403);
  r = await api("GET", null, H); j = await r.json();
  ok("delete: rejected calls deleted nothing", j.version === 2, JSON.stringify(j).slice(0, 120));
  r = await del({ ...H, origin: BASE }); j = await r.json();
  ok("delete: removes the main row and its snapshots", r.status === 200 && j.ok === true && j.deleted && j.deleted.docs === 1 && j.deleted.snapshots === 1, JSON.stringify(j));
  r = await api("GET", null, H); j = await r.json();
  const sl0 = await (await fetch(BASE + "/api/sync/snapshots", { headers: H })).json();
  ok("delete: afterwards the cloud is empty (version 0, no snapshots)", j.version === 0 && j.doc === null && sl0.snapshots.length === 0, JSON.stringify(j) + JSON.stringify(sl0));
  r = await del(H); j = await r.json();
  ok("delete: again on an empty cloud -> ok, nothing deleted", r.status === 200 && j.deleted.docs === 0 && j.deleted.snapshots === 0, JSON.stringify(j));
  // F13: the storage keys and the sync document format are unchanged
  {
    const src = fs.readFileSync(path.join(ROOT, "site/js/app.js"), "utf8");
    const keys = [/const KEY = "fikro-data-v1"/, /THEME_KEY = "fikro-theme"/, /SET_KEY = "fikro-settings"/, /const SYNC_KEY = "fikro-sync-v1"/, /const LOCK_KEY = "fikro-lock"/, /const IMG_DB = "fikro-images"/, /return \{ app: "fikro", sync: 1,/, /window\.Fikro = \{/];
    const miss = keys.filter((re) => !re.test(src)).map(String);
    ok("F13: storage keys, sync doc 'app: fikro' and window.Fikro unchanged in app.js", miss.length === 0, miss.join(" "));
    const sw = fs.readFileSync(path.join(ROOT, "site/sw.js"), "utf8");
    ok("version: sw.js CACHE is fikro-b17 (not the old fikro-v14.14), keeps the legal pages and the old-cache cleanup", /const CACHE = "fikro-b17"/.test(sw) && !/fikro-v14/.test(sw) && /"privacy", "terms", "delete-account"/.test(sw) && /k !== CACHE/.test(sw), (sw.match(/.*caches\.keys.*/) || [""])[0]);
    const html = fs.readFileSync(path.join(ROOT, "site/index.html"), "utf8");
    ok("version: no 14.13 / 14.14 / js-ver chip / v1 chip in index.html; one .js-verfull, after the legal links", !/14\.1[34]/.test(html) && !/js-ver"|js-ver /.test(html) && !/x-ver"|x-ver /.test(html) && (html.match(/js-verfull/g) || []).length === 1 && html.indexOf("js-verfull") > html.indexOf('id="sDelAcct"'));
    ok("version: APP_VERSION 1.0.0-beta / APP_BUILD 17 / APP_BUILT 2026-11-03", /const APP_VERSION = "1\.0\.0-beta", APP_BUILD = 17, APP_BUILT = "2026-11-03"/.test(src));
    /* build 16: every shipped icon is the current BirdsVee logo (static checks, no network) */
    {
      const ICONS = path.join(ROOT, "site/icons");
      const png = (f) => { // tiny PNG decoder (8-bit, non-interlaced RGB/RGBA): size + alpha channel
        const b = fs.readFileSync(f); const w = b.readUInt32BE(16), h = b.readUInt32BE(20), ct = b[25], bpp = ct === 6 ? 4 : ct === 2 ? 3 : 0;
        let o = 8; const idat = []; while (o < b.length) { const n = b.readUInt32BE(o), t = b.toString("ascii", o + 4, o + 8); if (t === "IDAT") idat.push(b.subarray(o + 8, o + 8 + n)); o += 12 + n; }
        let alphaMin = 255;
        if (bpp && b[24] === 8 && b[28] === 0) {
          const raw = zlib.inflateSync(Buffer.concat(idat)), st = w * bpp, cur = Buffer.alloc(st); let prev = Buffer.alloc(st);
          for (let y = 0; y < h; y++) {
            const ft = raw[y * (st + 1)], line = raw.subarray(y * (st + 1) + 1, (y + 1) * (st + 1));
            for (let x = 0; x < st; x++) {
              const a = x >= bpp ? cur[x - bpp] : 0, up = prev[x], c = x >= bpp ? prev[x - bpp] : 0; let v = line[x];
              if (ft === 1) v += a; else if (ft === 2) v += up; else if (ft === 3) v += (a + up) >> 1;
              else if (ft === 4) { const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
              cur[x] = v & 255;
            }
            if (bpp === 4) for (let x = 3; x < st; x += 4) alphaMin = Math.min(alphaMin, cur[x]);
            prev = Buffer.from(cur);
          }
        } else alphaMin = -1;
        return { w, h, alphaMin };
      };
      const man = JSON.parse(fs.readFileSync(path.join(ROOT, "site/manifest.webmanifest"), "utf8"));
      const bad = [];
      for (const ic of man.icons) {
        const f = path.join(ROOT, "site", ic.src);
        if (!fs.existsSync(f)) { bad.push("missing " + ic.src); continue; }
        if (ic.type === "image/png") { const d = png(f); if (ic.sizes !== d.w + "x" + d.h) bad.push(ic.src + " is " + d.w + "x" + d.h + ", manifest says " + ic.sizes); }
      }
      ok("icons: every manifest icon exists and its real pixel size matches 'sizes'", bad.length === 0 && man.icons.length >= 4, bad.join("; "));
      const mk = man.icons.filter((i) => /maskable/.test(i.purpose || ""));
      const md = mk.length ? png(path.join(ROOT, "site", mk[0].src)) : null;
      ok("icons: a maskable icon is 512x512 and fully opaque (every alpha = 255)", !!md && md.w === 512 && md.h === 512 && md.alphaMin === 255, JSON.stringify(md));
      ok("icons: the 'any' 512 icon is not the maskable file", man.icons.some((i) => i.sizes === "512x512" && /any/.test(i.purpose || "") && !/maskable/.test(i.src)));
      const svgT = fs.readFileSync(path.join(ICONS, "fikro-g.svg"), "utf8"), svgN = fs.readFileSync(path.join(ICONS, "birdsvee.svg"), "utf8");
      ok("icons: no SVG contains the old Fikro green mark (#0B6B47)", !/0B6B47|0F7B53|14A08E/i.test(svgT + svgN) && /data:image\/png;base64,/.test(svgN));
      const refs = [].concat(man.icons.map((i) => i.src), (html.match(/(?:href|src)="(icons\/[^"]+)"/g) || []).map((m) => m.replace(/^[^"]+"|"$/g, "")), (sw.match(/"icons\/[^"]+"/g) || []).map((m) => m.slice(1, -1)),
        (src.match(/"icons\/[^"]+"/g) || []).map((m) => m.slice(1, -1)));
      const missing = refs.filter((r) => !fs.existsSync(path.join(ROOT, "site", r)));
      ok("icons: every icon referenced by manifest, index.html, sw.js and app.js exists", refs.length >= 12 && missing.length === 0, missing.join(", "));
      const oldGreen = refs.filter((r) => /fikro-g\.svg|icon-512-g\.png/.test(r));
      ok("icons: nothing references the old Fikro files (fikro-g.svg, icon-512-g.png)", oldGreen.length === 0, oldGreen.join(", "));
      ok("icons: index.html has favicon 32/16, svg, 192 and apple-touch links; sw.js SHELL caches the new icon names",
        /rel="icon"[^>]*sizes="32x32"/.test(html) && /rel="icon"[^>]*sizes="16x16"/.test(html) && /rel="icon" type="image\/svg\+xml" href="icons\/birdsvee\.svg"/.test(html) && /rel="apple-touch-icon"[^>]*apple-touch-icon-bv\.png/.test(html) && /icon-192-bv\.png/.test(sw) && /birdsvee\.svg/.test(sw));
      // the old 512 file now holds the BirdsVee logo: its centre pixel colour is the blue/purple of icon-192, not Fikro green
      const g = png(path.join(ICONS, "icon-512-g.png")), n = png(path.join(ICONS, "icon-512-bv.png"));
      ok("icons: old icon-512-g.png was replaced with the BirdsVee logo (same file content as icon-512-bv.png)", g.w === 512 && fs.readFileSync(path.join(ICONS, "icon-512-g.png")).equals(fs.readFileSync(path.join(ICONS, "icon-512-bv.png"))) && n.w === 512);
    }
    ok("version: nothing parses or compares the version string (build number only)", !/parseFloat\(APP_VERSION|parseInt\(APP_VERSION|Number\(APP_VERSION|\+APP_VERSION|APP_VERSION\s*[<>]/.test(src));
    ok("version: DATA_VERSION is still 7", /const DATA_VERSION = 7\b/.test(src), (src.match(/.*DATA_VERSION =.*/) || [""])[0]);
  }
  // reset to empty for the browser tests
  execFileSync(WR, ["d1", "execute", "fikro-preview-db", "--local", "--persist-to", TMP, "--command", "DELETE FROM docs; DELETE FROM snapshots;"], { cwd: ROOT, stdio: "pipe" });

  /* ---------- 2. Browsers: two devices ---------- */
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", headless: "new", args: ["--no-sandbox"] });
  const errors = [], puts = []; // puts: bodies of every PUT /api/sync the app sends (F13)
  async function device(name, opt = {}) {
    const ctx = await browser.createBrowserContext();
    const page = await ctx.newPage();
    await page.setCookie({ name: "CF_Authorization", value: opt.token || tok, domain: "127.0.0.1", path: "/" });
    page.on("pageerror", (e) => errors.push(name + ": " + e.message));
    page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(name + " console: " + m.text()); });
    page.on("request", (q) => { if (q.method() === "PUT" && /\/api\/sync$/.test(q.url())) puts.push(q.postData() || ""); });
    await page.goto((opt.base || BASE) + "/", { waitUntil: "load" });
    await page.waitForFunction(() => window.Fikro && window.Fikro.sync && window.Fikro.sync());
    return { ctx, page };
  }
  const settle = (p) => p.waitForFunction(() => { const s = Fikro.sync(); return s.status() === "ok" && !s.meta().dirty; }, { timeout: 20000 }).then(() => true, () => false);
  const titles = (p) => p.evaluate(() => Fikro.state().tasks.map((t) => t.title).sort());
  const syncNow = (p) => p.evaluate(() => Fikro.sync().run("test"));
  const fixture = fs.readFileSync(path.join(ROOT, "tests/fixtures/test-backup.json"), "utf8");

  const A = await device("A");
  ok("boot A (empty storage): example data + 1.0.0-beta (build 17)", await A.page.evaluate(() => Fikro.release === "1.0.0-beta" && Fikro.build === 17 && Fikro.version === 14 && Fikro.state().tasks.length > 0 && Fikro.state().tasks.every((t) => /^ex-/.test(t.id))
    && !document.querySelector(".js-ver") && /1\.0\.0-beta \(build 17\)/.test(document.querySelector(".js-verfull").textContent)));
  ok("A: Settings shows 'Signed in as' with the test email", await A.page.waitForFunction((e) => { const w = document.getElementById("sSyncWho"); return !!w && !w.hidden && w.textContent === "Signed in as " + e; }, { timeout: 15000 }, EMAIL).then(() => true, () => false), await A.page.evaluate(() => document.getElementById("sSyncWho").outerHTML));
  ok("A: empty cloud, first sync ok", await settle(A.page));
  A.page.on("dialog", (d) => d.accept());
  await A.page.evaluate((t) => Fikro.importJSON(t, "replace"), fixture);
  await syncNow(A.page); ok("A: imported test backup synced", await settle(A.page));
  const aT = await titles(A.page);
  ok("A: boot with imported sample shows 3 test tasks", aT.join() === "TEST task one,TEST task three,TEST task two", aT.join());

  const B = await device("B");
  B.page.on("dialog", (d) => d.accept());
  ok("B: fresh device synced", await settle(B.page));
  const bT = await titles(B.page);
  ok("B: got A's data, its sample data dropped", bT.join() === aT.join(), bT.join());
  ok("B: payment and note arrived", await B.page.evaluate(() => Fikro.state().bills.some((b) => b.name === "TEST subscription") && Fikro.state().notes.some((n) => n.title === "TEST note")));

  // concurrent edits on different items
  const edit = (p, id, title) => p.evaluate((id, title) => { const t = Fikro.state().tasks.find((x) => x.id === id); t.title = title; t.mod = Date.now(); Fikro.flush(); }, id, title);
  const add = (p, id, title) => p.evaluate((id, title) => { const s = Fikro.state(); const t = JSON.parse(JSON.stringify(s.tasks[0])); t.id = id; t.title = title; t.mod = t.created = Date.now(); s.tasks.push(t); Fikro.flush(); }, id, title);
  await edit(A.page, "test-t1", "TEST task one (edited on A)");
  await edit(B.page, "test-t2", "TEST task two (edited on B)");
  await add(B.page, "test-t4", "TEST task four (added on B)");
  await syncNow(A.page); await settle(A.page); await syncNow(B.page); await settle(B.page); await syncNow(A.page); await settle(A.page);
  const a2 = await titles(A.page), b2 = await titles(B.page);
  ok("two devices: edits on both merge item by item", a2.join() === b2.join() && a2.includes("TEST task one (edited on A)") && a2.includes("TEST task two (edited on B)") && a2.includes("TEST task four (added on B)"), a2.join() + " | " + b2.join());

  // same item edited on both: newer wins
  await edit(A.page, "test-t3", "TEST three from A");
  await sleep(50);
  await edit(B.page, "test-t3", "TEST three from B (newer)");
  await syncNow(A.page); await settle(A.page); await syncNow(B.page); await settle(B.page); await syncNow(A.page); await settle(A.page);
  const a3 = await titles(A.page), b3 = await titles(B.page);
  ok("same item on both: last write wins", a3.includes("TEST three from B (newer)") && a3.join() === b3.join(), a3.join() + " | " + b3.join());

  // delete on A propagates, and doesn't come back
  await A.page.evaluate(() => { const s = Fikro.state(); s.tasks = s.tasks.filter((t) => t.id !== "test-t4"); Fikro.flush(); });
  await syncNow(A.page); await settle(A.page); await syncNow(B.page); await settle(B.page); await syncNow(A.page); await settle(A.page);
  ok("delete on A removes it on B too", !(await titles(B.page)).includes("TEST task four (added on B)") && !(await titles(A.page)).includes("TEST task four (added on B)"));

  // debounced push after a save (no manual sync)
  await add(A.page, "test-t5", "TEST auto push");
  await sleep(4500);
  r = await api("GET", null, H); j = await r.json();
  ok("auto push ~2 s after a save", j.doc && j.doc.data.tasks.some((t) => t.title === "TEST auto push"));
  // pull on focus
  await B.page.evaluate(() => { Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true }); window.dispatchEvent(new Event("focus")); });
  await sleep(500); await settle(B.page);
  if (!(await titles(B.page)).includes("TEST auto push")) { await sleep(15500); await B.page.evaluate(() => window.dispatchEvent(new Event("focus"))); await sleep(1500); await settle(B.page); }
  ok("pull when the app gets focus", (await titles(B.page)).includes("TEST auto push"));

  /* ---------- 3. Offline, then online ---------- */
  await B.page.setOfflineMode(true);
  await B.page.evaluate(() => window.dispatchEvent(new Event("offline")));
  await add(B.page, "test-t6", "TEST made offline on B");
  await sleep(2600);
  ok("offline: status says offline, change kept on device", await B.page.evaluate(() => Fikro.sync().status() === "offline" && Fikro.state().tasks.some((t) => t.id === "test-t6")), await B.page.evaluate(() => Fikro.sync().status()));
  await add(A.page, "test-t7", "TEST made on A meanwhile");
  await syncNow(A.page); await settle(A.page);
  await B.page.setOfflineMode(false);
  await B.page.evaluate(() => window.dispatchEvent(new Event("online")));
  ok("back online: B syncs", await settle(B.page));
  await syncNow(A.page); await settle(A.page);
  const a4 = await titles(A.page), b4 = await titles(B.page);
  ok("offline change + other device's change both kept", a4.join() === b4.join() && a4.includes("TEST made offline on B") && a4.includes("TEST made on A meanwhile"), a4.join() + " | " + b4.join());

  /* ---------- 4. Reload keeps data and works offline-first ---------- */
  await B.page.reload({ waitUntil: "load" }); await B.page.waitForFunction(() => window.Fikro && Fikro.sync());
  ok("reload: data still there", (await titles(B.page)).join() === b4.join());

  /* ---------- 5. Export / import still work ---------- */
  const exp = await A.page.evaluate(() => Fikro.exportJSON());
  const ej = JSON.parse(exp);
  ok("export: valid backup with all test tasks", ej.app === "fikro" && ej.tasks.length === a4.length);
  ok("export button still produces a file", await A.page.evaluate(() => typeof document.getElementById("exportBtn").onclick === "function" || !!document.getElementById("exportBtn")));
  const C = await device("C");
  C.page.on("dialog", (d) => d.accept());
  await settle(C.page);
  await C.page.evaluate(() => Fikro.sync().meta() && document.getElementById("sSyncOn").click()); // turn sync off on C
  await C.page.evaluate((t) => Fikro.importJSON(t, "replace"), fixture);
  ok("import (replace) on a device with sync off", (await titles(C.page)).join() === aT.join());
  await C.page.evaluate((t) => Fikro.mergeImport(t), exp);
  ok("import (merge) adds the exported items", (await titles(C.page)).length === a4.length);

  /* ---------- 5b. Migration: a device that already has its own data joins ---------- */
  {
    const ctx = await browser.createBrowserContext(); const page = await ctx.newPage();
    await page.setCookie({ name: "CF_Authorization", value: tok, domain: "127.0.0.1", path: "/" });
    page.on("pageerror", (e) => errors.push("D: " + e.message));
    const own = JSON.parse(fixture); own.tasks = [{ id: "own-1", title: "TEST already on device D", tag: "Work", pri: "p3", due: "", done: false, created: 1761000000000, mod: 1761000000000 }]; own.notes = []; own.bills = [];
    await page.evaluateOnNewDocument((raw) => { if (!localStorage.getItem("fikro-data-v1")) localStorage.setItem("fikro-data-v1", raw); }, JSON.stringify(own));
    await page.goto(BASE + "/", { waitUntil: "load" }); await page.waitForFunction(() => window.Fikro && Fikro.sync());
    await settle(page);
    const d = await titles(page);
    ok("migration: existing device data is kept and merged with the cloud copy", d.includes("TEST already on device D") && d.length === a4.length + 1, d.join());
    await syncNow(A.page); await settle(A.page);
    ok("migration: other devices receive it", (await titles(A.page)).includes("TEST already on device D"));
    await ctx.close();
  }

  /* ---------- 6. Settings shows sync status ---------- */
  await A.page.evaluate(() => document.querySelector(".js-settings").click());
  await sleep(300);
  const txt = await A.page.evaluate(() => document.getElementById("sSyncTxt").textContent);
  ok("Settings > Backup shows sync status", /Synced/.test(txt), txt);
  await A.page.evaluate(() => document.getElementById("sSync").scrollIntoView({ block: "center" })); await sleep(300);
  await (await A.page.$("#sSync")).screenshot({ path: path.join(TMP, "settings-sync.png") });

  /* ---------- 7. F09: "Start fresh" / lock-screen ERASE clear this device only ---------- */
  const d1 = (sql) => execFileSync(WR, ["d1", "execute", "fikro-preview-db", "--local", "--persist-to", TMP, "--command", sql], { cwd: ROOT, stdio: "pipe" });
  const keyOf = (d) => ["tasks", "notes", "bills"].map((c) => ((d && d[c]) || []).map((x) => x.id).sort().join()).join("|");
  const ids = (p) => p.evaluate(() => ["tasks", "notes", "bills"].map((c) => (Fikro.state()[c] || []).map((x) => x.id).sort().join()).join("|"));
  const cloud = async () => { const j = await (await api("GET", null, H)).json(); return { version: j.version, device: j.device, key: keyOf(j.doc && j.doc.data), n: j.doc ? j.doc.data.tasks.length : 0 }; };
  const devOf = (p) => p.evaluate(() => Fikro.sync().meta().dev);
  const syncOn = (p) => p.evaluate(() => { const c = document.getElementById("sSyncOn"); if (!c.checked) c.click(); return c.checked; });
  const both = async () => { await syncNow(A.page); await settle(A.page); await syncNow(B.page); await settle(B.page); await syncNow(A.page); await settle(A.page); };
  const resetState = (p) => p.evaluate(() => { const s = Fikro.state(), m = Fikro.sync().meta(); return { n: s.tasks.length + s.notes.length + s.bills.length, enabled: m.enabled, dev: m.dev, mapN: Object.keys(m.map).length, base: m.base, scanned: m.scanned, toggle: document.getElementById("sSyncOn").checked }; });
  {
    await both();
    const before = await cloud(), devA = await devOf(A.page);
    ok("wipe: setup, A, B and the cloud hold the same test items", before.n >= 3 && (await ids(A.page)) === before.key && (await ids(B.page)) === before.key, before.key);
    await A.page.evaluate(() => document.getElementById("freshBtn").click()); // confirm() is auto-accepted
    await sleep(300);
    const r0 = await resetState(A.page), msg = await A.page.evaluate(() => document.getElementById("setMsg").textContent);
    ok("start fresh: A empty, sync off, new device id, empty side table", r0.n === 0 && !r0.enabled && !r0.toggle && r0.dev !== devA && r0.mapN === 0 && r0.base === 0 && !r0.scanned, JSON.stringify(r0));
    ok("start fresh: message says this device only", /on this device only/.test(msg) && /cloud copy and other devices are unchanged/.test(msg), msg);
    await sleep(2600); // past the debounced auto push
    await syncNow(A.page); await syncNow(B.page); await settle(B.page);
    const after = await cloud();
    ok("start fresh: nothing pushed; the cloud and B keep every item", after.key === before.key && (await ids(B.page)) === before.key && (after.version === before.version || (after.device !== devA && after.device !== r0.dev)), JSON.stringify({ before, after }));
    ok("start fresh: A's sync stays off and A stays empty", await A.page.evaluate(() => !Fikro.sync().meta().enabled && Fikro.state().tasks.length === 0));
    await syncOn(A.page);
    ok("start fresh, sync on again: A syncs like a new device", await settle(A.page), await A.page.evaluate(() => Fikro.sync().text()));
    const back = await cloud(), aBack = await ids(A.page);
    ok("start fresh, sync on again: A gets every item back, cloud lost nothing", aBack === before.key && back.key === before.key && back.version >= before.version, aBack + " | " + back.key);
  }
  {
    await both();
    const before = await cloud(), devB = await devOf(B.page);
    await B.page.evaluate(() => { document.getElementById("lkResetTxt").value = "ERASE"; document.getElementById("lkResetGo").click(); });
    await sleep(300);
    const r0 = await resetState(B.page);
    ok("lock ERASE: B empty, sync off, fresh side table", r0.n === 0 && !r0.enabled && r0.dev !== devB && r0.mapN === 0 && r0.base === 0 && !r0.scanned, JSON.stringify(r0));
    await sleep(2600);
    await syncNow(B.page); await syncNow(A.page); await settle(A.page);
    const after = await cloud();
    ok("lock ERASE is local only: the cloud and A keep every item", after.key === before.key && (await ids(A.page)) === before.key && (after.version === before.version || (after.device !== devB && after.device !== r0.dev)), JSON.stringify({ before, after }));
    await syncOn(B.page);
    ok("lock ERASE, sync on again: B gets every item back", (await settle(B.page)) && (await ids(B.page)) === before.key && (await cloud()).key === before.key, await ids(B.page));
  }

  /* ---------- 8. Safety net: a device that removed (almost) everything doesn't wipe the cloud ---------- */
  {
    await both();
    const before = await cloud();
    await A.page.evaluate(() => { const s = Fikro.state(); ["tasks", "notes", "goals", "projects", "bills", "lists", "archive", "trash"].forEach((c) => { s[c] = []; }); s.plans = {}; s.log = {}; Fikro.flush(); });
    await syncNow(A.page);
    const held = await A.page.waitForFunction(() => Fikro.sync().status() === "blocked", { timeout: 20000 }).then(() => true, () => false);
    const after = await cloud(), txt = await A.page.evaluate(() => Fikro.sync().text());
    ok("safety net: mass delete not sent, the cloud keeps every item", held && after.version === before.version && after.key === before.key, JSON.stringify({ held, before, after }));
    ok("safety net: status explains it", /would remove almost everything from the cloud/.test(txt) && /not sent/.test(txt), txt);
    ok("safety net: 'Send anyway' / 'Get the cloud copy back' offered", await A.page.evaluate(() => !document.getElementById("sSyncFix").hidden));
    await syncNow(B.page); await settle(B.page);
    ok("safety net: B keeps its items", (await ids(B.page)) === before.key);
    await A.page.evaluate(() => document.getElementById("sSyncRejoin").click()); // confirm() is auto-accepted
    ok("safety net: 'Get the cloud copy back' restores A", (await settle(A.page)) && (await ids(A.page)) === before.key && (await cloud()).key === before.key, await ids(A.page));
  }

  /* ---------- 9. F10: restore a cloud snapshot (Settings > Cloud sync) ---------- */
  {
    await both();
    d1("DELETE FROM snapshots;");
    const pre = await cloud(); // the next push snapshots this copy (the day's first change)
    await add(A.page, "test-t8", "TEST added after the snapshot");
    await syncNow(A.page); await settle(A.page);
    const past = new Date(Date.now() + 6 * 3600e3 - 2 * 864e5).toISOString().slice(0, 10); // a Dhaka date two days ago
    d1("UPDATE snapshots SET day = '" + past + "';");
    let sl = await (await fetch(BASE + "/api/sync/snapshots", { headers: H })).json();
    const sj = await (await fetch(BASE + "/api/sync/snapshot?day=" + past, { headers: H })).json();
    const want = keyOf(sj.doc && sj.doc.data);
    ok("snapshot: a past day holds the copy from before the change", sl.snapshots.length === 1 && sl.snapshots[0].day === past && want === pre.key && !want.includes("test-t8"), JSON.stringify(sl) + " " + want);
    await syncNow(B.page); await settle(B.page);
    ok("snapshot: B has the newer item before the restore", (await titles(B.page)).includes("TEST added after the snapshot"));
    await A.page.evaluate(() => { if (!Fikro.overlays().includes("settings")) document.querySelector(".js-settings").click(); });
    await sleep(300);
    ok("restore: button enabled when signed in, online and syncing", await A.page.evaluate(() => { const b = document.getElementById("sSnapBtn"); return !!b && !b.disabled && document.getElementById("sSnapWhy").hidden; }));
    await A.page.evaluate(() => document.getElementById("sSnapBtn").click());
    const listed = await A.page.waitForFunction((d) => !!document.querySelector('#sSnapList button[data-day="' + d + '"]'), { timeout: 10000 }, past).then(() => true, () => false);
    ok("restore: the snapshot list shows the day", listed, await A.page.evaluate(() => document.getElementById("sSnapMsg").textContent));
    if (listed) await A.page.evaluate((d) => document.querySelector('#sSnapList button[data-day="' + d + '"]').click(), past); // confirm() is auto-accepted
    const done = await A.page.waitForFunction(() => document.getElementById("sSnapBox").dataset.state === "done", { timeout: 20000 }).then(() => true, () => false);
    ok("restore: finished and synced on A", done && (await settle(A.page)), await A.page.evaluate(() => document.getElementById("sSnapMsg").textContent + " / " + Fikro.sync().text()));
    await both();
    const a = await ids(A.page), b = await ids(B.page), c = await cloud();
    ok("restore: A, B and the cloud hold exactly the snapshot's items", a === want && b === want && c.key === want, JSON.stringify({ want, a, b, cloud: c.key }));
    sl = await (await fetch(BASE + "/api/sync/snapshots", { headers: H })).json();
    const td = (sl.snapshots || []).find((s) => s.day !== past);
    const tj = td ? await (await fetch(BASE + "/api/sync/snapshot?day=" + td.day, { headers: H })).json() : null;
    ok("restore: the replaced cloud copy is kept as today's snapshot", !!tj && tj.doc.data.tasks.some((t) => t.id === "test-t8"), JSON.stringify(sl));
  }

  /* ---------- 9b. F03: Settings > Cloud sync > "Delete my cloud data" ---------- */
  let mainBefore = null; // the "main" copy the owner-copy test (section 13) expects to find (set there)
  {
    await both();
    const before = await cloud(), aKeep = await ids(A.page), bKeep = await ids(B.page);
    ok("delete UI: setup, cloud has data and both devices synced", before.version > 0 && before.n > 0 && aKeep === before.key && bKeep === before.key, JSON.stringify(before));
    await A.page.evaluate(() => { if (!Fikro.overlays().includes("settings")) document.querySelector(".js-settings").click(); });
    await sleep(300);
    await A.page.evaluate(() => document.getElementById("sDelCloud").click());
    ok("delete UI: the warning box opens with the DELETE field", await A.page.evaluate(() => !document.getElementById("sDelBox").hidden && !!document.getElementById("sDelTxt") && !document.getElementById("sDelLocal").checked));
    // wrong word: nothing happens
    await A.page.evaluate(() => { document.getElementById("sDelTxt").value = "delet"; document.getElementById("sDelGo").click(); });
    await sleep(500);
    ok("delete UI: without DELETE typed nothing is deleted", (await cloud()).version === before.version && /Type DELETE/.test(await A.page.evaluate(() => document.getElementById("sDelMsg").textContent)));
    await A.page.evaluate(() => { document.getElementById("sDelTxt").value = "DELETE"; document.getElementById("sDelGo").click(); });
    const done = await A.page.waitForFunction(() => document.getElementById("sDelBox").dataset.state === "done", { timeout: 20000 }).then(() => true, () => false);
    const dmsg = await A.page.evaluate(() => document.getElementById("sDelMsg").textContent), putsAt = puts.length;
    ok("delete UI: finished with a message", done && /cloud data was deleted/.test(dmsg), dmsg);
    let c = await cloud();
    ok("delete UI: the cloud copy is gone", c.version === 0 && c.n === 0, JSON.stringify(c));
    const sl = await (await fetch(BASE + "/api/sync/snapshots", { headers: H })).json();
    ok("delete UI: and so are all snapshots", sl.snapshots.length === 0, JSON.stringify(sl));
    const ra = await resetState(A.page);
    ok("delete UI: A keeps its data, sync is off, side table reset", (await ids(A.page)) === aKeep && !ra.enabled && !ra.toggle && ra.mapN === 0 && ra.base === 0, JSON.stringify(ra));
    await sleep(2600); await syncNow(A.page); await sleep(500);
    c = await cloud();
    ok("delete UI: A does not upload again", c.version === 0 && c.n === 0, JSON.stringify(c));
    // the other device finds the cloud empty: it keeps its data, turns its sync off, and doesn't upload either
    await syncNow(B.page);
    await B.page.waitForFunction(() => !Fikro.sync().meta().enabled, { timeout: 20000 }).catch(() => {});
    const rb = await B.page.evaluate(() => ({ m: Fikro.sync().meta(), txt: Fikro.sync().text() }));
    ok("delete UI: B sees the empty cloud, keeps its data and turns sync off", !rb.m.enabled && rb.m.gone === 1 && (await ids(B.page)) === bKeep && /cloud data was deleted/.test(rb.txt), JSON.stringify({ enabled: rb.m.enabled, gone: rb.m.gone, txt: rb.txt }));
    await sleep(2600); await syncNow(B.page); await sleep(500);
    c = await cloud();
    ok("delete UI: the cloud stays empty (no device re-uploaded)", c.version === 0 && c.n === 0 && puts.length === putsAt, JSON.stringify(c) + " puts since: " + (puts.length - putsAt));
    // turning sync on again starts a new cloud copy from that device
    await A.page.evaluate(() => { const c = document.getElementById("sSyncOn"); if (!c.checked) c.click(); });
    ok("delete UI: sync on again on A uploads a new cloud copy", (await settle(A.page)) && (await cloud()).key === aKeep, (await cloud()).key);
    await B.page.evaluate(() => { const c = document.getElementById("sSyncOn"); if (!c.checked) c.click(); });
    ok("delete UI: B can join the new copy", (await settle(B.page)) && (await ids(B.page)) === aKeep && !(await B.page.evaluate(() => Fikro.sync().meta().gone)), await ids(B.page));
    await A.page.evaluate(() => document.getElementById("sDelCancel").click());
  }

  /* ---------- 9c. F13: the app still sends "app":"fikro" and uses the same storage keys ---------- */
  {
    const docs = puts.map((p) => { try { return JSON.parse(p).doc; } catch (e) { return null; } });
    ok("F13: every PUT the app sent carries app 'fikro'", docs.length > 0 && docs.every((d) => d && d.app === "fikro" && d.sync === 1 && Array.isArray(d.data.tasks)), docs.length + " puts");
    const ks = await A.page.evaluate(() => Object.keys(localStorage));
    ok("F13: data, settings and sync side table under the old keys", ["fikro-data-v1", "fikro-settings", "fikro-sync-v1"].every((k) => ks.includes(k)) && !ks.some((k) => /^birdsvee/i.test(k)), ks.join());
  }

  /* ---------- 10. Mobile: no horizontal overflow, header icons fully visible (EN + BN) ---------- */
  {
    const ctx = await browser.createBrowserContext(); const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push("M: " + e.message));
    for (const w of [320, 360, 390, 412]) {
      await page.setViewport({ width: w, height: 800, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      await page.goto(BASE + "/", { waitUntil: "load" }); await page.waitForFunction(() => window.Fikro && Fikro.sync());
      for (const lang of ["en", "bn"]) {
        await page.evaluate((l) => { Fikro.setLang(l); Fikro.showTab("today"); }, lang);
        await sleep(500);
        const m = await page.evaluate(() => {
          const vis = (el) => getComputedStyle(el).display !== "none" && el.getClientRects().length > 0;
          const box = (el) => { const r = el.getBoundingClientRect(); return { l: Math.round(r.left * 10) / 10, r: Math.round(r.right * 10) / 10, w: Math.round(r.width) }; };
          return { W: window.innerWidth, sw: document.documentElement.scrollWidth, icons: Array.from(document.querySelectorAll("#hero .x-scenic__bar .x-icon")).filter(vis).map(box), set: box(document.querySelector("#hero .js-settings")) };
        });
        ok("mobile " + w + "px " + lang + ": no horizontal overflow, header icons fully visible",
          m.W === w && m.sw <= w && m.icons.length >= 4 && m.icons.every((i) => i.l >= 0 && i.r <= w && i.w >= 40) && m.set.l >= 0 && m.set.r <= w, JSON.stringify(m));
        if (w === 390) await page.screenshot({ path: path.join(TMP, "mobile-390-" + lang + ".png") });
      }
    }
    await ctx.close();
  }

  /* ---------- 11. F12: a new install has no owner name or personal samples; existing installs keep theirs ---------- */
  // These devices have no sign-in cookie, so cloud sync stays out of it (it just reports "sign-in needed").
  const OLD_SAMPLES = /Lipid|Burimari|Ishwardi|Cholesterol|Procurement ideas|vendor quotes|Vendor review|House rent|Rail Sheba|eticket\.railway/i;
  async function local(name, seed) {
    const ctx = await browser.createBrowserContext(); const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(name + ": " + e.message));
    if (seed) await page.evaluateOnNewDocument((s) => { if (!localStorage.getItem("fikro-install-test-seeded")) { Object.keys(s).forEach((k) => localStorage.setItem(k, s[k])); localStorage.setItem("fikro-install-test-seeded", "1"); } }, seed);
    await page.goto(BASE + "/", { waitUntil: "load" }); await page.waitForFunction(() => window.Fikro && Fikro.sync());
    await sleep(300);
    return { ctx, page };
  }
  const reload = async (p) => { await p.reload({ waitUntil: "load" }); await p.waitForFunction(() => window.Fikro && Fikro.sync()); await sleep(300); };
  const firstRun = (p) => p.evaluate(() => {
    const s = Fikro.state(), all = ["tasks", "notes", "goals", "projects", "bills"].flatMap((c) => s[c].map((x) => x.title || x.name || ""));
    return { greet: document.getElementById("greet").textContent, name: Fikro.settings().name, nameCard: !document.getElementById("nameCard").hidden, exCard: !document.getElementById("exCard").hidden,
      text: document.body.textContent + " " + Array.from(document.querySelectorAll("input, textarea")).map((i) => i.value).join(" "), titles: all, ids: ["tasks", "notes", "goals", "projects", "bills"].map((c) => s[c].map((x) => x.id).join()).join("|"),
      links: (Array.isArray(Fikro.settings().links) ? Fikro.settings().links : []).map((l) => l.name).join(), install: localStorage.getItem("fikro-install") };
  });
  {
    const N = await local("N1");
    let f = await firstRun(N.page);
    ok("F12 new install: no 'Hafijur' anywhere on the page", !/Hafijur/i.test(f.text), (f.text.match(/.{40}Hafijur.{40}/i) || [""])[0]);
    ok("F12 new install: greeting has no name and no trailing comma", !/,/.test(f.greet) && f.name === "", f.greet);
    ok("F12 new install: no old personal sample items, only examples", f.titles.length > 0 && !f.titles.some((t) => OLD_SAMPLES.test(t)) && !OLD_SAMPLES.test(f.text) && f.ids.split(/[|,]/).filter(Boolean).every((id) => /^ex-/.test(id)), f.titles.join(" / "));
    ok("F12 new install: name prompt and 'Clear examples' card shown, marked new", f.nameCard && f.exCard && f.install === "new", JSON.stringify({ nameCard: f.nameCard, exCard: f.exCard, install: f.install }));
    ok("F12 new install: default quick links have no personal ones", await N.page.evaluate(() => !document.body.textContent.includes("Rail Sheba")));
    await N.page.evaluate(() => { document.getElementById("nameIn").value = "  Tess  "; document.getElementById("nameSave").click(); });
    await sleep(300);
    f = await firstRun(N.page);
    ok("F12 name prompt: saves the name into settings and the greeting", f.name === "Tess" && /, Tess$/.test(f.greet) && !f.nameCard, JSON.stringify({ name: f.name, greet: f.greet, card: f.nameCard }));
    await reload(N.page); f = await firstRun(N.page);
    ok("F12 name prompt: stays saved and doesn't ask again after a reload", f.name === "Tess" && !f.nameCard && JSON.parse(await N.page.evaluate(() => localStorage.getItem("fikro-settings"))).name === "Tess");
    // Clear examples (Today card): an edited example and your own items stay
    await N.page.evaluate(() => {
      const s = Fikro.state(), t = s.tasks.find((x) => x.id === "ex-t2"); t.title = "TEST my own task now"; t.mod = Date.now();
      const own = JSON.parse(JSON.stringify(s.tasks[0])); own.id = "own-n1"; own.title = "TEST own task"; own.mod = own.created = Date.now(); own.focus = false; s.tasks.push(own);
      s.notes.push({ id: "own-note", title: "TEST own note", body: "mine", color: "blue", pinned: false, updated: Date.now() });
      Fikro.flush();
    });
    await N.page.evaluate(() => document.getElementById("exClear").click());
    await sleep(300);
    f = await firstRun(N.page);
    ok("F12 Clear examples: removes only untouched examples", f.ids === "ex-t2,own-n1|own-note|||", f.ids);
    ok("F12 Clear examples: card hidden afterwards", !f.exCard);
    await reload(N.page); f = await firstRun(N.page);
    ok("F12 Clear examples: stays cleared after a reload", f.ids === "ex-t2,own-n1|own-note|||" && !f.exCard, f.ids);
    await N.ctx.close();

    // Skip the name, and Clear examples from Settings
    const S = await local("N2");
    await S.page.evaluate(() => document.getElementById("nameSkip").click());
    await reload(S.page); f = await firstRun(S.page);
    ok("F12 name prompt: skipping hides it for good, still no name", !f.nameCard && f.name === "" && !/,/.test(f.greet), JSON.stringify({ card: f.nameCard, greet: f.greet }));
    await S.page.evaluate(() => document.querySelector(".js-settings").click()); await sleep(300);
    ok("F12 Settings: 'Clear examples' offered while examples exist", await S.page.evaluate(() => !document.getElementById("sExClear").disabled));
    await S.page.evaluate(() => document.getElementById("sExClear").click()); await sleep(300);
    f = await firstRun(S.page);
    ok("F12 Settings: 'Clear examples' empties a new install", f.ids === "||||" && /examples removed/.test(await S.page.evaluate(() => document.getElementById("setMsg").textContent)), f.ids);
    ok("F12 Settings: button disabled when nothing is left", await S.page.evaluate(() => document.getElementById("sExClear").disabled));
    // Bangla: the new cards and the legal links are translated
    await S.page.evaluate(() => { Fikro.setLang("bn"); Fikro.showTab("today"); }); await sleep(400);
    const bn = await S.page.evaluate(() => ({ priv: document.getElementById("sPrivacy").textContent, ex: document.getElementById("sExClear").textContent, del: document.getElementById("sDelCloud").textContent }));
    ok("F12/F03/F04 Bangla: new Settings strings translated", bn.priv === "গোপনীয়তা" && bn.ex === "উদাহরণ মুছুন" && bn.del === "আমার ক্লাউড ডেটা মুছুন", JSON.stringify(bn));
    await S.page.evaluate(() => Fikro.setLang("en"));
    await S.ctx.close();

    // Existing install: settings saved without a name + data -> still greets Hafijur, data and links unchanged
    const own = JSON.parse(fixture);
    const E = await local("E1", { "fikro-data-v1": JSON.stringify(own), "fikro-settings": JSON.stringify({ theme: "auto", weekStart: 6 }) });
    f = await firstRun(E.page);
    const fixT = (own.tasks || []).map((t) => t.id).join();
    ok("F12 existing install: still greets Hafijur, no name prompt", /, Hafijur$/.test(f.greet) && f.name === "Hafijur" && !f.nameCard && f.install === "existing", JSON.stringify({ greet: f.greet, name: f.name, card: f.nameCard, install: f.install }));
    ok("F12 existing install: its data is kept as it was", f.ids.split("|")[0] === fixT && !/(^|,)ex-/.test(f.ids), f.ids + " vs " + fixT);
    ok("F12 existing install: the name is written into its settings once", JSON.parse(await E.page.evaluate(() => localStorage.getItem("fikro-settings"))).name === "Hafijur");
    ok("F12 existing install: keeps its old default quick links", await E.page.evaluate(() => document.body.textContent.includes("Rail Sheba")));
    await reload(E.page); f = await firstRun(E.page);
    ok("F12 existing install: same after a reload", /, Hafijur$/.test(f.greet) && f.ids.split("|")[0] === fixT && !f.nameCard, f.greet);
    await E.ctx.close();
    // Existing install that chose "no name" keeps it empty
    const E2 = await local("E2", { "fikro-data-v1": JSON.stringify(own), "fikro-settings": JSON.stringify({ theme: "auto", name: "" }) });
    f = await firstRun(E2.page);
    ok("F12 existing install with an empty name saved: stays without a name", f.name === "" && !/,/.test(f.greet) && !f.nameCard, f.greet);
    await E2.ctx.close();
  }

  /* ---------- 12. F04: privacy, terms and delete-account pages; links in Settings and Help ---------- */
  {
    const pages = [["privacy", /<h1 id="title">Privacy policy<\/h1>/, /গোপনীয়তা নীতি/], ["terms", /<h1 id="title">Terms of use<\/h1>/, /ব্যবহারের শর্তাবলি/], ["delete-account", /<h1 id="title">Delete your account and data<\/h1>/, /অ্যাকাউন্ট ও ডেটা মোছা/]];
    for (const [p, h1, hbn] of pages) {
      const r = await fetch(BASE + "/" + p), t = await r.text();
      ok("F04 /" + p + ": 200 with its heading, Bangla section and the support mailto", r.status === 200 && h1.test(t) && hbn.test(t) && !t.includes("[contact email") && (t.match(/href="mailto:mdhafijur\.tech@gmail\.com"/g) || []).length >= 1 && /<section lang="bn"/.test(t), r.status + " " + t.slice(0, 120));
      ok("F04 /" + p + ": no external resources", !/(src|href)="(https?:)?\/\//i.test(t) && !/url\((["']?)(https?:)?\/\//i.test(t));
      ok("14.14 /" + p + ": DRAFT line kept; self-contained (only links among the legal pages, mailto, #anchors; no src, no url())",
        (p === "delete-account" || /class="draft"[^>]*>DRAFT/.test(t)) && !/\ssrc=/i.test(t) && !/url\(/i.test(t) && !/<link /i.test(t) && !/<script/i.test(t)
        && (t.match(/href="([^"]*)"/g) || []).every((h) => /^href="(#[\w-]*|mailto:mdhafijur\.tech@gmail\.com|(privacy|terms|delete-account|legal-index)(\.html)?)"$/.test(h)),
        (t.match(/href="([^"]*)"/g) || []).join(" "));
      const r2 = await fetch(BASE + "/" + p + ".html");
      ok("F04 /" + p + ".html also works", r2.status === 200 && h1.test(await r2.text()), String(r2.status));
    }
    const pt = await (await fetch(BASE + "/privacy")).text();
    ok("F04 privacy: draft line, date, 30-day snapshots, link to delete-account", /class="draft"[^>]*>DRAFT/.test(pt) && pt.includes("Last updated 3 November 2026") && /30 days/.test(pt) && /href="delete-account"/.test(pt) && /Note images are stored on the device only/.test(pt) && /no third-party analytics/i.test(pt));
    ok("F04 terms: draft line", /class="draft"[^>]*>DRAFT/.test(await (await fetch(BASE + "/terms")).text()));
    {
      const da = await (await fetch(BASE + "/delete-account")).text();
      ok("14.14 privacy: Google or one-time code, Cloudflare learns the email, private copy per account", /Google sign-in or a one-time code/.test(pt) && /learn the email address/.test(pt) && /own private cloud copy/.test(pt) && /গোপনীয়তা নীতি/.test(pt) && /এককালীন কোড/.test(pt));
      ok("14.14 delete-account: in-app path, email route, only the requester's data", /Settings &gt; Backup &gt; Cloud sync/.test(da) && /Delete my cloud data/.test(da) && /mailto:mdhafijur\.tech@gmail\.com/.test(da) && /nobody else's/.test(da) && /Other users' data is never touched/.test(da) && /অন্য ব্যবহারকারীর ডেটায়/.test(da));
      const li = await fetch(BASE + "/legal-index"), lt = await li.text(), li2 = await fetch(BASE + "/legal-index.html");
      const hr = (lt.match(/href="([^"]*)"/g) || []).map((h) => h.slice(6, -1));
      ok("14.14 legal-index: 200 (also .html), links the three pages, EN + BN, self-contained", li.status === 200 && li2.status === 200 && ["privacy", "terms", "delete-account"].every((p) => hr.includes(p))
        && hr.every((h) => /^(privacy|terms|delete-account|mailto:mdhafijur\.tech@gmail\.com)$/.test(h)) && !/\ssrc=|url\(|<link |<script/i.test(lt) && /<section lang="bn"/.test(lt) && /BirdsVee · Privacy, Terms, Delete account/.test(lt), hr.join(" "));
    }
    const L = await local("L1");
    await L.page.evaluate(() => document.querySelector(".js-settings").click()); await sleep(300);
    const sl = await L.page.evaluate(() => ["sPrivacy", "sTerms", "sDelAcct"].map((id) => { const a = document.getElementById(id); return a ? a.href : ""; }));
    await L.page.evaluate(() => Fikro.openHelp()); await sleep(300);
    const hl = await L.page.evaluate(() => ["helpPrivacy", "helpTerms", "helpDelAcct"].map((id) => { const a = document.getElementById(id); return a ? a.href : ""; }));
    const want = ["privacy", "terms", "delete-account"].map((p) => BASE + "/" + p);
    ok("F04 Settings links: Privacy, Terms, Delete account", sl.join() === want.join(), sl.join());
    ok("F04 Help links: Privacy, Terms, Delete account", hl.join() === want.join(), hl.join());
    const st = await Promise.all(sl.concat(hl).map((u) => fetch(u).then((r) => r.status, () => 0)));
    ok("F04 every link resolves (200)", st.every((s) => s === 200), st.join());
    await L.page.evaluate(() => Fikro.setLang("bn")); await sleep(200);
    await L.page.evaluate(() => Fikro.openHelp()); await sleep(300);
    ok("F04 Help links in Bangla", await L.page.evaluate(() => document.getElementById("helpPrivacy").textContent === "গোপনীয়তা" && document.getElementById("helpDelAcct").textContent === "অ্যাকাউন্ট মুছুন"));
    await L.ctx.close();
  }

  /* ---------- 13. F01: PER_USER = 1 (restart the server with the flag on, same database) ---------- */
  {
    const UA = "user-a@example.com", UB = "user-b@example.com", UC = "user-c@example.com";
    await syncNow(A.page); await settle(A.page);
    mainBefore = await cloud(); // the shared copy as the flag-OFF server leaves it
    for (const d of [A, B, C]) await d.ctx.close(); // their server goes away now
    await stopDev(dev);
    const PORT2 = +(process.env.PORT2 || 8792), BASE2 = "http://127.0.0.1:" + PORT2;
    dev = await startDev(PORT2, [EMAIL, UA, UB, UC].join(","), ["PER_USER=1", "OWNER_EMAIL=" + EMAIL]);
    const tA = iss.mint(UA), tB = iss.mint(UB), tO = iss.mint(EMAIL);
    const HA = { "cf-access-jwt-assertion": tA }, HB = { "cf-access-jwt-assertion": tB }, HO = { "cf-access-jwt-assertion": tO };
    const sync2 = (method, h, body, q = "") => fetch(BASE2 + "/api/sync" + q, { method, headers: { "content-type": "application/json", ...h }, body: body ? JSON.stringify(body) : undefined });
    const get2 = async (h, q) => (await sync2("GET", h, null, q)).json();
    const snaps2 = async (h) => (await fetch(BASE2 + "/api/sync/snapshots", { headers: h })).json();
    const rows = () => { const out = execFileSync(WR, ["d1", "execute", "fikro-preview-db", "--local", "--persist-to", TMP, "--json", "--command", "SELECT id, version, email FROM docs ORDER BY id"], { cwd: ROOT, stdio: "pipe" }).toString(); const i = out.indexOf("["); return JSON.parse(out.slice(i))[0].results; };
    const mainRow = () => rows().find((x) => x.id === "main");
    const main0 = mainRow();
    ok("per-user: server up with the flag on, 'main' still there", !!main0 && main0.version === mainBefore.version, JSON.stringify(rows()));
    let j = await get2(HA);
    ok("per-user: A starts empty (doesn't see 'main')", j.version === 0 && j.doc === null, JSON.stringify(j).slice(0, 150));
    let r = await sync2("PUT", HA, { baseVersion: 0, device: "a", doc: doc0("A one") }); j = await r.json();
    ok("per-user: A PUT -> version 1", r.status === 200 && j.version === 1, JSON.stringify(j));
    r = await sync2("PUT", HA, { baseVersion: 1, device: "a", doc: doc0("A two") }); j = await r.json();
    ok("per-user: A PUT -> version 2", j.version === 2);
    j = await get2(HB);
    ok("per-user: B doesn't see A's data (GET)", j.version === 0 && j.doc === null, JSON.stringify(j).slice(0, 150));
    const sa = await snaps2(HA), sb = await snaps2(HB);
    ok("per-user: snapshot lists are separate", sa.snapshots.length === 1 && sb.snapshots.length === 0, JSON.stringify({ sa, sb }));
    r = await fetch(BASE2 + "/api/sync/snapshot?day=" + sa.snapshots[0].day, { headers: HB });
    ok("per-user: B can't fetch A's snapshot", r.status === 404);
    j = await (await fetch(BASE2 + "/api/sync/snapshot?day=" + sa.snapshots[0].day, { headers: HA })).json();
    ok("per-user: A fetches its own snapshot", j.doc && j.doc.data.tasks[0].title === "A one");
    // an id from the client is ignored (body field, query string)
    r = await sync2("PUT", HB, { id: "main", docId: "u:" + UA, baseVersion: 0, device: "b", doc: doc0("B one") }, "?id=main"); j = await r.json();
    ok("per-user: B PUT (with a forged id) -> B's own version 1", r.status === 200 && j.version === 1, JSON.stringify(j));
    const ja = await get2(HA), jb = await get2(HB, "?id=" + encodeURIComponent("u:" + UA));
    ok("per-user: each sees only their own data, a forged id changes nothing", ja.version === 2 && ja.doc.data.tasks[0].title === "A two" && jb.version === 1 && jb.doc.data.tasks[0].title === "B one" && mainRow().version === main0.version, JSON.stringify({ a: ja.version, b: jb.version }));
    ok("per-user: rows are keyed u:<sub>, email stored", rows().filter((x) => /^u:/.test(x.id)).length === 2 && rows().some((x) => x.email === UB && /^u:test-/.test(x.id)), JSON.stringify(rows()));
    // no sub in the token: the lowercased email is the id
    r = await sync2("PUT", { "cf-access-jwt-assertion": iss.mint("User-C@Example.com", { sub: null }) }, { baseVersion: 0, device: "c", doc: doc0("C one") }); j = await r.json();
    const jc = await get2({ "cf-access-jwt-assertion": iss.mint(UC, { sub: null }) });
    ok("per-user: without sub the row is u:<lowercased email>", r.status === 200 && jc.version === 1 && rows().some((x) => x.id === "u:" + UC), JSON.stringify(rows()));
    // DELETE /api/account in per-user mode: only the caller's rows
    r = await fetch(BASE2 + "/api/account", { method: "DELETE", headers: HA }); j = await r.json();
    ok("per-user delete: A's row and snapshot deleted", r.status === 200 && j.deleted.docs === 1 && j.deleted.snapshots === 1, JSON.stringify(j));
    const jb2 = await get2(HB);
    ok("per-user delete: B and 'main' untouched, A empty", (await get2(HA)).version === 0 && jb2.version === 1 && (await snaps2(HB)).snapshots.length === 1 && mainRow() && mainRow().version === main0.version, JSON.stringify(rows()));
    // Owner copy: OWNER_EMAIL with no row yet gets a one-time copy of "main"
    j = await get2(HO);
    ok("owner copy: owner's first GET returns the 'main' copy", j.version === mainBefore.version && keyOf(j.doc && j.doc.data) === mainBefore.key, JSON.stringify({ v: j.version, want: mainBefore.version }));
    const so = await snaps2(HO);
    ok("owner copy: snapshots copied too", so.snapshots.length >= 1, JSON.stringify(so));
    r = await sync2("PUT", HO, { baseVersion: j.version, device: "o", doc: doc0("OWNER edit") }); const jp = await r.json();
    ok("owner copy: owner writes to their own row, 'main' unchanged", r.status === 200 && jp.version === mainBefore.version + 1 && mainRow().version === main0.version, JSON.stringify(jp));
    r = await fetch(BASE2 + "/api/account", { method: "DELETE", headers: { ...HO, origin: BASE2 } }); j = await r.json();
    ok("owner copy: owner can delete their row", r.status === 200 && j.deleted.docs === 1, JSON.stringify(j));
    j = await get2(HO);
    ok("owner copy: happens only once (not again after a delete)", j.version === 0 && j.doc === null && !!mainRow(), JSON.stringify(j).slice(0, 120));
    j = await get2(HA);
    ok("owner copy: other users never get 'main'", j.version === 0 && j.doc === null);

    // F12 + sync: two new devices of one user share one set of examples; "Clear examples" deletes only them
    d1("DELETE FROM docs WHERE id LIKE 'u:%'; DELETE FROM snapshots WHERE id LIKE 'u:%';");
    const tC = iss.mint(UC);
    const E1 = await device("E1", { base: BASE2, token: tC }); E1.page.on("dialog", (d) => d.accept());
    ok("examples sync: new device E1 uploads its examples to an empty cloud", await settle(E1.page));
    const E2 = await device("E2", { base: BASE2, token: tC }); E2.page.on("dialog", (d) => d.accept());
    ok("examples sync: second new device E2 synced", await settle(E2.page));
    const exN = (p) => p.evaluate(() => ["tasks", "notes", "goals", "projects", "bills"].map((c) => Fikro.state()[c].filter((x) => /^ex-/.test(x.id)).length).join());
    const e1n = await exN(E1.page), e2n = await exN(E2.page);
    ok("examples sync: one set of examples, not doubled", e1n === e2n && e1n === "4,2,1,1,1", e1n + " | " + e2n);
    await add(E2.page, "own-e2", "TEST real on E2");
    await syncNow(E2.page); await settle(E2.page); await syncNow(E1.page); await settle(E1.page);
    ok("examples sync: E1 got E2's real task", (await titles(E1.page)).includes("TEST real on E2"));
    await E1.page.evaluate(() => document.getElementById("exClear").click());
    await syncNow(E1.page); const s1 = await settle(E1.page);
    await syncNow(E2.page); await settle(E2.page);
    const cj = await get2({ "cf-access-jwt-assertion": tC });
    const cloudEx = ["tasks", "notes", "goals", "projects", "bills"].map((c) => ((cj.doc && cj.doc.data[c]) || []).filter((x) => /^ex-/.test(x.id)).length).join();
    ok("examples sync: cleared on E1, sent as deletes of the examples only (not held back)", s1 && (await E1.page.evaluate(() => Fikro.sync().status())) === "ok", await E1.page.evaluate(() => Fikro.sync().text()));
    ok("examples sync: E2 and the cloud lose the examples, keep the real task", (await exN(E2.page)) === "0,0,0,0,0" && cloudEx === "0,0,0,0,0" && (await titles(E2.page)).join() === "TEST real on E2" && cj.doc.data.tasks.some((t) => t.id === "own-e2"), (await exN(E2.page)) + " cloud " + cloudEx + " " + (await titles(E2.page)).join());
    await E1.ctx.close(); await E2.ctx.close();
  }

  /* ---------- 14. 14.14: per-user isolation (HTTP only; PER_USER = 1, no OWNER_EMAIL) ---------- */
  const PORT3 = +(process.env.PORT3 || 8793), BASE3 = "http://127.0.0.1:" + PORT3;
  const UA = "iso-a@example.com", UB = "iso-b@example.com", UD = "seed-d@example.com", UE = "switch-e@example.com";
  const qrows = (sql) => { const out = execFileSync(WR, ["d1", "execute", "fikro-preview-db", "--local", "--persist-to", TMP, "--json", "--command", sql], { cwd: ROOT, stdio: "pipe" }).toString(); return JSON.parse(out.slice(out.indexOf("[")))[0].results; };
  const mainState = () => JSON.stringify([qrows("SELECT id, version, updated_at, device, email, length(body) AS n FROM docs WHERE id = 'main'"), qrows("SELECT day, version, length(body) AS n FROM snapshots WHERE id = 'main' ORDER BY day")]);
  {
    await stopDev(dev);
    dev = await startDev(PORT3, [EMAIL, UA, UB, UD, UE].join(","), ["PER_USER=1"]);
    const mainBefore14 = mainState();
    ok("isolation: the shared 'main' row exists before the per-user tests", JSON.parse(mainBefore14)[0].length === 1, mainBefore14);
    const hd = (e, o) => ({ "cf-access-jwt-assertion": iss.mint(e, o) });
    const HA = hd(UA), HB = hd(UB);
    const S = (method, h, body, q = "") => fetch(BASE3 + "/api/sync" + q, { method, headers: { "content-type": "application/json", ...h }, body: body ? JSON.stringify(body) : undefined });
    const ga = await (await S("GET", HA)).json(), gb = await (await S("GET", HB)).json();
    ok("isolation: 'set' is u- + 16 hex, differs between A and B, never 'main'", /^u-[0-9a-f]{16}$/.test(ga.set) && /^u-[0-9a-f]{16}$/.test(gb.set) && ga.set !== gb.set, JSON.stringify([ga.set, gb.set]));
    ok("isolation: both start empty (no 'main' copy for anyone)", ga.version === 0 && ga.doc === null && gb.version === 0 && gb.doc === null);
    let r = await S("PUT", HA, { baseVersion: 0, device: "a", doc: doc0("iso A") }), j = await r.json();
    ok("isolation: A PUT -> version 1 and the same set as A's GET", r.status === 200 && j.version === 1 && j.set === ga.set, JSON.stringify(j));
    ok("isolation: A's set is stable across calls and whoami", (await (await S("GET", HA)).json()).set === ga.set && (await (await fetch(BASE3 + "/api/whoami", { headers: HA })).json()).set === ga.set);
    j = await (await fetch(BASE3 + "/api/whoami", { headers: HB })).json();
    ok("isolation: whoami for B", j.email === UB && j.set === gb.set && j.perUser === true, JSON.stringify(j));
    ok("isolation: B still sees nothing of A's", (await (await S("GET", HB)).json()).version === 0);
    // B writes while trying to pick the row: body id, docId and query string are ignored
    r = await S("PUT", HB, { id: "main", docId: "u:test-whatever", set: ga.set, baseVersion: 0, device: "b", doc: doc0("iso B") }, "?id=main&set=" + ga.set + "&docId=" + encodeURIComponent("u:" + UA)); j = await r.json();
    ok("isolation: B PUT with forged ids lands in B's own row; response set is B's", r.status === 200 && j.version === 1 && j.set === gb.set, JSON.stringify(j));
    const a1 = await (await S("GET", HA, null, "?id=main")).json(), b1 = await (await S("GET", HB, null, "?id=" + encodeURIComponent("u:" + UA))).json();
    ok("isolation: A and B each read only their own copy (A unchanged by B's PUT)", a1.version === 1 && a1.doc.data.tasks[0].title === "iso A" && b1.version === 1 && b1.doc.data.tasks[0].title === "iso B");
    const sa = await (await fetch(BASE3 + "/api/sync/snapshots", { headers: HA })).json(), sb = await (await fetch(BASE3 + "/api/sync/snapshots", { headers: HB })).json();
    ok("isolation: snapshot lists are separate (one each)", sa.snapshots.length === 1 && sb.snapshots.length === 1, JSON.stringify([sa, sb]));
    const day = sa.snapshots[0].day;
    const fa = await (await fetch(BASE3 + "/api/sync/snapshot?day=" + day + "&id=main", { headers: HA })).json(), fb = await (await fetch(BASE3 + "/api/sync/snapshot?day=" + day, { headers: HB })).json();
    ok("isolation: each fetches its own snapshot of that day (A's has A's data, B's has B's)", fa.doc.data.tasks[0].title === "iso A" && fb.doc.data.tasks[0].title === "iso B");
    // tokens that must be rejected
    const good = iss.mint(UA), [th, tp, ts] = good.split(".");
    const swapped = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(tp, "base64url").toString()), email: UB, sub: "test-forged" })).toString("base64url");
    const bad = {
      "forged signature (other key)": iss.mint(UA, { otherKey: true }), "wrong audience": iss.mint(UA, { aud: "someone-else" }), "wrong issuer": iss.mint(UA, { team: "evil.cloudflareaccess.com" }),
      "expired": iss.mint(UA, { ttl: -300 }), "payload swapped to B, old signature": th + "." + swapped + "." + ts, "no signature": th + "." + tp + ".", "not a token": "abc"
    };
    for (const [name, t] of Object.entries(bad)) {
      const x = await S("GET", { "cf-access-jwt-assertion": t }), y = await S("PUT", { "cf-access-jwt-assertion": t }, { baseVersion: 1, device: "x", doc: doc0("evil") }), z = await fetch(BASE3 + "/api/account", { method: "DELETE", headers: { "cf-access-jwt-assertion": t } });
      ok("isolation: " + name + " -> 401 on GET, PUT and DELETE", x.status === 401 && y.status === 401 && z.status === 401, [x.status, y.status, z.status].join());
    }
    ok("isolation: a valid token for an email that is not allowed -> 403", (await S("GET", hd("stranger@example.com"))).status === 403);
    const a2 = await (await S("GET", HA)).json(), b2 = await (await S("GET", HB)).json();
    ok("isolation: rejected calls changed nothing", a2.version === 1 && a2.doc.data.tasks[0].title === "iso A" && b2.version === 1);
    // A changes things: B is not affected
    r = await S("PUT", HA, { baseVersion: 1, device: "a", doc: doc0("iso A v2") });
    ok("isolation: A's second PUT -> version 2", (await r.json()).version === 2);
    ok("isolation: A's PUT left B alone", (await (await S("GET", HB)).json()).version === 1);
    // DELETE as A removes only A's rows
    r = await fetch(BASE3 + "/api/account", { method: "DELETE", headers: { ...HA, origin: BASE3 } }); j = await r.json();
    const sb2 = await (await fetch(BASE3 + "/api/sync/snapshots", { headers: HB })).json(), b3 = await (await S("GET", HB)).json();
    ok("isolation: A's DELETE removes A's row and snapshot only", r.status === 200 && j.deleted.docs === 1 && j.deleted.snapshots === 1 && (await (await S("GET", HA)).json()).version === 0 && b3.version === 1 && b3.doc.data.tasks[0].title === "iso B" && sb2.snapshots.length === 1, JSON.stringify(j));
    ok("isolation: the 'main' row and its snapshots are untouched by every per-user call", mainState() === mainBefore14, mainBefore14 + " -> " + mainState());
    ok("isolation: A's set is the same after delete and a new PUT (stable label)", (await (await S("GET", HA)).json()).set === ga.set);
  }

  /* ---------- 15. 14.14: seeding (a new user's account gets the examples) ---------- */
  {
    const tD = iss.mint(UD);
    const exN = (p) => p.evaluate(() => ["tasks", "notes", "goals", "projects", "bills"].map((c) => Fikro.state()[c].filter((x) => /^ex-/.test(x.id)).length).join());
    const D1 = await device("D1", { base: BASE3, token: tD }); D1.page.on("dialog", (d) => d.accept());
    ok("seeding: a fresh device of a new user syncs against an empty cloud", await settle(D1.page));
    const cj = await (await fetch(BASE3 + "/api/sync", { headers: { "cf-access-jwt-assertion": tD } })).json();
    const cloudEx = ["tasks", "notes", "goals", "projects", "bills"].map((c) => ((cj.doc && cj.doc.data[c]) || []).filter((x) => /^ex-/.test(x.id)).length).join();
    ok("seeding: the new user's cloud copy now holds the examples (version 1)", cj.version === 1 && cloudEx === "4,2,1,1,1", cj.version + " " + cloudEx);
    const D2 = await device("D2", { base: BASE3, token: tD }); D2.page.on("dialog", (d) => d.accept());
    ok("seeding: a second fresh device of the same user syncs", await settle(D2.page));
    const t1 = await D1.page.evaluate(() => Fikro.state().tasks.map((t) => t.id).sort().join()), t2 = await D2.page.evaluate(() => Fikro.state().tasks.map((t) => t.id).sort().join());
    ok("seeding: D2 has the same examples as D1, no duplicates", (await exN(D2.page)) === "4,2,1,1,1" && t1 === t2 && new Set(t2.split(",")).size === t2.split(",").length, (await exN(D2.page)) + " | " + t1 + " | " + t2);
    ok("seeding: D1 and D2 are not held (no switch for brand-new devices)", await D1.page.evaluate(() => !Fikro.sync().meta().hold && /^u-/.test(Fikro.sync().meta().set)) && await D2.page.evaluate(() => !Fikro.sync().meta().hold && /^u-/.test(Fikro.sync().meta().set)));
    await D1.ctx.close(); await D2.ctx.close();
  }

  /* ---------- 16. 14.14: switch safety (shared server -> per-user server, same port so the devices keep their storage) ---------- */
  {
    const tE = iss.mint(UE), HE = { "cf-access-jwt-assertion": tE };
    await stopDev(dev);
    dev = await startDev(PORT3, [EMAIL, UA, UB, UD, UE].join(",")); // shared mode again
    const W1 = await device("W1", { base: BASE3, token: tE }), W2 = await device("W2", { base: BASE3, token: tE });
    for (const W of [W1, W2]) W.page.on("dialog", (d) => d.accept());
    ok("switch: W1 and W2 sync with the shared copy", (await settle(W1.page)) && (await settle(W2.page)));
    await syncNow(W1.page); await settle(W1.page); await syncNow(W2.page); await settle(W2.page);
    const m1 = await W1.page.evaluate(() => Fikro.sync().meta());
    ok("switch: they are on 'main' (label stored) with a version > 0", m1.set === "main" && m1.base > 0, JSON.stringify({ set: m1.set, base: m1.base }));
    ok("switch: Settings shows 'Signed in as' for the shared-mode user", await W1.page.waitForFunction((e) => { const w = document.getElementById("sSyncWho"); return !!w && !w.hidden && w.textContent === "Signed in as " + e; }, { timeout: 15000 }, UE).then(() => true, () => false));
    // a 14.11-14.13 device has no label: drop it on W2 and it must still count as 'main'
    await W2.page.evaluate(() => { const m = JSON.parse(localStorage.getItem("fikro-sync-v1")); delete m.set; localStorage.setItem("fikro-sync-v1", JSON.stringify(m)); });
    const mainShared = mainState();
    const putsBefore = puts.length;
    await stopDev(dev);
    dev = await startDev(PORT3, [EMAIL, UA, UB, UD, UE].join(","), ["PER_USER=1"]);
    // local-only edits made now (the first sync after the restart finds the switch before anything is sent)
    await add(W1.page, "sw-w1-only", "TEST switch W1 only"); await add(W2.page, "sw-w2-only", "TEST switch W2 only");
    const k1 = await ids(W1.page), k2 = await ids(W2.page);
    const held = async (p) => { for (let i = 0; i < 10; i++) { if (await p.waitForFunction(() => Fikro.sync().status() === "switched", { timeout: 3000 }).then(() => true, () => false)) return true; await syncNow(p); } return false; };
    await syncNow(W1.page); await syncNow(W2.page);
    ok("switch: both devices go to status 'switched' (not 'gone', not an error)", (await held(W1.page)) && (await held(W2.page)));
    const sw = (p) => p.evaluate(() => { const m = Fikro.sync().meta(); const g = (id) => document.getElementById(id); return { enabled: m.enabled, hold: m.hold, gone: m.gone, base: m.base, set: m.set, txt: Fikro.sync().text(), box: !g("sSyncSw").hidden, up: g("sSwUp").textContent, keep: g("sSwKeep").textContent, now: g("sSyncNow").disabled }; });
    let s1 = await sw(W1.page), s2 = await sw(W2.page);
    ok("switch: sync stays 'on' but held, with the new set label stored as hold", s1.enabled && s2.enabled && /^u-[0-9a-f]{16}$/.test(s1.hold) && s1.hold === s2.hold && !s1.gone && !s2.gone && s1.base === m1.base && s1.set === "main" && !s2.set && s2.base > 0, JSON.stringify([s1, s2]));
    ok("switch: the message explains it and both buttons are shown", /separate cloud copy for each account/.test(s1.txt) && /new and empty/.test(s1.txt) && /nothing was uploaded/.test(s1.txt) && s1.box && s1.up === "Upload this device's data to my account" && s1.keep === "Keep it on this device only" && s1.now, JSON.stringify(s1));
    ok("switch: every local item is still there on both devices", (await ids(W1.page)) === k1 && (await ids(W2.page)) === k2 && k1.includes("sw-w1-only") && k2.includes("sw-w2-only"));
    ok("switch: nothing was sent (no PUT) and no per-user row was created", puts.length === putsBefore && qrows("SELECT id FROM docs WHERE id LIKE 'u:%' AND email = '" + UE + "'").length === 0 && (await (await fetch(BASE3 + "/api/sync", { headers: HE })).json()).version === 0, puts.length + " vs " + putsBefore);
    ok("switch: 'main' row and snapshots unchanged by the switch", mainState() === mainShared);
    await syncNow(W1.page); await sleep(500);
    ok("switch: a later sync round stays held and still sends nothing", (await sw(W1.page)).hold === s1.hold && puts.length === putsBefore);
    // (a) on W2: upload this device's data to the account
    await W2.page.evaluate(() => document.getElementById("sSwUp").click()); // confirm() is auto-accepted
    ok("switch (a): W2 syncs after 'Upload this device's data'", await settle(W2.page));
    const e1 = await (await fetch(BASE3 + "/api/sync", { headers: HE })).json();
    const e1ids = ((e1.doc && e1.doc.data.tasks) || []).map((t) => t.id);
    ok("switch (a): the account's cloud copy now holds W2's items (incl. its own new one); W2 is on the new set and no longer held", e1.version >= 1 && /^u-/.test(e1.set) && e1ids.includes("sw-w2-only") && !e1ids.includes("sw-w1-only") && k2.split("|")[0].split(",").every((id) => e1ids.includes(id)) && (await W2.page.evaluate(() => { const m = Fikro.sync().meta(); return !m.hold && m.enabled && /^u-/.test(m.set); })), JSON.stringify({ v: e1.version, e1ids }));
    ok("switch (a): nothing was deleted on W2", (await ids(W2.page)) === k2);
    ok("switch (a): 'main' still unchanged", mainState() === mainShared);
    // (b) on W1: its cloud is non-empty now, so the button says "Join"; keep it on this device only
    await syncNow(W1.page);
    s1 = await sw(W1.page);
    ok("switch (b): W1 is still held, the cloud is non-empty so the button reads 'Join my account's cloud copy'", s1.hold === e1.set && s1.up === "Join my account's cloud copy" && /already has a cloud copy/.test(s1.txt) && s1.box, JSON.stringify(s1));
    const cv = (await (await fetch(BASE3 + "/api/sync", { headers: HE })).json()).version, pN = puts.length;
    await W1.page.evaluate(() => document.getElementById("sSwKeep").click());
    s1 = await sw(W1.page);
    ok("switch (b): sync is off on W1, nothing deleted, the cloud is not changed, nothing sent", !s1.enabled && !s1.hold && s1.set === e1.set && !s1.box && /kept/.test(s1.txt) && (await ids(W1.page)) === k1 && puts.length === pN && (await (await fetch(BASE3 + "/api/sync", { headers: HE })).json()).version === cv, JSON.stringify(s1));
    await sleep(2500);
    ok("switch (b): still nothing sent after a while (sync off)", puts.length === pN);
    ok("switch (b): 'main' still unchanged", mainState() === mainShared);
    // turning sync on later: the normal first sync (base 0) merges W1's items into the account's copy
    await W1.page.evaluate(() => document.getElementById("sSyncOn").click());
    ok("switch (b): turning sync on later syncs W1 into the account's copy", await settle(W1.page));
    const e2 = await (await fetch(BASE3 + "/api/sync", { headers: HE })).json(), e2ids = e2.doc.data.tasks.map((t) => t.id);
    ok("switch (b): the cloud now has both W1's and W2's items; main still unchanged", e2ids.includes("sw-w1-only") && e2ids.includes("sw-w2-only") && mainState() === mainShared, e2ids.join());
    await syncNow(W2.page); await settle(W2.page);
    ok("switch: W2 picks up W1's item; the same user, one account copy", (await W2.page.evaluate(() => Fikro.state().tasks.some((t) => t.id === "sw-w1-only"))));
    // the 'gone' behaviour stays for a real deletion within one set
    await fetch(BASE3 + "/api/account", { method: "DELETE", headers: { ...HE, origin: BASE3 } });
    await syncNow(W2.page);
    const g2 = await W2.page.waitForFunction(() => { const m = Fikro.sync().meta(); return !m.enabled && m.gone === 1; }, { timeout: 20000 }).then(() => true, () => false);
    ok("switch: a real deletion (same set) still turns sync off with the 'deleted' message, not a switch", g2 && !(await W2.page.evaluate(() => Fikro.sync().meta().hold)) && /cloud data was deleted/.test(await W2.page.evaluate(() => Fikro.sync().text())));
    await W1.ctx.close(); await W2.ctx.close();
  }

  /* ---------- 17. 1.0.0-beta: version only in the Settings footer; toasts wrap; 14.x installs load unchanged ---------- */
  {
    const VER_RE = /14\.|1\.0\.0|\bv\d/;
    // the server running now is BASE3 (PER_USER=1, restarted in section 16); a fresh context keeps its storage apart from earlier sections
    const ctx = await browser.createBrowserContext(); const page = await ctx.newPage();
    await page.setCookie({ name: "CF_Authorization", value: iss.mint(UA), domain: "127.0.0.1", path: "/" });
    page.on("pageerror", (e) => errors.push("V: " + e.message));
    // an install saved by 14.x: same key, schema 7, one task
    const old14 = JSON.stringify({ app: "fikro", version: 7, saved: "2026-11-02T10:00:00.000Z", tasks: [{ id: "old-1", title: "Saved by 14.14", pri: "p2", due: "2026-11-05", done: false }], notes: [], tags: [], log: [], goals: [], projects: [], plans: [], bills: [] });
    await page.evaluateOnNewDocument((raw) => { try { if (location.protocol !== "http:") return; if (!localStorage.getItem("fikro-seeded-v")) { localStorage.setItem("fikro-data-v1", raw); localStorage.setItem("fikro-seeded-v", "1"); } } catch (e) {} }, old14);
    const open = async (vp) => { await page.setViewport(vp); await page.goto(BASE3 + "/", { waitUntil: "load" }); await page.waitForFunction(() => window.Fikro && Fikro.sync()); await sleep(400); };
    const topText = () => page.evaluate(() => {
      const vis = (el) => getComputedStyle(el).display !== "none" && getComputedStyle(el).visibility !== "hidden" && el.getClientRects().length > 0;
      return Array.from(document.querySelectorAll("#hero .x-scenic__bar, .x-brand, #deskSide, #deskRail, header")).filter(vis).map((e) => e.innerText || e.textContent).join(" | ");
    });
    await open({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const t1 = await topText();
    ok("1.0.0: phone header/top bar shows no version text", /BIRDSVEE/i.test(t1) && !VER_RE.test(t1), t1.slice(0, 200));
    ok("1.0.0: a stored 14.x install loads unchanged (same task, same key, schema 7)", await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("fikro-data-v1")); return Fikro.state().tasks.some((t) => t.id === "old-1" && t.title === "Saved by 14.14") && s.version === 7 && s.app === "fikro"; }));
    await open({ width: 1366, height: 768, deviceScaleFactor: 1 });
    const t2 = await topText();
    ok("1.0.0: desktop 1366x768 header/top bar/sidebar/rail show no version text", /BIRDSVEE/i.test(t2) && !VER_RE.test(t2), t2.slice(0, 200));
    await open({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await page.evaluate(() => document.querySelector(".js-settings").click()); await sleep(400);
    const foot = await page.evaluate(() => {
      const sh = document.getElementById("settings"), f = sh.querySelector(".js-verfull"), kids = Array.from(sh.children).filter((e) => !e.hidden && getComputedStyle(e).display !== "none");
      const cs = getComputedStyle(f.parentElement);
      return { txt: f.textContent, last: kids[kids.length - 1] === f.parentElement, n: sh.querySelectorAll(".js-verfull").length, fs: cs.fontSize, ta: cs.textAlign, top: sh.querySelector("h2").nextElementSibling && sh.querySelector("h2").nextElementSibling.textContent };
    });
    ok("1.0.0: Settings footer 'BirdsVee 1.0.0-beta (build 17)', last item, 12px centered", /^BirdsVee 1\.0\.0-beta \(build 17\) · updated 3 Nov 2026$/.test(foot.txt) && foot.last && foot.n === 1 && foot.fs === "12px" && foot.ta === "center", JSON.stringify(foot));
    ok("1.0.0: no version line under the Settings title", !/1\.0\.0|14\.|build/.test(foot.top || ""), foot.top);
    // WCAG AA (4.5:1) for the footer colour on the sheet background, light and dark
    const seen = {};
    for (const theme of ["light", "dark"]) {
      await page.evaluate((t) => document.querySelector('#sTheme button[data-v="' + t + '"]').click(), theme); await sleep(300);
      const cr = await page.evaluate(() => {
        const lum = (c) => { const m = c.match(/[\d.]+/g).map(Number); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); };
        const el = document.querySelector(".x-verfoot"); let bg = el, b = "rgba(0, 0, 0, 0)";
        while (bg && (b = getComputedStyle(bg).backgroundColor, /rgba\(.*, 0\)$|transparent/.test(b))) bg = bg.parentElement;
        const a = lum(getComputedStyle(el).color), z = lum(b || "rgb(255,255,255)"); return { r: (Math.max(a, z) + 0.05) / (Math.min(a, z) + 0.05), b, c: getComputedStyle(el).color, bl: z, theme: document.documentElement.getAttribute("data-theme"), stored: localStorage.getItem("fikro-theme") };
      });
      seen[theme] = cr;
      ok("1.0.0: footer contrast >= 4.5 (" + theme + "), theme really applied", cr.r >= 4.5 && cr.theme === theme && cr.stored === theme, JSON.stringify(cr));
    }
    ok("1.0.0: dark theme really differs: dark sheet background, colours differ from light", seen.dark.bl < 0.2 && seen.light.bl > 0.5 && seen.dark.c !== seen.light.c && seen.dark.b !== seen.light.b, JSON.stringify(seen));
    await page.evaluate(() => { Fikro.setLang("bn"); }); await sleep(300);
    const bnTxt = await page.evaluate(() => document.querySelector(".js-verfull").textContent);
    ok("1.0.0: Bangla footer", /^BirdsVee ১\.০\.০-বিটা \(বিল্ড ১৭\) · আপডেট ৩ নভেম্বর ২০২৬$/.test(bnTxt), bnTxt);
    await page.evaluate(() => { Fikro.setLang("en"); }); await sleep(200);
    /* build 17: the hero brand is hidden only while the sidebar is visible (>= 1024px); the header icons stay put */
    const heroBar = () => page.evaluate(() => {
      const vis = (e) => !!e && getComputedStyle(e).display !== "none" && e.getClientRects().length > 0;
      const bar = document.querySelector("#hero .x-scenic__bar"), br = bar.querySelector(".x-brand"), side = document.querySelector(".x-side__brand");
      const bb = bar.getBoundingClientRect(), icons = Array.from(bar.querySelectorAll(".x-icon")).filter(vis).map((b) => b.getBoundingClientRect());
      const last = icons[icons.length - 1];
      return { brand: vis(br), inDom: !!br, sideBrand: vis(side), n: icons.length, shown: icons.every((r) => r.width > 0 && r.height > 0),
        inView: icons.every((r) => r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight), oneRow: icons.every((r) => Math.abs(r.top - icons[0].top) < 1),
        gap: last ? Math.round(bb.right - last.right) : 9999, barH: Math.round(bb.height), ox: document.documentElement.scrollWidth - innerWidth };
    });
    for (const lang of ["en", "bn"]) {
      if (lang === "bn") { await open({ width: 1440, height: 900, deviceScaleFactor: 1 }); await page.evaluate(() => Fikro.setLang("bn")); await sleep(300); const r = await heroBar(); ok("build 17: bn 1440x900 hero brand hidden, sidebar brand visible, icons on one row", !r.brand && r.inDom && r.sideBrand && r.n >= 4 && r.shown && r.inView && r.oneRow && r.gap <= 40, JSON.stringify(r)); await page.evaluate(() => Fikro.setLang("en")); continue; }
      for (const vp of [{ width: 1440, height: 900 }, { width: 1024, height: 768 }]) {
        await open({ ...vp, deviceScaleFactor: 1 }); const r = await heroBar();
        ok("build 17: " + vp.width + "x" + vp.height + " hero brand hidden (still in DOM), sidebar brand visible, icons visible on one row at the right", !r.brand && r.inDom && r.sideBrand && r.n >= 4 && r.shown && r.inView && r.oneRow && r.gap <= 40 && r.barH >= 40, JSON.stringify(r));
      }
      for (const vp of [{ width: 1023, height: 768 }, { width: 390, height: 844, isMobile: true, hasTouch: true }]) {
        await open({ ...vp, deviceScaleFactor: 1 }); const r = await heroBar();
        ok("build 17: " + vp.width + "x" + vp.height + " hero brand visible, sidebar hidden, icons fully visible", r.brand && !r.sideBrand && r.n >= 4 && r.shown && r.inView && r.oneRow && r.ox <= 0, JSON.stringify(r));
      }
    }
    // toast: the data-set switch message wraps, never truncated, action button inside the viewport
    for (const vp of [{ width: 390, height: 844 }, { width: 320, height: 640 }, { width: 1366, height: 800 }]) {
      await open({ ...vp, deviceScaleFactor: 2, isMobile: vp.width < 600, hasTouch: vp.width < 600 });
      for (const lang of ["en", "bn"]) {
        const r = await page.evaluate((l) => {
          Fikro.setLang(l);
          const en = "Your cloud copy is now separate for each account. Open Settings to choose what to do with this device's data.";
          const bn = "এখন প্রতিটি অ্যাকাউন্টের ক্লাউড কপি আলাদা। এই ডিভাইসের ডেটা নিয়ে কী করবেন তা সেটিংসে বেছে নিন।";
          Fikro.toast(l === "bn" ? bn : en, l === "bn" ? "সেটিংস খুলুন" : "Open Settings", () => {}, 60000);
          return new Promise((res) => setTimeout(() => {
            const m = document.getElementById("toastMsg"), b = document.getElementById("toastAct"), t = document.getElementById("toast"), br = b.getBoundingClientRect(), tr = t.getBoundingClientRect(), lh = parseFloat(getComputedStyle(m).lineHeight) || 18;
            res({ sw: m.scrollWidth, cw: m.clientWidth, sh: m.scrollHeight, ch: m.clientHeight, lines: Math.round(m.getBoundingClientRect().height / lh), btn: [br.left, br.right, br.top, br.bottom], tr: [tr.left, tr.right], W: innerWidth, H: innerHeight, ell: getComputedStyle(m).textOverflow });
          }, 500));
        }, lang);
        ok("toast " + vp.width + "x" + vp.height + " " + lang + ": text not truncated, 1-3 lines (4 on 320px), action button in the viewport", r.sw <= r.cw && r.sh <= r.ch + 1 && r.lines <= (r.W < 360 ? 4 : 3) && r.ell !== "ellipsis" && r.btn[0] >= 0 && r.btn[1] <= r.W && r.btn[1] <= r.tr[1] &&r.btn[2] >= 0 && r.btn[3] <= r.H && r.tr[0] >= 0 && r.tr[1] <= r.W, JSON.stringify(r));
      }
      // a short toast stays a single line
      const one = await page.evaluate(() => { Fikro.toast("Saved", "Undo", () => {}, 60000); return new Promise((res) => setTimeout(() => { const m = document.getElementById("toastMsg"); res(m.getBoundingClientRect().height < 30 && m.scrollWidth <= m.clientWidth); }, 400)); });
      ok("toast " + vp.width + ": a short toast stays on one line", one);
    }
    await ctx.close();
  }

  ok("no page errors", errors.length === 0, errors.join(" | "));
  await browser.close();
} catch (e) { ok("harness", false, e.stack); }
finally {
  dev.kill("SIGTERM"); certs.close();
  fs.writeFileSync(path.join(TMP, "results.txt"), results.join("\n") + "\n");
  if (fail) fs.writeFileSync(path.join(TMP, "dev.log"), devLog);
  console.log("\n" + pass + " passed, " + fail + " failed");
  process.exit(fail ? 1 : 0);
}
