-- Fikro cloud sync (D1). One row per data set; the app uses id = 'main'.
CREATE TABLE IF NOT EXISTS docs (
  id TEXT PRIMARY KEY,
  version INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  device TEXT,
  email TEXT,
  body BLOB NOT NULL            -- gzip of the JSON sync document
);
-- Daily snapshots, Asia/Dhaka days, kept 30 days (pruned by the server on write).
CREATE TABLE IF NOT EXISTS snapshots (
  id TEXT NOT NULL,
  day TEXT NOT NULL,
  version INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  body BLOB NOT NULL,
  PRIMARY KEY (id, day)
);
-- 14.13 (F01) migration, additive and safe to run again: needed only for the optional one-time owner copy
-- (PER_USER = "1" with OWNER_EMAIL). Records that the "main" data set was copied to the owner's row, so it happens once.
-- With PER_USER = "1" rows use id = 'u:<Access sub or lowercased email>'; the docs/snapshots tables need no change.
CREATE TABLE IF NOT EXISTS owner_copy (
  id TEXT PRIMARY KEY,           -- the owner's row id ('u:...')
  from_id TEXT NOT NULL,         -- 'main'
  at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS docs_email ON docs (email);
