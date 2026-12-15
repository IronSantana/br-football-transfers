import { describe, expect, it } from "vitest";
import { ApiFootballSource } from "@/modules/collection/infrastructure/api-football/api-football-source";
import { ApiFootballClient } from "@/modules/collection/infrastructure/api-football/client";
import { club, silentLogger } from "../../../support/in-memory";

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
    const source = new ApiFootballSource(client, hints, 10, silentLogger);

    expect(await source.findTeam(club("santos"))).toEqual({ externalId: 128, logoUrl: "l.png" });
  });

  it("uses a pinned id and its crest without calling the API", async () => {
    const client = clientReturning([]);
    const source = new ApiFootballSource(client, hints, 10, silentLogger);

    expect(await source.findTeam(club("pinned"))).toEqual({
      externalId: 42,
      logoUrl: "https://media.api-sports.io/football/teams/42.png",
    });
    expect(source.requestsUsed).toBe(0);
  });

  it("logs the Brazilian candidates when no single team matches", async () => {
    const warnings: string[] = [];
    const client = clientReturning([
      { team: { id: 1, name: "Santos", country: "Brazil", logo: null } },
      { team: { id: 2, name: "Santos", country: "Brazil", logo: null } },
      { team: { id: 3, name: "Santos Laguna", country: "Mexico", logo: null } },
    ]);
    const source = new ApiFootballSource(client, hints, 10, { info: () => {}, warn: (m) => warnings.push(m) });

    expect(await source.findTeam(club("santos"))).toBeNull();
    expect(warnings).toEqual([
      'no single API-Football match for santos (search "Santos"); Brazilian results: 1 Santos, 2 Santos',
    ]);
  });

  it("returns null for a club with no hint", async () => {
    const source = new ApiFootballSource(clientReturning([]), hints, 10, silentLogger);
    expect(await source.findTeam(club("unknown"))).toBeNull();
  });

  it("has no capacity at its own limit or when the API reports none left", async () => {
    const limited = new ApiFootballSource(clientReturning([]), hints, 1, silentLogger);
    await limited.fetchTeamTransfers(1, "2026-01-01");
    expect(limited.hasCapacity()).toBe(false);

    const exhausted = new ApiFootballSource(clientReturning([], "0"), hints, 100, silentLogger);
    await exhausted.fetchTeamTransfers(1, "2026-01-01");
    expect(exhausted.hasCapacity()).toBe(false);
  });

  it("replaces a player name that has a fix", async () => {
    const item = (id: number, name: string) => ({
      player: { id, name },
      update: null,
      transfers: [
        { date: "2026-10-01", type: "Free", teams: { in: { id: 2, name: "B", logo: null }, out: { id: 1, name: "A", logo: null } } },
      ],
    });
    const client = clientReturning([item(453423, "Arafat Al Haj"), item(7, "Someone")]);
    const fixes = { 453423: { name: "Lorran", reason: "wrong name in the API" } };
    const source = new ApiFootballSource(client, hints, 10, silentLogger, fixes);

    const names = (await source.fetchTeamTransfers(1, "2026-01-01")).map((t) => t.playerName);
    expect(names).toEqual(["Lorran", "Someone"]);
  });

  it("sets the Transfermarkt id from a fix", async () => {
    const client = clientReturning([
      {
        player: { id: 70297, name: "Carlinhos" },
        update: null,
        transfers: [
          { date: "2026-10-01", type: "Free", teams: { in: { id: 2, name: "B", logo: null }, out: { id: 1, name: "A", logo: null } } },
        ],
      },
    ]);
    const fixes = { 70297: { transfermarktId: 363173, reason: "common name" } };
    const source = new ApiFootballSource(client, hints, 10, silentLogger, fixes);

    const [move] = await source.fetchTeamTransfers(1, "2026-01-01");
    expect(move).toMatchObject({ playerName: "Carlinhos", playerTransfermarktId: 363173 });
  });
});
