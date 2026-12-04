-- Stores structured song blocks (sections) and their ordered sequence (arrangement).
-- Both columns are nullable so existing songs transparently parse from `body` on demand.
ALTER TABLE songs ADD COLUMN sections_json TEXT;
ALTER TABLE songs ADD COLUMN arrangement_json TEXT;
