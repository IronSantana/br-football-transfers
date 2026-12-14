import type { ClubRepository } from "@/modules/clubs/application/ports/club-repository";
import type { Logger } from "@/shared/application/logger";
import type { TransferRepository } from "@/modules/transfers/application/ports/transfer-repository";
import type { TransferSource } from "../ports/transfer-source";

export interface CollectReport {
  newTransfers: number;
  clubsCollected: number;
  problems: string[];
}

/** Fetches and stores the moves of each club with a known id, oldest-collected first. */
export class CollectTransfers {
  constructor(
    private readonly clubs: ClubRepository,
    private readonly transfers: TransferRepository,
    private readonly source: TransferSource,
    private readonly logger: Logger,
  ) {}

  async execute(since: string): Promise<CollectReport> {
    const report: CollectReport = { newTransfers: 0, clubsCollected: 0, problems: [] };

    for (const { club, externalId } of await this.clubs.listForCollection(this.source.id)) {
      if (externalId === null) continue;
      if (!this.source.hasCapacity()) {
        report.problems.push("request budget used up; remaining clubs will be collected next run");
        break;
      }
      try {
        const moves = await this.source.fetchTeamTransfers(externalId, since);
        const added = await this.transfers.upsertMany(moves);
        await this.clubs.markCollected(club.slug);
        report.newTransfers += added;
        report.clubsCollected++;
        this.logger.info(`${club.slug}: ${moves.length} moves since ${since}, ${added} new`);
      } catch (err) {
        report.problems.push(`${club.slug}: ${(err as Error).message}`);
      }
    }
    return report;
  }
}
