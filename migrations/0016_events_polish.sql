-- Polish events: rehearsal names, reminder titles/times/templates, and setlist moments (nullable song_id).

ALTER TABLE event_rehearsals ADD COLUMN name TEXT NOT NULL DEFAULT 'Ensayo';

ALTER TABLE event_reminders ADD COLUMN title TEXT NOT NULL DEFAULT '';
ALTER TABLE event_reminders ADD COLUMN reminder_time TEXT NOT NULL DEFAULT '08:00';
ALTER TABLE event_reminders ADD COLUMN save_as_template INTEGER NOT NULL DEFAULT 0;

-- Recreate event_setlist so song_id can be NULL for moments (Bienvenida, Lectura, Oración, Ofrenda, Sermón)
CREATE TABLE IF NOT EXISTS event_setlist_v2 (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id     INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  item_type    TEXT    NOT NULL DEFAULT 'song',
  song_id      INTEGER REFERENCES songs(id) ON DELETE CASCADE,
  moment_title TEXT    NOT NULL DEFAULT '',
  sort_order   INTEGER NOT NULL DEFAULT 0,
  song_key     TEXT,
  notes        TEXT
);

INSERT INTO event_setlist_v2 (id, event_id, item_type, song_id, moment_title, sort_order, song_key, notes)
SELECT id, event_id, 'song', song_id, '', sort_order, song_key, notes
FROM event_setlist;

DROP TABLE event_setlist;
ALTER TABLE event_setlist_v2 RENAME TO event_setlist;

CREATE INDEX IF NOT EXISTS event_setlist_event_idx ON event_setlist(event_id, sort_order);
