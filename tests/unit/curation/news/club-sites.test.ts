import { describe, expect, it } from "vitest";
import { CLUBS } from "@/modules/clubs/domain/season-clubs";
import { CLUB_SITES } from "@/modules/curation/infrastructure/news/club-sites";

describe("CLUB_SITES", () => {
  it("lists only tracked clubs, once each, over HTTPS", () => {
    const slugs = CLUB_SITES.map((s) => s.clubSlug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const site of CLUB_SITES) {
      expect(CLUBS.some((c) => c.slug === site.clubSlug)).toBe(true);
      expect(new URL(site.url).protocol).toBe("https:");
    }
  });
});
