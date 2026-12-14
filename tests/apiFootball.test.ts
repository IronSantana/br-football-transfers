import { describe, expect, it } from "vitest";
import fixture from "./fixtures/transfers-team.json";
import {
  ApiFootballClient,
  normalizeTransfers,
  parseTransferType,
  pickTeam,
  type ApiTransferItem,
} from "../src/collector/sources/apiFootball";

describe("parseTransferType", () => {
  it.each([
    ["Loan", "loan", null],
    ["Free", "free", null],
    ["Free Transfer", "free", null],
    ["€ 2.5M", "fee", "€ 2.5M"],
    ["$ 300K", "fee", "$ 300K"],
    ["N/A", "unknown", null],
    [null, "unknown", null],
    ["Back from Loan", "loan_return", null],
  ])("%s -> %s", (input, kind, fee) => {
    expect(parseTransferType(input)).toEqual({ kind, feeText: fee });
  });
});

describe("normalizeTransfers", () => {
  const items = fixture.response as ApiTransferItem[];

  it("keeps moves on or after the cutoff and drops undated, same-club and teamless rows", () => {
    const out = normalizeTransfers(items, "2026-01-01");
    expect(out.map((r) => [r.playerName, r.date, r.kind])).toEqual([
      ["Test Player A", "2026-12-05", "fee"],
      ["Test Player B", "2026-07-01", "loan"],
    ]);
  });

  it("maps API in/out to to/from", () => {
    const [a] = normalizeTransfers(items, "2026-12-01");
    expect(a.from).toEqual({ extId: 2002, name: "Club Two", logo: null });
    expect(a.to).toEqual({ extId: 1001, name: "Club One", logo: "https://example.test/1001.png" });
    expect(a.feeText).toBe("€ 2.5M");
    expect(a.source).toBe("api-football");
  });
});

describe("pickTeam", () => {
  const results = [
    { id: 1, name: "Atletico-MG", country: "Brazil", logo: null },
    { id: 2, name: "Atletico Goianiense", country: "Brazil", logo: null },
    { id: 3, name: "Atletico Madrid", country: "Spain", logo: null },
  ];

  it("matches accepted names ignoring accents and case", () => {
    expect(pickTeam(results, ["Atlético Goianiense"])?.id).toBe(2);
    expect(pickTeam(results, ["atletico-mg"])?.id).toBe(1);
  });

  it("returns null when nothing matches", () => {
    expect(pickTeam(results, ["Atletico Madrid"])).toBeNull();
    expect(pickTeam(results, ["Flamengo"])).toBeNull();
  });
});

describe("ApiFootballClient", () => {
  it("sends the key header and surfaces API errors returned with HTTP 200", async () => {
    let seen: Headers | undefined;
    const fakeFetch = (async (_url: URL, init?: RequestInit) => {
      seen = new Headers(init?.headers);
      return new Response(JSON.stringify({ errors: { token: "Error/Missing application key." }, results: 0, response: [] }), {
        status: 200,
        headers: { "x-ratelimit-requests-remaining": "99" },
      });
    }) as typeof fetch;
    const client = new ApiFootballClient("secret", fakeFetch);
    await expect(client.transfersByTeam(1)).rejects.toThrow(/missing application key/i);
    expect(seen?.get("x-apisports-key")).toBe("secret");
    expect(client.remainingToday).toBe(99);
    expect(client.requestsUsed).toBe(1);
  });
});
