-- Where the player plays, set by hand in the admin panel when it is known.
-- The values match PLAYER_POSITIONS in src/modules/players/domain/player-position.ts.
ALTER TABLE transfers ADD COLUMN IF NOT EXISTS player_position TEXT
  CONSTRAINT transfers_player_position_check CHECK (player_position IN (
    'goalkeeper', 'right_back', 'centre_back', 'left_back',
    'defensive_midfielder', 'central_midfielder', 'attacking_midfielder',
    'right_winger', 'left_winger', 'striker'
  ));
