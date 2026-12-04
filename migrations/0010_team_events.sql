-- Team settings, members, group templates, event templates, events, setlists, assignments, and schedule blockouts.

CREATE TABLE IF NOT EXISTS team_settings (
  user_id    TEXT    NOT NULL PRIMARY KEY,
  name       TEXT    NOT NULL DEFAULT 'Equipo de Alabanza',
  updated_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS team_members (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    TEXT    NOT NULL,
  name       TEXT    NOT NULL,
  email      TEXT,
  role       TEXT    NOT NULL DEFAULT 'Miembro',
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS group_templates (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    TEXT    NOT NULL,
  name       TEXT    NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS group_positions (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  group_id   INTEGER NOT NULL REFERENCES group_templates(id) ON DELETE CASCADE,
  name       TEXT    NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS event_templates (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     TEXT    NOT NULL,
  name        TEXT    NOT NULL,
  config_json TEXT    NOT NULL DEFAULT '{}',
  created_at  INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     TEXT    NOT NULL,
  title       TEXT    NOT NULL,
  event_date  TEXT    NOT NULL,
  event_time  TEXT    NOT NULL DEFAULT '10:00',
  status      TEXT    NOT NULL DEFAULT 'scheduled',
  template_id INTEGER REFERENCES event_templates(id) ON DELETE SET NULL,
  notes       TEXT,
  created_at  INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
  updated_at  INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS event_setlist (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id   INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  song_id    INTEGER NOT NULL REFERENCES songs(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  song_key   TEXT,
  notes      TEXT
);

CREATE TABLE IF NOT EXISTS event_assignments (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id      INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  group_name    TEXT    NOT NULL,
  position_name TEXT    NOT NULL,
  member_id     INTEGER REFERENCES team_members(id) ON DELETE SET NULL,
  sort_order    INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS schedule_blockouts (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    TEXT    NOT NULL,
  reason     TEXT    NOT NULL,
  all_day    INTEGER NOT NULL DEFAULT 1,
  start_date TEXT    NOT NULL,
  end_date   TEXT    NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);

CREATE INDEX IF NOT EXISTS team_members_user_idx       ON team_members(user_id);
CREATE INDEX IF NOT EXISTS group_templates_user_idx    ON group_templates(user_id);
CREATE INDEX IF NOT EXISTS group_positions_group_idx   ON group_positions(group_id);
CREATE INDEX IF NOT EXISTS event_templates_user_idx    ON event_templates(user_id);
CREATE INDEX IF NOT EXISTS events_user_date_idx        ON events(user_id, event_date);
CREATE INDEX IF NOT EXISTS event_setlist_event_idx     ON event_setlist(event_id, sort_order);
CREATE INDEX IF NOT EXISTS event_assignments_event_idx ON event_assignments(event_id, sort_order);
CREATE INDEX IF NOT EXISTS schedule_blockouts_user_idx ON schedule_blockouts(user_id, start_date);
