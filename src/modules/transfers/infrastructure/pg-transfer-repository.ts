import type { Pool } from "pg";
import type {
  ClubTransferCounts,
  TransferListItem,
  TransferRepository,
} from "@/modules/transfers/application/ports/transfer-repository";
import type { Division } from "@/modules/clubs/domain/club";
import type { Transfer, TransferKind } from "@/modules/transfers/domain/transfer";

interface ListRow {
  id: string;
  player_name: string;
  player_transfermarkt_id: number | null;
  transfer_date: string;
  kind: TransferKind;
  fee_text: string | null;
  from_name: string | null;
  from_logo: string | null;
  from_slug: string | null;
  to_name: string | null;
  to_logo: string | null;
  to_slug: string | null;
}

// Each side is matched to a tracked club through its id at the same source.
const SELECT_LIST = `
  SELECT t.id::text, t.player_name, t.player_transfermarkt_id, to_char(t.transfer_date, 'YYYY-MM-DD') AS transfer_date,
         t.kind, t.fee_text,
         COALESCE(cf.short_name, t.from_name) AS from_name, COALESCE(cf.logo_url, t.from_logo) AS from_logo, cf.slug AS from_slug,
         COALESCE(ct.short_name, t.to_name) AS to_name, COALESCE(ct.logo_url, t.to_logo) AS to_logo, ct.slug AS to_slug
  FROM transfers t
  LEFT JOIN club_external_ids ef ON ef.source = t.source AND ef.external_id = t.from_ext_id
  LEFT JOIN clubs cf ON cf.slug = ef.club_slug
  LEFT JOIN club_external_ids et ON et.source = t.source AND et.external_id = t.to_ext_id
  LEFT JOIN clubs ct ON ct.slug = et.club_slug`;

const toItem = (r: ListRow): TransferListItem => ({
  id: r.id,
  playerName: r.player_name,
  playerTransfermarktId: r.player_transfermarkt_id,
  date: r.transfer_date,
  kind: r.kind,
  feeText: r.fee_text,
  from: { name: r.from_name, logoUrl: r.from_logo, clubSlug: r.from_slug },
  to: { name: r.to_name, logoUrl: r.to_logo, clubSlug: r.to_slug },
});

export class PgTransferRepository implements TransferRepository {
  constructor(private readonly pool: Pool) {}

  async upsertMany(transfers: Transfer[]): Promise<number> {
    let inserted = 0;
    for (const t of transfers) {
      const { rows } = await this.pool.query<{ inserted: boolean }>(
        `INSERT INTO transfers (source, player_ext_id, player_name, player_transfermarkt_id, transfer_date, kind,
           fee_text, from_ext_id, from_name, from_logo, to_ext_id, to_name, to_logo)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
         ON CONFLICT (source, player_ext_id, transfer_date, from_ext_id, to_ext_id) DO UPDATE SET
           player_name = EXCLUDED.player_name, player_transfermarkt_id = EXCLUDED.player_transfermarkt_id, kind = EXCLUDED.kind, fee_text = EXCLUDED.fee_text,
           from_name = EXCLUDED.from_name, from_logo = EXCLUDED.from_logo,
           to_name = EXCLUDED.to_name, to_logo = EXCLUDED.to_logo, last_seen_at = now()
         RETURNING (xmax = 0) AS inserted`,
        [
          t.source, t.playerExternalId, t.playerName, t.playerTransfermarktId, t.date, t.kind, t.feeText,
          t.from.externalId, t.from.name, t.from.logoUrl, t.to.externalId, t.to.name, t.to.logoUrl,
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
         AND t.transfer_date >= $3::date
       ORDER BY t.transfer_date DESC, t.first_seen_at DESC, t.id DESC
       LIMIT $1`,
      [limit, division ?? null, since],
    );
    return rows.map(toItem);
  }

  async findByClub(slug: string, since: string): Promise<TransferListItem[]> {
    const { rows } = await this.pool.query<ListRow>(
      `${SELECT_LIST}
       WHERE (ct.slug = $1 OR cf.slug = $1) AND t.transfer_date >= $2::date
       ORDER BY t.transfer_date DESC, t.first_seen_at DESC, t.id DESC`,
      [slug, since],
    );
    return rows.map(toItem);
  }

  async countByClub(division: Division, since: string): Promise<ClubTransferCounts[]> {
    const { rows } = await this.pool.query<{ slug: string; logo_url: string | null; arrivals: number; departures: number }>(
      `SELECT c.slug, c.logo_url,
              count(*) FILTER (WHERE t.to_ext_id = e.external_id)::int AS arrivals,
              count(*) FILTER (WHERE t.from_ext_id = e.external_id)::int AS departures
       FROM clubs c
       LEFT JOIN club_external_ids e ON e.club_slug = c.slug
       LEFT JOIN transfers t ON t.source = e.source AND (t.to_ext_id = e.external_id OR t.from_ext_id = e.external_id)
         AND t.transfer_date >= $2::date
       WHERE c.division = $1
       GROUP BY c.slug, c.logo_url`,
      [division, since],
    );
    return rows.map((r) => ({ slug: r.slug, logoUrl: r.logo_url, arrivals: r.arrivals, departures: r.departures }));
  }
}
