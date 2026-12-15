import type { Division } from "@/modules/clubs/domain/club";
import type { ClubTransferCounts, TransferRepository } from "../ports/transfer-repository";

export class GetDivisionSummary {
  constructor(
    private readonly transfers: TransferRepository,
    private readonly windowStart: string,
  ) {}

  /** Arrival and departure counts per club, keyed by club slug. */
  async execute(division: Division): Promise<Map<string, ClubTransferCounts>> {
    const rows = await this.transfers.countByClub(division, this.windowStart);
    return new Map(rows.map((r) => [r.slug, r]));
  }
}
