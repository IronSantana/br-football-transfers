-- Curated moves name tracked clubs by slug instead of by a source's team id,
-- and keep a link to the club's announcement.
ALTER TABLE transfers ADD COLUMN IF NOT EXISTS from_club_slug TEXT REFERENCES clubs (slug) ON DELETE SET NULL;
ALTER TABLE transfers ADD COLUMN IF NOT EXISTS to_club_slug TEXT REFERENCES clubs (slug) ON DELETE SET NULL;
ALTER TABLE transfers ADD COLUMN IF NOT EXISTS source_url TEXT;

CREATE INDEX IF NOT EXISTS transfers_to_slug_idx   ON transfers (to_club_slug, transfer_date DESC);
CREATE INDEX IF NOT EXISTS transfers_from_slug_idx ON transfers (from_club_slug, transfer_date DESC);
