import type { Pool } from "pg";
import type {
  ClubTransferCounts,
  TransferListItem,
  TransferRepository,
} from "@/modules/transfers/application/ports/transfer-repository";
import type { ModeratedTransfer, TransferModeration } from "@/modules/transfers/application/ports/transfer-moderation";
import type { PlayerPosition } from "@/modules/players/domain/player-position";
import type { Division } from "@/modules/clubs/domain/club";
import type { TransferEdit } from "@/modules/transfers/domain/transfer-edit";
import { CURATED_SOURCE, type Transfer, type TransferKind } from "@/modules/transfers/domain/transfer";

interface ListRow {
  id: string;
  player_name: string;
  player_transfermarkt_id: number | null;
  player_position: PlayerPosition | null;
  transfer_date: string;
  kind: TransferKind;
  fee_text: string | null;
  source_url: string | null;
  from_name: string | null;
  from_logo: string | null;
  from_slug: string | null;
  to_name: string | null;
  to_logo: string | null;
  to_slug: string | null;
}

interface ModeratedRow extends ListRow {
  source: string;
  hidden: boolean;
}

// Each side is matched to a tracked club by its slug (curated or edited moves)
// or through its id at the same source. A move confirmed by hand hides the same move
// reported by another source, so it is not listed twice; it does so even
// when the admin hid it. `listed` is what the admin reviews; `visible`
// leaves out the moves the admin hid.
const LISTED = `
  WITH resolved AS (
    SELECT t.*, COALESCE(t.edited_date, t.transfer_date) AS move_date,
           CASE WHEN t.edited_at IS NOT NULL THEN t.from_club_slug ELSE COALESCE(t.from_club_slug, ef.club_slug) END AS from_slug,
           CASE WHEN t.edited_at IS NOT NULL THEN t.to_club_slug ELSE COALESCE(t.to_club_slug, et.club_slug) END AS to_slug
    FROM transfers t
    LEFT JOIN club_external_ids ef ON ef.source = t.source AND ef.external_id = t.from_ext_id
    LEFT JOIN club_external_ids et ON et.source = t.source AND et.external_id = t.to_ext_id
  ),
  listed AS (
    SELECT r.* FROM resolved r
    WHERE r.source = '${CURATED_SOURCE}' OR NOT EXISTS (
      SELECT 1 FROM resolved c
      WHERE c.source = '${CURATED_SOURCE}' AND lower(c.player_name) = lower(r.player_name)
        AND c.from_slug IS NOT DISTINCT FROM r.from_slug AND c.to_slug IS NOT DISTINCT FROM r.to_slug
    )
  )`;

const VISIBLE = `${LISTED},
  visible AS (SELECT * FROM listed WHERE hidden_at IS NULL)`;

const COLUMNS = `t.id::text, t.player_name, t.player_transfermarkt_id, t.player_position, to_char(t.move_date, 'YYYY-MM-DD') AS transfer_date,
         t.kind, t.fee_text, t.source_url,
         COALESCE(cf.short_name, t.from_name) AS from_name, COALESCE(cf.logo_url, t.from_logo) AS from_logo, cf.slug AS from_slug,
         COALESCE(ct.short_name, t.to_name) AS to_name, COALESCE(ct.logo_url, t.to_logo) AS to_logo, ct.slug AS to_slug`;

const JOIN_CLUBS = `LEFT JOIN clubs cf ON cf.slug = t.from_slug
  LEFT JOIN clubs ct ON ct.slug = t.to_slug`;

const SELECT_LIST = `${VISIBLE}
  SELECT ${COLUMNS}
  FROM visible t
  ${JOIN_CLUBS}`;

const toItem = (r: ListRow): TransferListItem => ({
  id: r.id,
  playerName: r.player_name,
  playerTransfermarktId: r.player_transfermarkt_id,
  playerPosition: r.player_position,
  date: r.transfer_date,
  kind: r.kind,
  feeText: r.fee_text,
  sourceUrl: r.source_url,
  from: { name: r.from_name, logoUrl: r.from_logo, clubSlug: r.from_slug },
  to: { name: r.to_name, logoUrl: r.to_logo, clubSlug: r.to_slug },
});

export class PgTransferRepository implements TransferRepository, TransferModeration {
  constructor(private readonly pool: Pool) {}

  async upsertMany(transfers: Transfer[]): Promise<number> {
    let inserted = 0;
    for (const t of transfers) {
      const { rows } = await this.pool.query<{ inserted: boolean }>(
        `INSERT INTO transfers (source, player_ext_id, player_name, player_transfermarkt_id, transfer_date, kind,
           fee_text, from_ext_id, from_name, from_logo, to_ext_id, to_name, to_logo, from_club_slug, to_club_slug, source_url, player_position)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
         ON CONFLICT (source, player_ext_id, transfer_date, from_ext_id, to_ext_id) DO UPDATE SET
           player_name = EXCLUDED.player_name, player_transfermarkt_id = EXCLUDED.player_transfermarkt_id, kind = EXCLUDED.kind, fee_text = EXCLUDED.fee_text,
           from_name = EXCLUDED.from_name, from_logo = EXCLUDED.from_logo,
           to_name = EXCLUDED.to_name, to_logo = EXCLUDED.to_logo,
           from_club_slug = EXCLUDED.from_club_slug, to_club_slug = EXCLUDED.to_club_slug, source_url = EXCLUDED.source_url,
           player_position = COALESCE(EXCLUDED.player_position, transfers.player_position),
           last_seen_at = now()
         WHERE transfers.edited_at IS NULL
         RETURNING (xmax = 0) AS inserted`,
        [
          t.source, t.playerExternalId, t.playerName, t.playerTransfermarktId, t.date, t.kind, t.feeText,
          t.from.externalId, t.from.name, t.from.logoUrl, t.to.externalId, t.to.name, t.to.logoUrl,
          t.from.clubSlug ?? null, t.to.clubSlug ?? null, t.sourceUrl ?? null, t.playerPosition ?? null,
        ],
      );
      if (rows[0]?.inserted) inserted++;
    }
    return inserted;
  }

