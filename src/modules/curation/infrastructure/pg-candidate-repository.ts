import type { Pool } from "pg";
import type { CandidateRepository, NewCandidate } from "@/modules/curation/application/ports/candidate-repository";
import type { CandidateStatus, TransferCandidate } from "@/modules/curation/domain/transfer-candidate";
import type { MoveDirection } from "@/modules/curation/domain/signing-headline";

interface Row {
  id: string;
  club_slug: string;
  direction: MoveDirection;
  headline: string;
  source_url: string | null;
  published_at: Date | null;
  suggested_player_name: string | null;
  status: CandidateStatus;
}

const COLUMNS = "id::text, club_slug, direction, headline, source_url, published_at, suggested_player_name, status";

const toCandidate = (r: Row): TransferCandidate => ({
  id: Number(r.id),
  clubSlug: r.club_slug,
  direction: r.direction,
  headline: r.headline,
  sourceUrl: r.source_url,
  publishedAt: r.published_at?.toISOString() ?? null,
  suggestedPlayerName: r.suggested_player_name,
  status: r.status,
});

const values = (c: NewCandidate) => [c.clubSlug, c.direction, c.headline, c.sourceUrl, c.publishedAt, c.suggestedPlayerName];

const INSERT = `INSERT INTO transfer_candidates (club_slug, direction, headline, source_url, published_at, suggested_player_name)
                VALUES ($1, $2, $3, $4, $5, $6)`;

export class PgCandidateRepository implements CandidateRepository {
  constructor(private readonly pool: Pool) {}

  async addNew(candidates: NewCandidate[]): Promise<number> {
    let added = 0;
    for (const c of candidates) {
      const { rowCount } = await this.pool.query(`${INSERT} ON CONFLICT (source_url) DO NOTHING`, values(c));
      added += rowCount ?? 0;
    }
    return added;
  }

  async create(c: NewCandidate): Promise<TransferCandidate> {
    const { rows } = await this.pool.query<Row>(`${INSERT} RETURNING ${COLUMNS}`, values(c));
    return toCandidate(rows[0]);
  }

  async findById(id: number): Promise<TransferCandidate | null> {
    const { rows } = await this.pool.query<Row>(`SELECT ${COLUMNS} FROM transfer_candidates WHERE id = $1`, [id]);
    return rows[0] ? toCandidate(rows[0]) : null;
  }

  async listPending(): Promise<TransferCandidate[]> {
    const { rows } = await this.pool.query<Row>(
      `SELECT ${COLUMNS} FROM transfer_candidates WHERE status = 'detected'
       ORDER BY COALESCE(published_at, detected_at) DESC, id DESC`,
    );
    return rows.map(toCandidate);
  }

  async save(c: TransferCandidate): Promise<void> {
    await this.pool.query(
      `UPDATE transfer_candidates
       SET status = $2, reviewed_at = CASE WHEN $2 = 'detected' THEN NULL ELSE now() END
       WHERE id = $1`,
      [c.id, c.status],
    );
  }
}
