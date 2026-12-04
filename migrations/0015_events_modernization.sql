-- Modernize events: location, cover_image, guide_id, assignment response_status, rehearsals, and reminders.

ALTER TABLE events ADD COLUMN location TEXT NOT NULL DEFAULT '';
ALTER TABLE events ADD COLUMN cover_image TEXT;
ALTER TABLE events ADD COLUMN guide_id INTEGER REFERENCES worship_guides(id) ON DELETE SET NULL;

ALTER TABLE event_assignments ADD COLUMN response_status TEXT NOT NULL DEFAULT 'confirmed';

CREATE TABLE IF NOT EXISTS event_rehearsals (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id       INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  rehearsal_date TEXT    NOT NULL DEFAULT '',
  rehearsal_time TEXT    NOT NULL DEFAULT '',
  location       TEXT    NOT NULL DEFAULT '',
  notes          TEXT    NOT NULL DEFAULT '',
  sort_order     INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS event_reminders (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id     INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  timing_label TEXT    NOT NULL DEFAULT '1 día antes',
  message      TEXT    NOT NULL DEFAULT '',
  sort_order   INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS event_rehearsals_event_idx ON event_rehearsals(event_id, sort_order);
CREATE INDEX IF NOT EXISTS event_reminders_event_idx  ON event_reminders(event_id, sort_order);
