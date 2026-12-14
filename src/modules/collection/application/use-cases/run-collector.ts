import type { Club } from "@/modules/clubs/domain/club";
import type { CollectorRunRepository, RunResult } from "../ports/collector-run-repository";
import type { TransferSource } from "../ports/transfer-source";
import type { CollectTransfers } from "./collect-transfers";
import type { ResolveClubIds } from "./resolve-club-ids";
import type { SyncClubs } from "@/modules/clubs/application/use-cases/sync-clubs";

/** One full collector run: sync clubs, resolve ids, collect, and log the run. */
export class RunCollector {
  constructor(
    private readonly syncClubs: SyncClubs,
    private readonly resolveClubIds: ResolveClubIds,
    private readonly collectTransfers: CollectTransfers,
    private readonly runs: CollectorRunRepository,
    private readonly source: TransferSource,
  ) {}

  async execute(input: { clubs: Club[]; season: number; since: string }): Promise<RunResult> {
    const runId = await this.runs.start(this.source.id);
    try {
      await this.syncClubs.execute(input.clubs, input.season);
      const unresolved = await this.resolveClubIds.execute();
      const report = await this.collectTransfers.execute(input.since);

      const problems = [
        ...unresolved.map((slug) => `no ${this.source.id} id for ${slug} yet`),
        ...report.problems,
      ];
      const result: RunResult = {
        status: problems.length ? "partial" : "ok",
        requestsUsed: this.source.requestsUsed,
        newTransfers: report.newTransfers,
        message: problems.join("\n") || null,
      };
      await this.runs.finish(runId, result);
      return result;
    } catch (err) {
      await this.runs.finish(runId, {
        status: "failed",
        requestsUsed: this.source.requestsUsed,
        newTransfers: 0,
        message: (err as Error).message,
      });
      throw err;
    }
  }
}
