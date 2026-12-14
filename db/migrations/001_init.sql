-- Clubs tracked by the site. Rows are synced from src/config/clubs.ts.
CREATE TABLE IF NOT EXISTS clubs (
  slug             TEXT PRIMARY KEY,
  name             TEXT NOT NULL,
  short_name       TEXT NOT NULL,
  state            CHAR(2) NOT NULL,
  division         CHAR(1) NOT NULL CHECK (division IN ('A', 'B')),
  season           INTEGER NOT NULL,
  api_football_id  INTEGER UNIQUE,
  logo_url         TEXT,
  last_collected_at TIMESTAMPTZ,
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One row per player move. A move between two tracked clubs is stored once.
CREATE TABLE IF NOT EXISTS transfers (
  id               BIGSERIAL PRIMARY KEY,
  source           TEXT NOT NULL,             -- e.g. 'api-football'
  player_ext_id    INTEGER NOT NULL,          -- player id at the source
  player_name      TEXT NOT NULL,
  transfer_date    DATE NOT NULL,
  kind             TEXT NOT NULL CHECK (kind IN ('fee', 'free', 'loan', 'loan_return', 'unknown')),
  fee_text         TEXT,                      -- raw fee label, e.g. '€ 2.5M'
  from_ext_id      INTEGER,
  from_name        TEXT,
  from_logo        TEXT,
  to_ext_id        INTEGER,
  to_name          TEXT,
  to_logo          TEXT,
  first_seen_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE NULLS NOT DISTINCT (source, player_ext_id, transfer_date, from_ext_id, to_ext_id)
);

CREATE INDEX IF NOT EXISTS transfers_to_idx   ON transfers (to_ext_id, transfer_date DESC);
CREATE INDEX IF NOT EXISTS transfers_from_idx ON transfers (from_ext_id, transfer_date DESC);
CREATE INDEX IF NOT EXISTS transfers_seen_idx ON transfers (first_seen_at DESC);

-- Log of collector runs, shown on the site as "last update".
CREATE TABLE IF NOT EXISTS collector_runs (
  id               BIGSERIAL PRIMARY KEY,
  source           TEXT NOT NULL,
  started_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at      TIMESTAMPTZ,
  status           TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'ok', 'partial', 'failed')),
  requests_used    INTEGER NOT NULL DEFAULT 0,
  new_transfers    INTEGER NOT NULL DEFAULT 0,
  message          TEXT
);
