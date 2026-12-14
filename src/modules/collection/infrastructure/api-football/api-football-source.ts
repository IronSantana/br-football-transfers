import type { ExternalTeam, TransferSource } from "@/modules/collection/application/ports/transfer-source";
import type { Club } from "@/modules/clubs/domain/club";
import type { Transfer } from "@/modules/transfers/domain/transfer";
import type { ApiFootballClient } from "./client";
import { SOURCE_ID, pickTeam, toTransfers } from "./mapper";
import type { TeamHint } from "./team-hints";

/** TransferSource backed by API-Football, limited to `maxRequests` per process. */
export class ApiFootballSource implements TransferSource {
  readonly id = SOURCE_ID;

  constructor(
    private readonly client: ApiFootballClient,
    private readonly hints: Record<string, TeamHint>,
    private readonly maxRequests: number,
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
    if (hint.id) return { externalId: hint.id, logoUrl: null };
    const results = await this.client.searchTeams(hint.search);
    const team = pickTeam(results.map((r) => r.team), hint.names);
    return team ? { externalId: team.id, logoUrl: team.logo } : null;
  }

  async fetchTeamTransfers(externalTeamId: number, since: string): Promise<Transfer[]> {
    return toTransfers(await this.client.transfersByTeam(externalTeamId), since);
  }
}
