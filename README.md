# Fikro (private)

Master copy of Fikro, Hafijur's personal command center (tasks, notes, reminders, payments, goals, plans).
Keep this repo PRIVATE: `archive/` holds the page saved from the live app and may include personal content.

| Path | What |
|---|---|
| `site/` | The app, ready for Cloudflare Pages (no build step). `index.html`, `css/`, `js/app.js`, `sw.js`, `manifest.webmanifest`, icons, fonts |
| `site/_worker.js` | Server: `/api/sync` (cloud sync, D1) behind Cloudflare Access; everything else is static files |
| `schema.sql` | D1 tables (`docs`, `snapshots`) |
| `wrangler.toml` | Local dev/test settings, and a record of the preview project's bindings |
| `tests/run.mjs` | End-to-end tests (API, two devices, offline, import/export). Test data only |
| `tools/` | One-time migration from the saved page; Cloudflare setup and deploy scripts |
| `archive/` | The v14.10 page as saved from the live site on 2 Nov 2026 (reference only) |
| `docs/DEPLOY.md` | Preview and go-live steps |

## Versions
- **14.11** (branch `cloud-sync`, 2 Nov 2026): source split out of the saved page (no Hark dependency), automatic cloud sync, new service worker and manifest.
- **14.10** (live, 13 Oct 2026): built by Hark; source only in `archive/Fikro.html`.

## Run locally
```
npm i -g wrangler@4            # or use npx
wrangler d1 execute fikro-preview-db --local --file schema.sql
wrangler pages dev site        # http://localhost:8788  (sync needs an Access token, see tests/)
```

## Tests
```
npm i puppeteer-core wrangler
PUPPETEER=$PWD/node_modules/puppeteer-core CHROME=/usr/bin/google-chrome node tests/run.mjs
```
Uses a local D1 and a fake Access key server (`tests/jwt.mjs`); nothing touches Cloudflare.
