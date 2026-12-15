-- Transfermarkt profile id of the player, set by hand when it is known.
ALTER TABLE transfers ADD COLUMN IF NOT EXISTS player_transfermarkt_id INTEGER;
