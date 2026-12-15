import { describe, expect, it } from "vitest";
import { CLUBS } from "@/modules/clubs/domain/season-clubs";
import { TEAM_HINTS } from "@/modules/collection/infrastructure/api-football/team-hints";

describe("TEAM_HINTS", () => {
  it("has a hint for every tracked club", () => {
    const missing = CLUBS.map((c) => c.slug).filter((slug) => !TEAM_HINTS[slug]);
    expect(missing).toEqual([]);
  });

  it("never pins the same API-Football id to two clubs", () => {
    const ids = Object.values(TEAM_HINTS).flatMap((h) => (h.id ? [h.id] : []));
    expect(new Set(ids).size).toBe(ids.length);
  });
});
