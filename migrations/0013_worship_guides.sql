-- Worship Guides ("Guía de Dirección de Culto")
CREATE TABLE IF NOT EXISTS worship_guides (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'GUÍA DE DIRECCIÓN DE CULTO',
  church_name TEXT NOT NULL DEFAULT 'Iglesia Cristiana Evangélica',
  service_date TEXT NOT NULL,
  include_chords INTEGER NOT NULL DEFAULT 0,
  watermark_enabled INTEGER NOT NULL DEFAULT 1,
  watermark_logo TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_worship_guides_user_date
  ON worship_guides (user_id, service_date DESC);

CREATE TABLE IF NOT EXISTS worship_guide_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  guide_id INTEGER NOT NULL REFERENCES worship_guides(id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 0,
  type TEXT NOT NULL,
  moment_label TEXT,
  responsible TEXT,
  detail TEXT,
  notes TEXT,
  verse_text TEXT,
  verse_ref TEXT,
  reflection_text TEXT,
  prayer_items TEXT,
  announcement_items TEXT,
  song_id INTEGER REFERENCES songs(id) ON DELETE SET NULL,
  song_key TEXT,
  lyrics_override TEXT
);

CREATE INDEX IF NOT EXISTS idx_worship_guide_items_guide_pos
  ON worship_guide_items (guide_id, position ASC);
