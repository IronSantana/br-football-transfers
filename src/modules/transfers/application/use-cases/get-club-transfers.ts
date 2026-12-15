import type { TransferListItem, TransferRepository } from "../ports/transfer-repository";

export interface ClubTransfers {
  arrivals: TransferListItem[];
  departures: TransferListItem[];
}

export class GetClubTransfers {
  constructor(
    private readonly transfers: TransferRepository,
    private readonly windowStart: string,
  ) {}

  async execute(slug: string): Promise<ClubTransfers> {
    const items = await this.transfers.findByClub(slug, this.windowStart);
    return {
      arrivals: items.filter((t) => t.to.clubSlug === slug),
      departures: items.filter((t) => t.from.clubSlug === slug),
    };
  }
}
