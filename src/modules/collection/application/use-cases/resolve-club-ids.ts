import type { ClubRepository } from "@/modules/clubs/application/ports/club-repository";
import type { Logger } from "@/shared/application/logger";
import type { TransferSource } from "../ports/transfer-source";

/** Looks up the source's id for every club that does not have one yet. */
export class ResolveClubIds {
  constructor(
    private readonly clubs: ClubRepository,
    private readonly source: TransferSource,
    private readonly logger: Logger,
  ) {}

  /** Returns the slugs that could not be resolved. */
  async execute(): Promise<string[]> {
    const unresolved: string[] = [];
    for (const { club, externalId } of await this.clubs.listForCollection(this.source.id)) {
      if (externalId !== null) continue;
      if (!this.source.hasCapacity()) {
        unresolved.push(club.slug);
        continue;
      }
      const team = await this.source.findTeam(club);
      if (team) {
        await this.clubs.setExternalId(club.slug, this.source.id, team.externalId, team.logoUrl);
        this.logger.info(`resolved ${club.slug} -> ${team.externalId}`);
      } else {
        unresolved.push(club.slug);
      }
    }
    return unresolved;
  }
}
