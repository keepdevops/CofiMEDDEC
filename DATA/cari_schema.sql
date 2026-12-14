CREATE TABLE IF NOT EXISTS cari_deals (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  framework TEXT NOT NULL DEFAULT 'meddicc',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS cari_answers (
  id INTEGER PRIMARY KEY,
  deal_id INTEGER NOT NULL REFERENCES cari_deals(id),
  criterion_id TEXT NOT NULL,
  answer TEXT NOT NULL,
  skipped INTEGER NOT NULL,
  follow_up TEXT,
  customer_questions TEXT NOT NULL,
  cleared INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS cari_grades (
  deal_id INTEGER NOT NULL REFERENCES cari_deals(id),
  criterion_id TEXT NOT NULL,
  level INTEGER NOT NULL CHECK (level IN (0, 1, 2)),
  quote TEXT NOT NULL,
  PRIMARY KEY (deal_id, criterion_id)
);
CREATE TABLE IF NOT EXISTS cari_closed (
  deal_id INTEGER PRIMARY KEY REFERENCES cari_deals(id),
  amount INTEGER NOT NULL CHECK (amount > 0),
  closed_at TEXT NOT NULL
);
