-- LINE friends who follow artists, and which exhibitions each has already been told about.
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,                -- LINE user id
  active INTEGER NOT NULL DEFAULT 1,  -- 0 after they block the account
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS follows (
  user_id TEXT NOT NULL,
  artist TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, artist)
);
CREATE INDEX IF NOT EXISTS follows_by_artist ON follows (artist);
CREATE TABLE IF NOT EXISTS notified (
  user_id TEXT NOT NULL,
  exhibition_id TEXT NOT NULL,
  sent_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, exhibition_id)
);
-- Saved search conditions (a query string of src/filter.mjs): new exhibitions that match are sent like followed artists.
CREATE TABLE IF NOT EXISTS searches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  query TEXT NOT NULL,
  label TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, query)
);
-- Venues people asked us to add (from /request/). The build workflow files them as a GitHub issue, then marks them reported.
CREATE TABLE IF NOT EXISTS venue_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  url TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  sender TEXT NOT NULL DEFAULT '',  -- hashed IP + day, only to limit how many one person can send
  reported INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
-- How often the LINE buttons are pressed, per day, button and page. No user data: just counts.
CREATE TABLE IF NOT EXISTS clicks (
  day TEXT NOT NULL,
  kind TEXT NOT NULL,
  page TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, kind, page)
);
-- Visitors' impressions of an exhibition. Checked by Claude before they show (status ok); reported ones are hidden.
CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  exhibition_id TEXT NOT NULL,
  name TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',  -- ok / rejected / hidden (reported) / pending (not checked yet)
  reason TEXT NOT NULL DEFAULT '',
  sender TEXT NOT NULL DEFAULT '',          -- hashed IP + day, only to limit posts per person
  reports INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS comments_by_exhibition ON comments (exhibition_id, status);
-- Extra details of a comment: the exhibition's title and venue (for the top page) and an optional photo (JPEG, metadata removed).
CREATE TABLE IF NOT EXISTS comment_info (
  comment_id INTEGER PRIMARY KEY,
  title TEXT NOT NULL DEFAULT '',
  venue TEXT NOT NULL DEFAULT '',
  image BLOB,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
-- Small settings the site keeps between requests, e.g. the X (Twitter) login used for the weekly post.
CREATE TABLE IF NOT EXISTS kv (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
