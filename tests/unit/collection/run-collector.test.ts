import { describe, expect, it } from "vitest";
import { SyncClubs } from "@/modules/clubs/application/use-cases/sync-clubs";
import { CollectTransfers } from "@/modules/collection/application/use-cases/collect-transfers";
import { ResolveClubIds } from "@/modules/collection/application/use-cases/resolve-club-ids";
import { RunCollector } from "@/modules/collection/application/use-cases/run-collector";
import {
  FakeTransferSource,
  InMemoryClubRepository,
  InMemoryRunRepository,
  InMemoryTransferRepository,
  club,
  silentLogger,
  transfer,
} from "../../support/in-memory";

function setup(source: FakeTransferSource) {
  const clubs = new InMemoryClubRepository();
  const transfers = new InMemoryTransferRepository();
  const runs = new InMemoryRunRepository();
  const collector = new RunCollector(
    new SyncClubs(clubs),
    new ResolveClubIds(clubs, source, silentLogger),
    new CollectTransfers(clubs, transfers, source, silentLogger),
    runs,
    source,
  );
  return { clubs, transfers, runs, collector };
}

const input = { clubs: [club("santos"), club("vasco")], season: 2027, since: "2026-01-01" };

describe("RunCollector", () => {
  it("resolves ids, stores moves and logs an ok run", async () => {
    const source = new FakeTransferSource(
      { santos: 1, vasco: 2 },
      { 1: [transfer({ playerExternalId: 7 })], 2: [transfer({ playerExternalId: 8 })] },
    );
    const { clubs, transfers, runs, collector } = setup(source);

    const result = await collector.execute(input);

    expect(result).toEqual({ status: "ok", requestsUsed: 4, newTransfers: 2, message: null });
    expect(clubs.externalIds).toEqual(new Map([["santos", 1], ["vasco", 2]]));
    expect(transfers.stored.size).toBe(2);
    expect(runs.runs).toEqual([{ source: "fake", result }]);
  });

  it("does not count a move seen twice as new", async () => {
    const same = transfer({ playerExternalId: 7 });
    const source = new FakeTransferSource({ santos: 1, vasco: 2 }, { 1: [same], 2: [same] });
    const { collector } = setup(source);

    expect((await collector.execute(input)).newTransfers).toBe(1);
  });

  it("reports clubs with no id at the source as partial", async () => {
    const source = new FakeTransferSource({ santos: 1 }, {});
    const { collector } = setup(source);

    const result = await collector.execute(input);

    expect(result.status).toBe("partial");
    expect(result.message).toBe("no fake id for vasco yet");
  });

  it("stops at the request budget and collects the rest next run", async () => {
    const source = new FakeTransferSource({ santos: 1, vasco: 2 }, {}, 3);
    const { clubs, collector } = setup(source);

    const result = await collector.execute(input);

    expect(result.status).toBe("partial");
    expect(result.message).toMatch(/budget used up/);
    expect(clubs.collected).toEqual(["santos"]);
  });

  it("keeps going when one club fails", async () => {
    const source = new FakeTransferSource({ santos: 1, vasco: 2 }, { 1: new Error("HTTP 500"), 2: [transfer()] });
    const { collector } = setup(source);

    const result = await collector.execute(input);

    expect(result).toMatchObject({ status: "partial", newTransfers: 1, message: "santos: HTTP 500" });
  });

  it("logs a failed run and rethrows when storage fails", async () => {
    const source = new FakeTransferSource({}, {});
    const { clubs, runs, collector } = setup(source);
    clubs.replaceAll = async () => {
      throw new Error("db down");
    };

    await expect(collector.execute(input)).rejects.toThrow("db down");
    expect(runs.runs[0].result?.status).toBe("failed");
  });
});
