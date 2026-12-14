import type { Pool } from "pg";
import type { CollectorRunRepository, RunResult } from "@/modules/collection/application/ports/collector-run-repository";

export class PgCollectorRunRepository implements CollectorRunRepository {
  constructor(private readonly pool: Pool) {}

  async start(source: string): Promise<number> {
    const { rows } = await this.pool.query<{ id: string }>(
      "INSERT INTO collector_runs (source) VALUES ($1) RETURNING id",
      [source],
    );
    return Number(rows[0].id);
  }

  async finish(runId: number, r: RunResult): Promise<void> {
    await this.pool.query(
      `UPDATE collector_runs
       SET finished_at = now(), status = $2, requests_used = $3, new_transfers = $4, message = $5
       WHERE id = $1`,
      [runId, r.status, r.requestsUsed, r.newTransfers, r.message],
    );
  }

  async lastSuccessfulAt(): Promise<Date | null> {
    const { rows } = await this.pool.query<{ finished_at: Date }>(
      `SELECT finished_at FROM collector_runs
       WHERE status IN ('ok', 'partial') AND finished_at IS NOT NULL
       ORDER BY finished_at DESC LIMIT 1`,
    );
    return rows[0]?.finished_at ?? null;
  }
}
