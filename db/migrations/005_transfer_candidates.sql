-- Possible moves found in club news, waiting for an admin's review.
CREATE TABLE IF NOT EXISTS transfer_candidates (
  id                     BIGSERIAL PRIMARY KEY,
  club_slug              TEXT NOT NULL,
  direction              TEXT NOT NULL CHECK (direction IN ('arrival', 'departure')),
  headline               TEXT NOT NULL,
  source_url             TEXT UNIQUE,
  published_at           TIMESTAMPTZ,
  suggested_player_name  TEXT,
  status                 TEXT NOT NULL DEFAULT 'detected' CHECK (status IN ('detected', 'confirmed', 'rejected')),
  detected_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at            TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS transfer_candidates_pending_idx ON transfer_candidates (detected_at DESC) WHERE status = 'detected';
