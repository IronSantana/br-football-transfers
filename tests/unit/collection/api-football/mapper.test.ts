import { describe, expect, it } from "vitest";
import type { ApiTransferItem } from "@/modules/collection/infrastructure/api-football/client";
import { parseTransferType, pickTeam, toTransfers } from "@/modules/collection/infrastructure/api-football/mapper";
import fixture from "../../../fixtures/api-football-transfers.json";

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
    ["Transfer", "fee", null],
    ["Permanent Transfer", "fee", null],
  ])("%s -> %s", (input, kind, fee) => {
    expect(parseTransferType(input)).toEqual({ kind, feeText: fee });
  });
});

describe("toTransfers", () => {
  const items = fixture.response as ApiTransferItem[];

  it("keeps moves on or after the cutoff and drops undated, same-club and teamless rows", () => {
    const out = toTransfers(items, "2026-01-01");
    expect(out.map((t) => [t.playerName, t.date, t.kind])).toEqual([
      ["Test Player A", "2026-12-05", "fee"],
      ["Test Player B", "2026-07-01", "loan"],
    ]);
  });

  it("maps API in/out to to/from", () => {
    const [a] = toTransfers(items, "2026-12-01");
    expect(a).toMatchObject({
      source: "api-football",
      feeText: "€ 2.5M",
      from: { externalId: 2002, name: "Club Two", logoUrl: null },
      to: { externalId: 1001, name: "Club One", logoUrl: "https://example.test/1001.png" },
    });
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

  it("returns null for teams outside Brazil or with no match", () => {
    expect(pickTeam(results, ["Atletico Madrid"])).toBeNull();
    expect(pickTeam(results, ["Flamengo"])).toBeNull();
  });
});