  async findLatest({ limit, since, division }: { limit: number; since: string; division?: Division }): Promise<TransferListItem[]> {
    const { rows } = await this.pool.query<ListRow>(
      `${SELECT_LIST}
       WHERE (ct.slug IS NOT NULL OR cf.slug IS NOT NULL)
         AND ($2::char IS NULL OR ct.division = $2 OR cf.division = $2)
         AND t.move_date >= $3::date
       ORDER BY t.move_date DESC, t.first_seen_at DESC, t.id DESC
       LIMIT $1`,
      [limit, division ?? null, since],
    );
    return rows.map(toItem);
  }

  async findByClub(slug: string, since: string): Promise<TransferListItem[]> {
    const { rows } = await this.pool.query<ListRow>(
      `${SELECT_LIST}
       WHERE (ct.slug = $1 OR cf.slug = $1) AND t.move_date >= $2::date
       ORDER BY t.move_date DESC, t.first_seen_at DESC, t.id DESC`,
      [slug, since],
    );
    return rows.map(toItem);
  }

  async countByClub(division: Division, since: string): Promise<ClubTransferCounts[]> {
    const { rows } = await this.pool.query<{ slug: string; logo_url: string | null; arrivals: number; departures: number }>(
      `${VISIBLE}
       SELECT c.slug, c.logo_url,
              count(*) FILTER (WHERE t.to_slug = c.slug)::int AS arrivals,
              count(*) FILTER (WHERE t.from_slug = c.slug)::int AS departures
       FROM clubs c
       LEFT JOIN visible t ON (t.to_slug = c.slug OR t.from_slug = c.slug) AND t.move_date >= $2::date
       WHERE c.division = $1
       GROUP BY c.slug, c.logo_url`,
      [division, since],
    );
    return rows.map((r) => ({ slug: r.slug, logoUrl: r.logo_url, arrivals: r.arrivals, departures: r.departures }));
  }

  async listForReview({ since, clubSlug }: { since: string; clubSlug?: string }): Promise<ModeratedTransfer[]> {
    const { rows } = await this.pool.query<ModeratedRow>(
      `${LISTED}
       SELECT ${COLUMNS}, t.source, t.hidden_at IS NOT NULL AS hidden
       FROM listed t
       ${JOIN_CLUBS}
       WHERE (ct.slug IS NOT NULL OR cf.slug IS NOT NULL)
         AND ($2::text IS NULL OR ct.slug = $2 OR cf.slug = $2)
         AND t.move_date >= $1::date
       ORDER BY t.move_date DESC, t.first_seen_at DESC, t.id DESC`,
      [since, clubSlug ?? null],
    );
    return rows.map((r) => ({ ...toItem(r), source: r.source, hidden: r.hidden }));
  }

  async findById(id: string): Promise<ModeratedTransfer | null> {
    if (!/^\d+$/.test(id)) return null;
    const { rows } = await this.pool.query<ModeratedRow>(
      `${LISTED}
       SELECT ${COLUMNS}, t.source, t.hidden_at IS NOT NULL AS hidden
       FROM listed t
       ${JOIN_CLUBS}
       WHERE t.id = $1::bigint`,
      [id],
    );
    return rows[0] ? { ...toItem(rows[0]), source: rows[0].source, hidden: rows[0].hidden } : null;
  }

  async update(id: string, e: TransferEdit): Promise<boolean> {
    if (!/^\d+$/.test(id)) return false;
    // A side's logo is kept only while it still names the same outside club.
    const { rowCount } = await this.pool.query(
      `UPDATE transfers SET
         player_name = $2, edited_date = $3::date, kind = $4,
         fee_text = CASE WHEN $4 = 'fee' THEN fee_text END,
         from_club_slug = $5, from_name = $6,
         from_logo = CASE WHEN $5::text IS NULL AND from_name IS NOT DISTINCT FROM $6 THEN from_logo END,
         to_club_slug = $7, to_name = $8,
         to_logo = CASE WHEN $7::text IS NULL AND to_name IS NOT DISTINCT FROM $8 THEN to_logo END,
         player_transfermarkt_id = $9, source_url = $10, player_position = $11, edited_at = now()
       WHERE id = $1::bigint`,
      [id, e.playerName, e.date, e.kind, e.from.clubSlug, e.from.name, e.to.clubSlug, e.to.name, e.playerTransfermarktId, e.sourceUrl, e.playerPosition],
    );
    return rowCount === 1;
  }

  async setHidden(id: string, hidden: boolean): Promise<boolean> {
    if (!/^\d+$/.test(id)) return false;
    const { rowCount } = await this.pool.query(
      `UPDATE transfers SET hidden_at = CASE WHEN $2 THEN COALESCE(hidden_at, now()) END WHERE id = $1::bigint`,
      [id, hidden],
    );
    return rowCount === 1;
  }
}
