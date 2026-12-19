import { beforeEach, describe, expect, it } from "vitest";
import { AddManualTransfer } from "@/modules/curation/application/use-cases/add-manual-transfer";
import { ConfirmCandidate } from "@/modules/curation/application/use-cases/confirm-candidate";
import { RejectCandidate } from "@/modules/curation/application/use-cases/reject-candidate";
import { CandidateReviewError } from "@/modules/curation/domain/transfer-candidate";
import { InMemoryCandidateRepository, InMemoryTransferRepository } from "../../support/in-memory";

const details = {
  playerName: "César Martins",
  direction: "arrival" as const,
  otherClub: { name: "Criciúma", clubSlug: "criciuma" },
  date: "2026-12-16",
  kind: "free" as const,
};

describe("reviewing candidates", () => {
  let candidates: InMemoryCandidateRepository;
  let transfers: InMemoryTransferRepository;

  beforeEach(async () => {
    candidates = new InMemoryCandidateRepository();
    transfers = new InMemoryTransferRepository();
    await candidates.create({
      clubSlug: "vila-nova",
      direction: "arrival",
      headline: "Vila Nova anuncia o zagueiro César Martins",
      sourceUrl: "https://vila.example/cesar",
      publishedAt: null,
      suggestedPlayerName: "César Martins",
    });
  });

  it("confirms a candidate and publishes the move", async () => {
    await new ConfirmCandidate(candidates, transfers).execute(1, details);

    expect((await candidates.findById(1))?.status).toBe("confirmed");
    expect([...transfers.stored.values()]).toEqual([
      expect.objectContaining({ source: "curation", playerName: "César Martins", sourceUrl: "https://vila.example/cesar" }),
    ]);
    expect(await candidates.listPending()).toEqual([]);
  });

  it("rejects a candidate without publishing anything", async () => {
    await new RejectCandidate(candidates).execute(1);
    expect((await candidates.findById(1))?.status).toBe("rejected");
    expect(transfers.stored.size).toBe(0);
  });

  it("fails for an unknown candidate", async () => {
    await expect(new ConfirmCandidate(candidates, transfers).execute(99, details)).rejects.toThrow(CandidateReviewError);
    await expect(new RejectCandidate(candidates).execute(99)).rejects.toThrow(CandidateReviewError);
  });

  it("publishes a move entered by hand, keeping a record of it", async () => {
    await new AddManualTransfer(candidates, transfers).execute({
      clubSlug: "remo",
      sourceUrl: "https://instagram.example/p/1",
      details: { ...details, playerName: "Kaká", otherClub: { name: "Nacional-PB", clubSlug: null } },
    });

    const manual = await candidates.findById(2);
    expect(manual).toMatchObject({ clubSlug: "remo", status: "confirmed", headline: "Cadastro manual: Kaká" });
    expect([...transfers.stored.values()]).toEqual([
      expect.objectContaining({ playerName: "Kaká", playerExternalId: 2, sourceUrl: "https://instagram.example/p/1" }),
    ]);
  });
});
