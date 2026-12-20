import { describe, expect, it } from "vitest";
import type { TransferListItem } from "@/modules/transfers/application/ports/transfer-repository";
import { GetClubTransfers } from "@/modules/transfers/application/use-cases/get-club-transfers";
import { InMemoryTransferRepository } from "../../support/in-memory";

const item = (id: string, from: string | null, to: string | null): TransferListItem => ({
  id,
  playerName: id,
  playerTransfermarktId: null,
  playerPosition: null,
  date: "2026-12-01",
  kind: "free",
  feeText: null,
  sourceUrl: null,
  from: { name: from, logoUrl: null, clubSlug: from },
  to: { name: to, logoUrl: null, clubSlug: to },
});

describe("GetClubTransfers", () => {
  it("splits a club's moves into arrivals and departures", async () => {
    const repo = new InMemoryTransferRepository();
    repo.items = [item("in", null, "santos"), item("out", "santos", "vasco"), item("other", "vasco", null)];

    const result = await new GetClubTransfers(repo, "2026-01-01").execute("santos");

    expect(result.arrivals.map((t) => t.id)).toEqual(["in"]);
    expect(result.departures.map((t) => t.id)).toEqual(["out"]);
  });
});
