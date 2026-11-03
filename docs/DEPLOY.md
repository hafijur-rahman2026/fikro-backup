# Fikro 14.11: cloud sync, preview and go-live

## How sync works
- Fikro still saves on the device first (offline first). On a site that has `/api/sync`, changes go up about 2 s after each save,
  and the latest copy is pulled when the app opens, when it gets focus, when the device is back online, and every 5 minutes.
- One private cloud copy in D1 (`docs` row `main`), gzip, with a version number. A write must name the version it was based on,
  or it gets 409 and the app pulls, merges and tries again.
- Merge is per item, newest change wins. Change times live in a side table on each device (`fikro-sync-v1` in localStorage),
  so item data is not altered; items without timestamps get one there (first sync uses the item's own `mod`/`updated`/`created`).
  Deletions are remembered 90 days. The built-in sample data of a brand-new device is dropped when the cloud already has data.
- Synced: tasks, notes, goals, projects, payments, lists, plans, Archive, Trash, the completion log, and name, salam, week start,
  prayer, Asr, Hijri adjustment and quick links. Not synced: note images (stay on each device), theme/background/layout, lock.
- Daily snapshot (Asia/Dhaka day) of the copy as it was before the day's first change, kept 30 days:
  `GET /api/sync/snapshots`, `GET /api/sync/snapshot?day=YYYY-MM-DD`.
- Security: the whole site is behind Cloudflare Access. `/api/*` also checks the Access JWT itself (RS256 signature against
  `https://hafijur00.cloudflareaccess.com/cdn-cgi/access/certs`, audience = the app's AUD tag, issuer, expiry) and the email
  against `ALLOWED_EMAILS`. PUT checks Origin. No secrets are stored anywhere.
- Status is shown in Settings > Backup > Cloud sync, with "Sync now" and a per-device "Sync this device" switch.

## Versioning
- User-facing version is semver (`APP_VERSION`, now `1.0.0-beta`; `1.0.0` at Play Store launch). Internal build number is `APP_BUILD` (now 15; next 16, 17, ...).
- On every release bump `APP_BUILD` in `site/js/app.js` AND `CACHE` in `site/sw.js` to `fikro-b<build>`. The new cache name is what makes installed devices fetch the update; the activate step deletes every cache that is not the current one. Do not reuse a build number.
- Older sections below say 14.13 / 14.14: those were the previous numbering (14.14 = build 14). `DATA_VERSION` (7) is the data schema, separate from both.

## Build 17: desktop header
At >= 1024px (the width where the sidebar shows) the duplicate BirdsVee brand in the Today hero bar is hidden with CSS (`display:none`, markup kept); the sidebar brand stays. Below 1024px nothing changes. CSS only, no data or API change; `CACHE` is `fikro-b17`.

## Build 16: icons
The installed (Android) icon was the old green Fikro mark because the manifest pointed at `icon-512-g.png`/`fikro-g.svg`. All icons are now the BirdsVee logo, under NEW file names (`*-bv.png`, `birdsvee.svg`, `icon-maskable-512-bv.png`) so Chrome re-fetches them. The old `icon-512-g.png` and `fikro-g.svg` now hold the new logo but are no longer referenced (the owner can delete them). `tools/make-icons.py` regenerates everything from `icon-192-g.png` (the only BirdsVee source). The installed icon only changes after Chrome updates the manifest: usually within a day, or uninstall and reinstall the app.

## 14.13: delete cloud data, per-user data (flag, OFF), legal pages
- `DELETE /api/account` (same Access/ALLOWED_EMAILS check as the other routes, Origin checked like PUT) deletes the caller's
  `docs` row and all its `snapshots`, returns `{ok:true, deleted:{docs, snapshots}}`. Without PER_USER that is the shared
  `main` set (every device of every allowed email). In the app: Settings > Backup > Cloud sync > "Delete my cloud data"
  (type DELETE). The deleting device turns its sync off; another device that then finds the cloud empty (version 0 while
  it had synced before) turns its own sync off and says so, instead of uploading everything again.
- `PER_USER` (Pages variable, default unset = OFF). OFF: exactly as before, one `main` row for all `ALLOWED_EMAILS`.
  `PER_USER=1`: each identity gets its own row `u:<Access JWT sub>` (or `u:<lowercased email>` if the token has no sub).
  The id is taken from the verified token only. The `main` row is not read, changed or deleted in this mode.
  Turning it on makes existing devices see an empty cloud. (14.13: they switched sync off. From 14.14 they hold and ask, see the 14.14 section.)
- `OWNER_EMAIL` (optional, only with `PER_USER=1`): the first call from that email while it has no row yet copies the `main`
  row and its snapshots to the owner's row once (recorded in table `owner_copy`; never repeated, also not after a delete).
  **Not enabled anywhere. Needs the owner's approval before PER_USER or OWNER_EMAIL are set.**
- Migration (additive, idempotent, safe on the live and preview D1; nothing existing changes):
  ```sql
  CREATE TABLE IF NOT EXISTS owner_copy (id TEXT PRIMARY KEY, from_id TEXT NOT NULL, at INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS docs_email ON docs (email);
  ```
  `wrangler d1 execute <db> --remote --file schema.sql` runs it (all statements are `IF NOT EXISTS`). Without the table the
  owner copy is simply skipped.
- Static pages served by the worker's asset fallback: `/privacy`, `/terms`, `/delete-account` (files `privacy.html`, `terms.html`,
  `delete-account.html`; behind Access on the preview). Linked from Settings and Help, cached by the service worker.
  Privacy/Terms carry a DRAFT line at the top until the owner approves them; the contact email is a placeholder.

## 14.14: per-user data ON for the preview, safe switch, public legal pages
- Owner decisions: sign-in with Google through Cloudflare Access (configure Google as an identity provider on the Access app; nothing
  in the app), public legal pages, support email mdhafijur.tech@gmail.com, per-user data. **Set `PER_USER=1` on the preview.
  Do not set `OWNER_EMAIL`** (the code stays, off): the shared `main` copy is copied to nobody and is never read, changed or deleted
  in per-user mode. A new user's account is seeded by their first device, which uploads the built-in example items.
- `GET /api/sync`, the PUT response and `/api/whoami` also return `set`: `"main"` (shared mode) or `"u-"` + first 16 hex of
  SHA-256 of the row id. Non-secret; the client never sends it. No schema change.
- Client safe switch: the side table (`fikro-sync-v1`) now stores `set`. A device that synced before (base > 0, no `set` = 14.11-14.13
  = "main") and then gets a different `set` is NOT treated as a deletion: sync is held (`meta.hold`, status "switched", `meta.enabled`
  unchanged); nothing is merged, uploaded, changed or deleted anywhere. Settings > Cloud sync explains it and offers
  (a) "Upload this device's data to my account" ("Join my account's cloud copy" if that copy already has data): side table reset
  like "Get the cloud copy back", then a normal first sync (nothing deleted); (b) "Keep it on this device only": side table reset,
  new label adopted, sync turned off (data kept); turning sync on later does the normal first sync. A one-time toast points to Settings.
  A real deletion within the same set still shows the 14.13 "cloud data was deleted" behaviour. Brand-new devices just adopt the label.
- Settings > Cloud sync shows "Signed in as <email>" (from `/api/whoami`, once per session, hidden if it fails).
- Legal pages (`privacy`, `terms`, `delete-account`, new `legal-index`) are self-contained (inline CSS, no images/fonts/scripts, links only
  among themselves, a mailto and #anchors), so the same four files can be published on a separate public site without sign-in
  (index = `legal-index.html`). The DRAFT line stays until the owner approves.

## Preview (new, separate from live)
Resources (all free tier, all new):
- D1 `fikro-preview-db`
- Pages project `fikro-preview` (binding `DB`; vars `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`, `ALLOWED_EMAILS=hafijur00@gmail.com`)
- Access app "Fikro Preview" on `fikro-preview.pages.dev` and `*.fikro-preview.pages.dev`, allow hafijur00@gmail.com, One-time PIN

Setup (Cloudflare connector needs D1 Write, Pages Write, Access: Apps and Policies Write):
1. Run `tools/cf-setup-preview.js` in the connector's execute sandbox (creates the three resources; stops if they exist).
2. Check that `https://fikro-preview.pages.dev/` redirects to `hafijur00.cloudflareaccess.com` (before any deploy).
3. `node tools/make-deploy-call.mjs fikro-preview main > /tmp/deploy-call.js` and run it in the execute sandbox
   (Direct Upload, same as `wrangler pages deploy site`). Or with wrangler: `wrangler pages deploy site --project-name fikro-preview`.
4. Unauthenticated `curl -I https://fikro-preview.pages.dev/` and `/api/sync` must give 302 to the Access login.

## Go live (only after Hafijur tests the preview and says OK)
1. Back up first: in the live app (v14.10) on every device, Settings > Backup > Export .json. Keep the files.
2. Make a new D1 for live (`fikro-db`) with `schema.sql`. Do not reuse the preview data.
3. In the live Pages project `fikro`: add binding `DB` -> `fikro-db`, and vars `ACCESS_TEAM_DOMAIN=hafijur00.cloudflareaccess.com`,
   `ACCESS_AUD=<AUD of the existing "Fikro" Access app>`, `ALLOWED_EMAILS=hafijur.scm@gmail.com,hafijur00@gmail.com,hafijur.rahman999@gmail.com`.
   The existing Access app stays as it is.
4. Deploy `site/` to project `fikro` (this replaces deployment 479c8371; it stays in the deployment list for rollback).
5. Move device data: open Fikro on the device with the most data first, wait for "Synced just now" in Settings > Backup.
   Then open it on each other device; each one uploads its own items and receives the rest (merge, nothing is replaced).
   Check the counts on every device. If anything looks wrong, import the step-1 export (Merge).
6. Rollback: Pages > fikro > Deployments > 479c8371 > Rollback. Device data stays on each device either way.

## Old Pages Function (v14.10)
The live deployment 479c8371 has `uses_functions: true`, but Cloudflare's API does not return Pages Function code
(the script endpoints return 404) and the build log only says "Success". The front-end makes no `fetch()`/`/api` calls,
so it was not used for data; most likely headers or middleware from Hark. 14.11 does not need it.

## Preview as created (2 Nov 2026, ~10:30 PM Asia/Dhaka)
- D1 `fikro-preview-db`: 4db9243c-0f11-4974-9a7a-b0d42a84eec3 (apac), tables `docs`, `snapshots`
- Pages project `fikro-preview`: https://fikro-preview.pages.dev, deployments 4608e212 (placeholder used for the Access check) and c8b58078 (14.11)
- Access app "Fikro Preview": d9cd0db7-2bf6-4139-83d4-4a88340dbd65, AUD b05dbe9d…2789, policy "Hafijur only (preview)" = hafijur00@gmail.com, One-time PIN, 30-day session
- Scripts were run locally with `tools/cf-run.mjs <script>` using a custom API token in env `CLOUDFLARE_API_TOKEN_FIKRO` (D1 Edit, Pages Edit, Access Apps and Policies Edit). The token is not stored in the repo.
- Unauthenticated check: `/`, `/api/sync`, `/api/sync/snapshots`, `/js/app.js`, `/sw.js` on both the project and deployment hostnames return 302 to hafijur00.cloudflareaccess.com.
