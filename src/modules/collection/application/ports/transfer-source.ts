import type { Club } from "@/modules/clubs/domain/club";
import type { Transfer } from "@/modules/transfers/domain/transfer";

export interface ExternalTeam {
  externalId: number;
  logoUrl: string | null;
}

/** A provider of transfer data, such as API-Football. */
export interface TransferSource {
  /** Stable id stored with every record, e.g. "api-football". */
  readonly id: string;
  /** Requests made so far in this process. */
  readonly requestsUsed: number;
  /** False once the source's request budget is spent. */
  hasCapacity(): boolean;
  /** Finds the source's own id for a club, or null when there is no single clear match. */
  findTeam(club: Club): Promise<ExternalTeam | null>;
  /** Moves involving the team, dated on or after `since` (YYYY-MM-DD). */
  fetchTeamTransfers(externalTeamId: number, since: string): Promise<Transfer[]>;
}
