import type { Division } from "@/modules/clubs/domain/club";
import type { TransferListItem, TransferRepository } from "../ports/transfer-repository";

export class GetLatestTransfers {
  constructor(
    private readonly transfers: TransferRepository,
    private readonly windowStart: string,
  ) {}

  execute(limit: number, division?: Division): Promise<TransferListItem[]> {
    return this.transfers.findLatest({ limit, since: this.windowStart, division });
  }
}
