import type { ExternalTeam, TransferSource } from "@/modules/collection/application/ports/transfer-source";
import type { Club } from "@/modules/clubs/domain/club";
import type { Logger } from "@/shared/application/logger";
import type { Transfer } from "@/modules/transfers/domain/transfer";
import type { ApiFootballClient } from "./client";
import { SOURCE_ID, pickTeam, teamLogoUrl, toTransfers } from "./mapper";
import type { PlayerFix } from "./player-fixes";
import type { TeamHint } from "./team-hints";

/** TransferSource backed by API-Football, limited to `maxRequests` per process. */
export class ApiFootballSource implements TransferSource {
  readonly id = SOURCE_ID;

  constructor(
    private readonly client: ApiFootballClient,
    private readonly hints: Record<string, TeamHint>,
    private readonly maxRequests: number,
    private readonly logger: Logger,
    private readonly playerFixes: Record<number, PlayerFix> = {},
  ) {}

  get requestsUsed(): number {
    return this.client.requestsUsed;
  }

  hasCapacity(): boolean {
    const remaining = this.client.remainingToday;
    return this.client.requestsUsed < this.maxRequests && (remaining === null || remaining > 0);
  }

  async findTeam(club: Club): Promise<ExternalTeam | null> {
    const hint = this.hints[club.slug];
    if (!hint) return null;
    if (hint.id) return { externalId: hint.id, logoUrl: teamLogoUrl(hint.id) };
    const results = (await this.client.searchTeams(hint.search)).map((r) => r.team);
    const team = pickTeam(results, hint.names);
    if (!team) {
      // Show what the API returned so the id can be pinned in team-hints.ts.
      const candidates = results
        .filter((t) => (t.country ?? "").toLowerCase() === "brazil")
        .map((t) => `${t.id} ${t.name}`)
        .join(", ");
      this.logger.warn(
        `no single API-Football match for ${club.slug} (search "${hint.search}"); Brazilian results: ${candidates || "none"}`,
      );
      return null;
    }
    return { externalId: team.id, logoUrl: team.logo };
  }

  async fetchTeamTransfers(externalTeamId: number, since: string): Promise<Transfer[]> {
    const transfers = toTransfers(await this.client.transfersByTeam(externalTeamId), since);
    return transfers.map((t) => {
      const fix = this.playerFixes[t.playerExternalId];
      if (!fix) return t;
      return {
        ...t,
        playerName: fix.name ?? t.playerName,
        playerTransfermarktId: fix.transfermarktId ?? t.playerTransfermarktId,
      };
    });
  }
}
