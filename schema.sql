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
