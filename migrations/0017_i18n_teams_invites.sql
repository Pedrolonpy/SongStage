-- App language settings, teams (onboarding), and shareable team invite links.

CREATE TABLE IF NOT EXISTS app_settings (
  user_id    TEXT    NOT NULL PRIMARY KEY,
  language   TEXT    NOT NULL DEFAULT 'es',
  updated_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS teams (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     TEXT    NOT NULL,
  name        TEXT    NOT NULL,
  church_name TEXT    NOT NULL DEFAULT '',
  language    TEXT    NOT NULL DEFAULT 'es',
  created_at  INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS team_invites (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  team_id    INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  user_id    TEXT    NOT NULL,
  token      TEXT    NOT NULL UNIQUE,
  role       TEXT    NOT NULL DEFAULT 'member',
  expires_at INTEGER,
  max_uses   INTEGER,
  uses_count INTEGER NOT NULL DEFAULT 0,
  active     INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);

CREATE INDEX IF NOT EXISTS teams_user_idx        ON teams(user_id);
CREATE INDEX IF NOT EXISTS team_invites_team_idx ON team_invites(team_id);
CREATE INDEX IF NOT EXISTS team_invites_tok_idx  ON team_invites(token);
