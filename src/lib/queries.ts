import "server-only";
import { connection } from "next/server";
import type { Division } from "@/config/clubs";
import type { TransferKind } from "@/collector/types";
import { query } from "./db";

export interface TransferRow {
  id: string;
  player_ext_id: number;
  player_name: string;
  transfer_date: string;
  kind: TransferKind;
  fee_text: string | null;
  from_name: string | null;
  from_logo: string | null;
  from_slug: string | null;
  to_name: string | null;
  to_logo: string | null;
  to_slug: string | null;
  first_seen_at: Date;
}

const SELECT_TRANSFER = `
  SELECT t.id, t.player_ext_id, t.player_name, to_char(t.transfer_date, 'YYYY-MM-DD') AS transfer_date,
         t.kind, t.fee_text,
         COALESCE(cf.short_name, t.from_name) AS from_name, COALESCE(cf.logo_url, t.from_logo) AS from_logo, cf.slug AS from_slug,
         COALESCE(ct.short_name, t.to_name) AS to_name, COALESCE(ct.logo_url, t.to_logo) AS to_logo, ct.slug AS to_slug, t.first_seen_at
  FROM transfers t
  LEFT JOIN clubs cf ON cf.api_football_id = t.from_ext_id
  LEFT JOIN clubs ct ON ct.api_football_id = t.to_ext_id`;

/** Most recent moves involving any tracked club, optionally limited to one division. */
export async function getLatestTransfers(limit: number, division?: Division): Promise<TransferRow[]> {
  await connection();
  return query<TransferRow>(
    `${SELECT_TRANSFER}
     WHERE (ct.slug IS NOT NULL OR cf.slug IS NOT NULL)
       AND ($2::char IS NULL OR ct.division = $2 OR cf.division = $2)
     ORDER BY t.transfer_date DESC, t.first_seen_at DESC
     LIMIT $1`,
    [limit, division ?? null],
  );
}

export async function getClubTransfers(slug: string): Promise<{ arrivals: TransferRow[]; departures: TransferRow[] }> {
  await connection();
  const rows = await query<TransferRow>(
    `${SELECT_TRANSFER}
     WHERE ct.slug = $1 OR cf.slug = $1
     ORDER BY t.transfer_date DESC, t.first_seen_at DESC`,
    [slug],
  );
  return {
    arrivals: rows.filter((r) => r.to_slug === slug),
    departures: rows.filter((r) => r.from_slug === slug),
  };
}

export interface ClubSummary {
  slug: string;
  logo_url: string | null;
  arrivals: number;
  departures: number;
}

export async function getDivisionSummary(division: Division): Promise<Map<string, ClubSummary>> {
  await connection();
  const rows = await query<ClubSummary>(
    `SELECT c.slug, c.logo_url,
            (SELECT count(*)::int FROM transfers t WHERE t.to_ext_id = c.api_football_id) AS arrivals,
            (SELECT count(*)::int FROM transfers t WHERE t.from_ext_id = c.api_football_id) AS departures
     FROM clubs c WHERE c.division = $1`,
    [division],
  );
  return new Map(rows.map((r) => [r.slug, r]));
}

export async function getClubLogo(slug: string): Promise<string | null> {
  await connection();
  const rows = await query<{ logo_url: string | null }>("SELECT logo_url FROM clubs WHERE slug = $1", [slug]);
  return rows[0]?.logo_url ?? null;
}

export interface RunRow {
  finished_at: Date | null;
  status: string;
  new_transfers: number;
}

export async function getLastRun(): Promise<RunRow | null> {
  await connection();
  const rows = await query<RunRow>(
    `SELECT finished_at, status, new_transfers FROM collector_runs
     WHERE status IN ('ok', 'partial') ORDER BY finished_at DESC NULLS LAST LIMIT 1`,
  );
  return rows[0] ?? null;
}
