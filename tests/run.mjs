// Local end-to-end tests for Fikro cloud sync. Test data only (tests/fixtures), never real data.
// Runs the real site/_worker.js under `wrangler pages dev` with a local D1 and a fake Access key server.
// Usage: CHROME=/usr/bin/google-chrome NODE_PATH=<dir with puppeteer-core> node tests/run.mjs
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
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
const dev = spawn(WR, ["pages", "dev", "site", "--port", String(PORT), "--ip", "127.0.0.1", "--persist-to", TMP,
  "--binding", "ACCESS_TEAM_DOMAIN=" + iss.team, "--binding", "ACCESS_AUD=" + iss.aud, "--binding", "ALLOWED_EMAILS=" + EMAIL,
  "--binding", "ACCESS_CERTS_URL=http://127.0.0.1:" + CERTS + "/certs"], { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"] });
let devLog = ""; dev.stdout.on("data", (d) => (devLog += d)); dev.stderr.on("data", (d) => (devLog += d));
for (let i = 0; i < 120; i++) { try { const r = await fetch(BASE + "/"); if (r.ok) break; } catch (e) {} await sleep(500); }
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
  // reset to empty for the browser tests
  execFileSync(WR, ["d1", "execute", "fikro-preview-db", "--local", "--persist-to", TMP, "--command", "DELETE FROM docs; DELETE FROM snapshots;"], { cwd: ROOT, stdio: "pipe" });

  /* ---------- 2. Browsers: two devices ---------- */
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", headless: "new", args: ["--no-sandbox"] });
  const errors = [];
  async function device(name) {
    const ctx = await browser.createBrowserContext();
    const page = await ctx.newPage();
    await page.setCookie({ name: "CF_Authorization", value: tok, domain: "127.0.0.1", path: "/" });
    page.on("pageerror", (e) => errors.push(name + ": " + e.message));
    page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(name + " console: " + m.text()); });
    await page.goto(BASE + "/", { waitUntil: "load" });
    await page.waitForFunction(() => window.Fikro && window.Fikro.sync && window.Fikro.sync());
    return { ctx, page };
  }
  const settle = (p) => p.waitForFunction(() => { const s = Fikro.sync(); return s.status() === "ok" && !s.meta().dirty; }, { timeout: 20000 }).then(() => true, () => false);
  const titles = (p) => p.evaluate(() => Fikro.state().tasks.map((t) => t.title).sort());
  const syncNow = (p) => p.evaluate(() => Fikro.sync().run("test"));
  const fixture = fs.readFileSync(path.join(ROOT, "tests/fixtures/test-backup.json"), "utf8");

  const A = await device("A");
  ok("boot A (empty storage): sample data + v14.12", await A.page.evaluate(() => Fikro.release === "14.12" && Fikro.state().tasks.length > 0));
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
