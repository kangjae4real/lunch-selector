CREATE TABLE IF NOT EXISTS restaurants (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  category      TEXT,
  mood_tags     TEXT,
  price_range   TEXT,
  distance_min  INTEGER,
  description   TEXT,
  created_at    TEXT DEFAULT CURRENT_TIMESTAMP
);
