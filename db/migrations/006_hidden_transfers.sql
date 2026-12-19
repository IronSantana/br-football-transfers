-- Moves the admin took off the site. The collector's upsert never touches
-- this column, so a hidden move stays hidden when its source reports it again.
ALTER TABLE transfers ADD COLUMN IF NOT EXISTS hidden_at TIMESTAMPTZ;
