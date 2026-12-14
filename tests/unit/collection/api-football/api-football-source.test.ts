import { describe, expect, it } from "vitest";
import { ApiFootballSource } from "@/modules/collection/infrastructure/api-football/api-football-source";
import { ApiFootballClient } from "@/modules/collection/infrastructure/api-football/client";
import { club } from "../../../support/in-memory";

function clientReturning(response: unknown[], remaining = "50") {
  return new ApiFootballClient({
    apiKey: "k",
    fetch: (async () =>
      new Response(JSON.stringify({ errors: [], results: response.length, response }), {
        headers: { "x-ratelimit-requests-remaining": remaining },
      })) as typeof fetch,
  });
}

describe("ApiFootballSource", () => {
  const hints = {
    santos: { search: "Santos", names: ["Santos"] },
    pinned: { search: "x", names: [], id: 42 },
  };

  it("finds a team through its hint", async () => {
    const client = clientReturning([{ team: { id: 128, name: "Santos", country: "Brazil", logo: "l.png" } }]);
    const source = new ApiFootballSource(client, hints, 10);

    expect(await source.findTeam(club("santos"))).toEqual({ externalId: 128, logoUrl: "l.png" });
  });

  it("uses a pinned id without calling the API", async () => {
    const client = clientReturning([]);
    const source = new ApiFootballSource(client, hints, 10);

    expect(await source.findTeam(club("pinned"))).toEqual({ externalId: 42, logoUrl: null });
    expect(source.requestsUsed).toBe(0);
  });

  it("returns null for a club with no hint", async () => {
    const source = new ApiFootballSource(clientReturning([]), hints, 10);
    expect(await source.findTeam(club("unknown"))).toBeNull();
  });

  it("has no capacity at its own limit or when the API reports none left", async () => {
    const limited = new ApiFootballSource(clientReturning([]), hints, 1);
    await limited.fetchTeamTransfers(1, "2026-01-01");
    expect(limited.hasCapacity()).toBe(false);

    const exhausted = new ApiFootballSource(clientReturning([], "0"), hints, 100);
    await exhausted.fetchTeamTransfers(1, "2026-01-01");
    expect(exhausted.hasCapacity()).toBe(false);
  });
});
