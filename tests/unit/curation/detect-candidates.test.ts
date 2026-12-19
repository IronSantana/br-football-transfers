import { describe, expect, it } from "vitest";
import { DetectCandidates } from "@/modules/curation/application/use-cases/detect-candidates";
import { FakeNewsFeed, InMemoryCandidateRepository, silentLogger } from "../../support/in-memory";

const sites = [
  { clubSlug: "vila-nova", url: "https://vila.example" },
  { clubSlug: "remo", url: "https://remo.example" },
];

describe("DetectCandidates", () => {
  it("stores news that look like signings, once per link", async () => {
    const candidates = new InMemoryCandidateRepository();
    const feed = new FakeNewsFeed({
      "https://vila.example": [
        { title: "Vila Nova anuncia o zagueiro César Martins", url: "https://vila.example/cesar", publishedAt: "2026-12-16T12:00:00Z" },
        { title: "Ingressos à venda para a estreia", url: "https://vila.example/ingressos", publishedAt: "2026-12-16T12:00:00Z" },
        { title: "Volante se despede do Vila Nova", url: "https://vila.example/old", publishedAt: "2026-09-01T12:00:00Z" },
      ],
      "https://remo.example": new Error("HTTP 500"),
    });
    const detect = new DetectCandidates(sites, feed, candidates, silentLogger);

    const report = await detect.execute("2026-09-11");
    expect(report).toEqual({ sitesRead: 1, newCandidates: 1, problems: ["remo: HTTP 500"] });
    expect(candidates.candidates).toEqual([
      expect.objectContaining({
        clubSlug: "vila-nova",
        direction: "arrival",
        suggestedPlayerName: "César Martins",
        sourceUrl: "https://vila.example/cesar",
        status: "detected",
      }),
    ]);

    expect((await detect.execute("2026-09-11")).newCandidates).toBe(0);
  });

  it("keeps news without a publication date", async () => {
    const candidates = new InMemoryCandidateRepository();
    const feed = new FakeNewsFeed({
      "https://remo.example": [{ title: "Remo anuncia a contratação do meia Fulano", url: "https://remo.example/f", publishedAt: null }],
    });
    await new DetectCandidates(sites, feed, candidates, silentLogger).execute("2026-09-11");
    expect(candidates.candidates).toHaveLength(1);
  });
});
