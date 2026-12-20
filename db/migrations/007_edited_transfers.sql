-- Moves the admin corrected. The collector no longer overwrites them, and
-- their club slugs are taken as they are instead of being looked up through
-- the source's team ids. A corrected date goes to edited_date, because
-- transfer_date is part of the key that matches the source's next report.
ALTER TABLE transfers ADD COLUMN IF NOT EXISTS edited_at TIMESTAMPTZ;
ALTER TABLE transfers ADD COLUMN IF NOT EXISTS edited_date DATE;
