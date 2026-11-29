CREATE TABLE IF NOT EXISTS shop_auth (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  staff TEXT NOT NULL,
  owner TEXT NOT NULL,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  generation TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS shop_sessions (
  token TEXT PRIMARY KEY,
  role TEXT NOT NULL,
  generation TEXT NOT NULL,
  expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS shop_attempts (
  scope TEXT PRIMARY KEY,
  start INTEGER NOT NULL,
  attempts INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS shop_records (
  bucket TEXT NOT NULL,
  id TEXT NOT NULL,
  value TEXT,
  version TEXT NOT NULL,
  PRIMARY KEY (bucket, id)
);
CREATE TABLE IF NOT EXISTS shop_revision (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  revision TEXT NOT NULL
);
INSERT OR IGNORE INTO shop_revision VALUES (1, 'initial');
