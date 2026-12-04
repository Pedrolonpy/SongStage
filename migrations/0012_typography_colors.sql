-- Global appearance defaults (font family, lyric/chord colors for screen & PDF)
ALTER TABLE team_settings ADD COLUMN appearance_json TEXT;

-- Per-song appearance overrides (nullable; inherits global defaults when null)
ALTER TABLE songs ADD COLUMN appearance_json TEXT;
