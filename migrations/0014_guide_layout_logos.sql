-- Orientation (portrait/landscape) and logo customization (watermark & footer) for Worship Guides
ALTER TABLE worship_guides ADD COLUMN orientation TEXT NOT NULL DEFAULT 'portrait';
ALTER TABLE worship_guides ADD COLUMN watermark_size INTEGER NOT NULL DEFAULT 75;
ALTER TABLE worship_guides ADD COLUMN footer_logo TEXT;
ALTER TABLE worship_guides ADD COLUMN footer_logo_size INTEGER NOT NULL DEFAULT 100;
