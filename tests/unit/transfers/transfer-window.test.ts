import { describe, expect, it } from "vitest";
import type { TransferListItem } from "@/modules/transfers/application/ports/transfer-repository";
import { GetClubTransfers } from "@/modules/transfers/application/use-cases/get-club-transfers";
import { GetDivisionSummary } from "@/modules/transfers/application/use-cases/get-division-summary";
import { GetLatestTransfers } from "@/modules/transfers/application/use-cases/get-latest-transfers";
import { TRANSFER_WINDOW_START } from "@/modules/transfers/domain/transfer-window";
import { InMemoryTransferRepository } from "../../support/in-memory";

const item = (id: string, date: string): TransferListItem => ({
  id,
  playerName: id,
  playerTransfermarktId: null,
  playerPosition: null,
  date,
  kind: "free",
  feeText: null,
  sourceUrl: null,
  from: { name: "Santos", logoUrl: null, clubSlug: "santos" },
  to: { name: "Vasco", logoUrl: null, clubSlug: "vasco" },
});

describe("transfer window", () => {
  it("starts on 11 Sep 2026", () => {
    expect(TRANSFER_WINDOW_START).toBe("2026-09-11");
  });

  const repo = new InMemoryTransferRepository();
  repo.items = [item("before", "2026-09-10"), item("first-day", "2026-09-11"), item("after", "2026-12-01")];

  it("hides moves before the window in the latest list", async () => {
    const rows = await new GetLatestTransfers(repo, "2026-09-11").execute(10);
    expect(rows.map((r) => r.id)).toEqual(["first-day", "after"]);
  });

  it("hides moves before the window on club pages", async () => {
    const { departures } = await new GetClubTransfers(repo, "2026-09-11").execute("santos");
    expect(departures.map((r) => r.id)).toEqual(["first-day", "after"]);
  });

  it("asks the repository for counts within the window", async () => {
    await new GetDivisionSummary(repo, "2026-09-11").execute("A");
    expect(repo.countedSince).toBe("2026-09-11");
  });
});
