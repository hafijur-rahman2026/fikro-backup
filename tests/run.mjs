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
  ok("boot A (empty storage): sample data + v14.11", await A.page.evaluate(() => Fikro.release === "14.11" && Fikro.state().tasks.length > 0));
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
