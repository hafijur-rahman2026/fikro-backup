// Builds one self-contained script for the Cloudflare connector's `execute` sandbox that uploads site/
// to a Pages project by Direct Upload (same steps as `wrangler pages deploy`), then creates a deployment.
// Usage: BLAKE3=<path to blake3-wasm> node tools/make-deploy-call.mjs <project> <branch> > /tmp/deploy-call.js
// Files are embedded gzip+base64; no secrets are embedded (the sandbox already holds the connection).
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { hash } = require(process.env.BLAKE3 || "blake3-wasm");
const [project = "fikro-preview", branch = "main"] = process.argv.slice(2);
const SITE = process.env.SITE_DIR ? path.resolve(process.env.SITE_DIR) : path.resolve(path.dirname(new URL(import.meta.url).pathname), "../site");
const TYPES = { html: "text/html", css: "text/css", js: "application/javascript", json: "application/json", webmanifest: "application/manifest+json", png: "image/png", svg: "image/svg+xml", webp: "image/webp", woff2: "font/woff2", txt: "text/plain" };
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const files = [], special = {};
for (const f of walk(SITE)) {
  const rel = "/" + path.relative(SITE, f).split(path.sep).join("/");
  const buf = fs.readFileSync(f);
  if (rel === "/_worker.js" || rel === "/_headers" || rel === "/_redirects" || rel === "/_routes.json") { special[rel.slice(1)] = buf.toString("utf8"); continue; }
  const ext = path.extname(f).slice(1), b64 = buf.toString("base64");
  const h = hash(b64 + ext).toString("hex").slice(0, 32);
  files.push({ p: rel, h, t: TYPES[ext] || "application/octet-stream", z: zlib.gzipSync(buf, { level: 9 }).toString("base64") });
}
const code = `async () => {
  const PROJECT = ${JSON.stringify(project)}, BRANCH = ${JSON.stringify(branch)};
  const FILES = ${JSON.stringify(files)};
  const SPECIAL = ${JSON.stringify(special)};
  const gunzipB64 = async (z) => { const bin = Uint8Array.from(atob(z), (c) => c.charCodeAt(0)); const s = new Blob([bin]).stream().pipeThrough(new DecompressionStream("gzip")); const u = new Uint8Array(await new Response(s).arrayBuffer()); let out = ""; for (let i = 0; i < u.length; i += 0x8000) out += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(out); };
  const tok = (await cloudflare.request({ method: "GET", path: \`/accounts/\${accountId}/pages/projects/\${PROJECT}/upload-token\` })).result.jwt;
  const api = async (p, body) => { const r = await fetch("https://api.cloudflare.com/client/v4" + p, { method: "POST", headers: { authorization: "Bearer " + tok, "content-type": "application/json" }, body: JSON.stringify(body) }); const j = await r.json(); if (!j.success) throw new Error(p + " " + r.status + " " + JSON.stringify(j.errors)); return j.result; };
  const hashes = FILES.map((f) => f.h);
  const missing = await api("/pages/assets/check-missing", { hashes });
  const need = FILES.filter((f) => missing.includes(f.h));
  for (let i = 0; i < need.length; i += 8) {
    const batch = [];
    for (const f of need.slice(i, i + 8)) batch.push({ key: f.h, value: await gunzipB64(f.z), metadata: { contentType: f.t }, base64: true });
    await api("/pages/assets/upload", batch);
  }
  await api("/pages/assets/upsert-hashes", { hashes });
  const manifest = {}; FILES.forEach((f) => { manifest[f.p] = f.h; });
  const form = new FormData();
  form.append("manifest", JSON.stringify(manifest));
  form.append("branch", BRANCH);
  if (SPECIAL["_headers"]) form.append("_headers", new File([SPECIAL["_headers"]], "_headers"));
  if (SPECIAL["_worker.js"]) form.append("_worker.js", new File([SPECIAL["_worker.js"]], "_worker.js", { type: "application/javascript+module" }));
  const d = await cloudflare.request({ method: "POST", path: \`/accounts/\${accountId}/pages/projects/\${PROJECT}/deployments\`, body: form });
  return { id: d.result.id, url: d.result.url, env: d.result.environment, stage: d.result.latest_stage, uploaded: need.length, files: FILES.length };
}`;
process.stdout.write(code);
