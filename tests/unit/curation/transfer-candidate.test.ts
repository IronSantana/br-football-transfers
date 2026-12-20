import { describe, expect, it } from "vitest";
import {
  CandidateReviewError,
  confirmCandidate,
  rejectCandidate,
  type TransferCandidate,
} from "@/modules/curation/domain/transfer-candidate";

const candidate = (overrides: Partial<TransferCandidate> = {}): TransferCandidate => ({
  id: 42,
  clubSlug: "vila-nova",
  direction: "arrival",
  headline: "Vila Nova anuncia o zagueiro César Martins",
  sourceUrl: "https://vilanova.example/cesar",
  publishedAt: "2026-12-16T12:00:00.000Z",
  suggestedPlayerName: "César Martins",
  status: "detected",
  ...overrides,
});

const details = {
  playerName: " César Martins ",
  direction: "arrival" as const,
  otherClub: { name: "Criciúma", clubSlug: "criciuma" },
  date: "2026-12-16",
  kind: "free" as const,
};

describe("confirmCandidate", () => {
  it("turns an arrival into a curated move to the club", () => {
    const { candidate: confirmed, transfer } = confirmCandidate(candidate(), details);

    expect(confirmed.status).toBe("confirmed");
    expect(transfer).toMatchObject({
      source: "curation",
      playerExternalId: 42,
      playerName: "César Martins",
      date: "2026-12-16",
      kind: "free",
      from: { name: "Criciúma", clubSlug: "criciuma", externalId: null },
      to: { name: null, clubSlug: "vila-nova", externalId: null },
      sourceUrl: "https://vilanova.example/cesar",
    });
  });

  it("keeps the player's Transfermarkt id when the admin gives one", () => {
    expect(confirmCandidate(candidate(), details).transfer.playerTransfermarktId).toBeNull();
    expect(confirmCandidate(candidate(), { ...details, playerTransfermarktId: 363173 }).transfer.playerTransfermarktId).toBe(363173);
  });

  it("keeps the player's position when the admin gives one", () => {
    expect(confirmCandidate(candidate(), details).transfer.playerPosition).toBeNull();
    expect(confirmCandidate(candidate(), { ...details, playerPosition: "centre_back" }).transfer.playerPosition).toBe("centre_back");
  });

  it("refuses an unknown position", () => {
    expect(() => confirmCandidate(candidate(), { ...details, playerPosition: "libero" as never })).toThrow(
      new CandidateReviewError("Posição inválida."),
    );
  });

  it("turns a departure into a curated move from the club, even when the guess was wrong", () => {
    const { transfer } = confirmCandidate(candidate(), {
      ...details,
      direction: "departure",
      otherClub: { name: "Al Hilal", clubSlug: null },
    });
    expect(transfer.from.clubSlug).toBe("vila-nova");
    expect(transfer.to).toMatchObject({ name: "Al Hilal", clubSlug: null });
  });

  it.each([
    ["a blank player name", { playerName: "  " }],
    ["a blank other club", { otherClub: { name: " ", clubSlug: null } }],
    ["the same club on both sides", { otherClub: { name: "Vila Nova", clubSlug: "vila-nova" } }],
    ["an invalid date", { date: "16/12/2026" }],
    ["an invalid Transfermarkt id", { playerTransfermarktId: 0 }],
  ])("refuses %s", (_label, change) => {
    expect(() => confirmCandidate(candidate(), { ...details, ...change })).toThrow(CandidateReviewError);
  });

  it("refuses a candidate that was already reviewed", () => {
    expect(() => confirmCandidate(candidate({ status: "rejected" }), details)).toThrow(CandidateReviewError);
  });
});

describe("rejectCandidate", () => {
  it("marks a detected candidate as rejected", () => {
    expect(rejectCandidate(candidate()).status).toBe("rejected");
  });

  it("refuses a candidate that was already reviewed", () => {
    expect(() => rejectCandidate(candidate({ status: "confirmed" }))).toThrow(CandidateReviewError);
  });
});
