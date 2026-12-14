import type { Pool } from "pg";
import type { ClubConfig } from "../config/clubs";
import type { TransferRecord } from "./types";

export interface ClubRow {
  slug: string;
  api_football_id: number | null;
  last_collected_at: Date | null;
}

/** Inserts or updates tracked clubs from the config. A pinned API id in the config wins. */
export async function syncClubs(pool: Pool, clubs: ClubConfig[], season: number): Promise<void> {
  for (const c of clubs) {
    await pool.query(
      `INSERT INTO clubs (slug, name, short_name, state, division, season, api_football_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (slug) DO UPDATE SET
         name = EXCLUDED.name, short_name = EXCLUDED.short_name, state = EXCLUDED.state,
         division = EXCLUDED.division, season = EXCLUDED.season,
         api_football_id = COALESCE(EXCLUDED.api_football_id, clubs.api_football_id),
         updated_at = now()`,
      [c.slug, c.name, c.shortName, c.state, c.division, season, c.apiFootballId ?? null],
    );
  }
  // Clubs no longer in the config (e.g. relegated to Série C) are removed.
  await pool.query("DELETE FROM clubs WHERE NOT (slug = ANY($1))", [clubs.map((c) => c.slug)]);
}

export async function listClubs(pool: Pool): Promise<ClubRow[]> {
  const { rows } = await pool.query<ClubRow>(
    "SELECT slug, api_football_id, last_collected_at FROM clubs ORDER BY last_collected_at NULLS FIRST, slug",
  );
  return rows;
}

export async function setClubApiId(pool: Pool, slug: string, id: number, logo: string | null) {
  await pool.query("UPDATE clubs SET api_football_id = $2, logo_url = $3, updated_at = now() WHERE slug = $1", [
    slug,
    id,
    logo,
  ]);
}

export async function markCollected(pool: Pool, slug: string) {
  await pool.query("UPDATE clubs SET last_collected_at = now() WHERE slug = $1", [slug]);
}

/** Upserts records and returns how many were new. */
export async function upsertTransfers(pool: Pool, records: TransferRecord[]): Promise<number> {
  let inserted = 0;
  for (const r of records) {
    const { rows } = await pool.query<{ inserted: boolean }>(
      `INSERT INTO transfers (source, player_ext_id, player_name, transfer_date, kind, fee_text,
         from_ext_id, from_name, from_logo, to_ext_id, to_name, to_logo)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       ON CONFLICT (source, player_ext_id, transfer_date, from_ext_id, to_ext_id) DO UPDATE SET
         player_name = EXCLUDED.player_name, kind = EXCLUDED.kind, fee_text = EXCLUDED.fee_text,
         from_name = EXCLUDED.from_name, from_logo = EXCLUDED.from_logo,
         to_name = EXCLUDED.to_name, to_logo = EXCLUDED.to_logo, last_seen_at = now()
       RETURNING (xmax = 0) AS inserted`,
      [
        r.source, r.playerExtId, r.playerName, r.date, r.kind, r.feeText,
        r.from.extId, r.from.name, r.from.logo, r.to.extId, r.to.name, r.to.logo,
      ],
    );
    if (rows[0]?.inserted) inserted++;
  }
  return inserted;
}

export async function startRun(pool: Pool, source: string): Promise<number> {
  const { rows } = await pool.query<{ id: string }>("INSERT INTO collector_runs (source) VALUES ($1) RETURNING id", [source]);
  return Number(rows[0].id);
}

export async function finishRun(
  pool: Pool,
  id: number,
  status: "ok" | "partial" | "failed",
  requestsUsed: number,
  newTransfers: number,
  message: string | null,
) {
  await pool.query(
    `UPDATE collector_runs SET finished_at = now(), status = $2, requests_used = $3, new_transfers = $4, message = $5
     WHERE id = $1`,
    [id, status, requestsUsed, newTransfers, message],
  );
}
