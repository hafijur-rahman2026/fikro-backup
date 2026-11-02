// For the Cloudflare connector's execute sandbox (account 921fe5ddad3657bdd0e3eed267b61ad9).
// Creates ONLY new resources: D1 fikro-preview-db (+ tables), Pages project fikro-preview (no deployment yet),
// and a NEW Access app "Fikro Preview" (hafijur00@gmail.com only, One-time PIN). Never touches project "fikro"
// or its Access app. Stops if any name already exists. Needs: D1 Write, Pages Write, Access Apps and Policies Write.
async () => {
  const A = `/accounts/${accountId}`, OTP = "f7fbda2d-38dd-4099-83b9-a6e42b5ab1e3", TEAM = "hafijur00.cloudflareaccess.com";
  const EMAIL = "hafijur00@gmail.com", HOST = "fikro-preview.pages.dev";
  const dbs = (await cloudflare.request({ method: "GET", path: A + "/d1/database" })).result;
  const projects = (await cloudflare.request({ method: "GET", path: A + "/pages/projects" })).result.map((p) => p.name);
  const apps = (await cloudflare.request({ method: "GET", path: A + "/access/apps" })).result;
  if (projects.includes("fikro-preview")) throw new Error("fikro-preview project already exists, stopping");
  if (apps.some((a) => (a.self_hosted_domains || [a.domain]).some((d) => String(d).includes("fikro-preview")))) throw new Error("an Access app for fikro-preview already exists, stopping");
  let db = dbs.find((d) => d.name === "fikro-preview-db");
  if (!db) db = (await cloudflare.request({ method: "POST", path: A + "/d1/database", body: { name: "fikro-preview-db", primary_location_hint: "apac" } })).result;
  const dbId = db.uuid;
  await cloudflare.request({ method: "POST", path: A + "/d1/database/" + dbId + "/query", body: { sql: "-- Fikro cloud sync (D1). One row per data set; the app uses id = 'main'.\nCREATE TABLE IF NOT EXISTS docs (\n  id TEXT PRIMARY KEY,\n  version INTEGER NOT NULL,\n  updated_at INTEGER NOT NULL,\n  device TEXT,\n  email TEXT,\n  body BLOB NOT NULL            -- gzip of the JSON sync document\n);\n-- Daily snapshots, Asia/Dhaka days, kept 30 days (pruned by the server on write).\nCREATE TABLE IF NOT EXISTS snapshots (\n  id TEXT NOT NULL,\n  day TEXT NOT NULL,\n  version INTEGER NOT NULL,\n  created_at INTEGER NOT NULL,\n  body BLOB NOT NULL,\n  PRIMARY KEY (id, day)\n);\n" } });
  // Access first is not possible (the host must exist), so: project (empty, serves nothing) -> Access app -> deploy later.
  const env = (aud) => ({ compatibility_date: "2026-10-12", d1_databases: { DB: { id: dbId } }, env_vars: { ACCESS_TEAM_DOMAIN: { type: "plain_text", value: TEAM }, ALLOWED_EMAILS: { type: "plain_text", value: EMAIL }, ACCESS_AUD: { type: "plain_text", value: aud } } });
  await cloudflare.request({ method: "POST", path: A + "/pages/projects", body: { name: "fikro-preview", production_branch: "main", deployment_configs: { production: env("pending"), preview: env("pending") } } });
  const app = (await cloudflare.request({ method: "POST", path: A + "/access/apps", body: {
    name: "Fikro Preview", type: "self_hosted", domain: HOST,
    destinations: [{ type: "public", uri: HOST }, { type: "public", uri: "*." + HOST }],
    session_duration: "720h", allowed_idps: [OTP], auto_redirect_to_identity: true, app_launcher_visible: false,
    policies: [{ name: "Hafijur only (preview)", decision: "allow", include: [{ email: { email: EMAIL } }] }]
  } })).result;
  await cloudflare.request({ method: "PATCH", path: A + "/pages/projects/fikro-preview", body: { deployment_configs: { production: env(app.aud), preview: env(app.aud) } } });
  return { d1: { name: "fikro-preview-db", id: dbId }, pages: "fikro-preview", access: { id: app.id, name: app.name, aud: app.aud, domains: app.self_hosted_domains || [app.domain] } };
}
