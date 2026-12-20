/**
 * Runs against a real PostgreSQL. Set TEST_DATABASE_URL to a database that can be wiped.
 * Skipped when it is not set.
 */
import path from "node:path";
import type { Pool } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PgClubRepository } from "@/modules/clubs/infrastructure/pg-club-repository";
import { PgCollectorRunRepository } from "@/modules/collection/infrastructure/pg-collector-run-repository";
import { PgTransferRepository } from "@/modules/transfers/infrastructure/pg-transfer-repository";
import { PgCandidateRepository } from "@/modules/curation/infrastructure/pg-candidate-repository";
import { migrate } from "@/shared/infrastructure/postgres/migrate";
import { createPool } from "@/shared/infrastructure/postgres/pool";
import { club, transfer } from "../support/in-memory";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("PostgreSQL repositories", () => {
  let pool: Pool;
  let clubs: PgClubRepository;
  let transfers: PgTransferRepository;
  let runs: PgCollectorRunRepository;
  let candidates: PgCandidateRepository;

  beforeAll(async () => {
    pool = createPool(url!);
    await pool.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
    await migrate(pool, path.join(process.cwd(), "db", "migrations"));
    clubs = new PgClubRepository(pool);
    transfers = new PgTransferRepository(pool);
    runs = new PgCollectorRunRepository(pool);
    candidates = new PgCandidateRepository(pool);
  });

  beforeEach(async () => {
    await pool.query("TRUNCATE transfers, club_external_ids, clubs, collector_runs, transfer_candidates RESTART IDENTITY CASCADE");
    await clubs.replaceAll([club("santos", "A"), club("vasco", "A"), club("remo", "B")], 2027);
    await clubs.setExternalId("santos", "fake", 10, "santos.png");
    await clubs.setExternalId("vasco", "fake", 20, null);
  });

  afterAll(async () => {
    await pool?.end();
  });

  it("applies migrations only once", async () => {
    expect(await migrate(pool, path.join(process.cwd(), "db", "migrations"))).toEqual([]);
  });

  it("lists clubs with their external id, least recently collected first", async () => {
    await clubs.markCollected("santos");
    const list = await clubs.listForCollection("fake");
    expect(list.map((c) => [c.club.slug, c.externalId])).toEqual([
      ["remo", null],
      ["vasco", 20],
      ["santos", 10],
    ]);
  });

  it("removes clubs that left the list", async () => {
    await clubs.replaceAll([club("santos")], 2027);
    expect((await clubs.listForCollection("fake")).map((c) => c.club.slug)).toEqual(["santos"]);
  });

  it("stores a move once, even with an unknown side", async () => {
    const move = transfer({ from: { externalId: null, name: "Free agent", logoUrl: null } });
    expect(await transfers.upsertMany([move])).toBe(1);
    expect(await transfers.upsertMany([move, { ...move, playerName: "Renamed" }])).toBe(0);
  });

  it("keeps a player's Transfermarkt id and updates it on the next run", async () => {
    const move = transfer({ from: { externalId: 10, name: "Santos", logoUrl: null } });
    await transfers.upsertMany([move]);
    expect((await transfers.findByClub("santos", "2026-01-01"))[0].playerTransfermarktId).toBeNull();

    await transfers.upsertMany([{ ...move, playerTransfermarktId: 363173 }]);
    expect((await transfers.findByClub("santos", "2026-01-01"))[0].playerTransfermarktId).toBe(363173);
  });

  it("keeps a player's position, even when the next report does not say it", async () => {
    const move = transfer({ from: { externalId: 10, name: "Santos", logoUrl: null } });
    await transfers.upsertMany([move]);
    expect((await transfers.findByClub("santos", "2026-01-01"))[0].playerPosition).toBeNull();

    await transfers.upsertMany([{ ...move, playerPosition: "striker" }]);
    expect((await transfers.findByClub("santos", "2026-01-01"))[0].playerPosition).toBe("striker");

    await transfers.upsertMany([move]);
    expect((await transfers.findByClub("santos", "2026-01-01"))[0].playerPosition).toBe("striker");
  });

  it("refuses a position the site does not know", async () => {
    const move = transfer({ from: { externalId: 10, name: "Santos", logoUrl: null }, playerPosition: "libero" as never });
    await expect(transfers.upsertMany([move])).rejects.toThrow(/player_position/);
  });

  it("resolves tracked clubs in the read model", async () => {
    await transfers.upsertMany([
      transfer({ playerExternalId: 1, date: "2026-12-02", from: { externalId: 20, name: "Vasco DA Gama", logoUrl: null }, to: { externalId: 10, name: "Santos", logoUrl: null } }),
      transfer({ playerExternalId: 2, date: "2026-12-01", from: { externalId: 10, name: "Santos", logoUrl: null }, to: { externalId: 99, name: "Al Hilal", logoUrl: "h.png" } }),
    ]);

    const santos = await transfers.findByClub("santos", "2026-01-01");
    expect(santos.map((t) => [t.playerName, t.from.clubSlug, t.to.clubSlug])).toEqual([
      ["Player", "vasco", "santos"],
      ["Player", "santos", null],
    ]);
    expect(santos[0].from.name).toBe("vasco");
    expect(santos[0].to.logoUrl).toBe("santos.png");
    expect(santos[1].to).toEqual({ name: "Al Hilal", logoUrl: "h.png", clubSlug: null });

    expect(await transfers.findLatest({ limit: 10, since: "2026-01-01", division: "B" })).toEqual([]);
    expect((await transfers.findLatest({ limit: 1, since: "2026-01-01" })).map((t) => t.date)).toEqual(["2026-12-02"]);

    const counts = await transfers.countByClub("A", "2026-01-01");
    expect(counts.find((c) => c.slug === "santos")).toMatchObject({ arrivals: 1, departures: 1 });
    expect(counts.find((c) => c.slug === "vasco")).toMatchObject({ arrivals: 0, departures: 1 });
  });

  it("shows curated moves by club slug, with their announcement link", async () => {
    await transfers.upsertMany([
      transfer({
        source: "curation",
        playerExternalId: 7,
        playerName: "Kaká",
        from: { externalId: null, name: "Nacional-PB", logoUrl: null },
        to: { externalId: null, name: null, logoUrl: null, clubSlug: "remo" },
        sourceUrl: "https://example.com/kaka",
      }),
    ]);

    const remo = await transfers.findByClub("remo", "2026-01-01");
    expect(remo.map((t) => [t.playerName, t.from.name, t.to.clubSlug, t.sourceUrl])).toEqual([
      ["Kaká", "Nacional-PB", "remo", "https://example.com/kaka"],
    ]);
    expect((await transfers.countByClub("B", "2026-01-01")).find((c) => c.slug === "remo")).toMatchObject({ arrivals: 1 });
  });

  it("hides another source's copy of a curated move", async () => {
    await transfers.upsertMany([
      transfer({ playerName: "Pedro Rocha", from: { externalId: 20, name: "Vasco", logoUrl: null }, to: { externalId: 10, name: "Santos", logoUrl: null } }),
      transfer({
        source: "curation",
        playerName: "pedro rocha",
        from: { externalId: null, name: null, logoUrl: null, clubSlug: "vasco" },
        to: { externalId: null, name: null, logoUrl: null, clubSlug: "santos" },
      }),
    ]);

    const santos = await transfers.findByClub("santos", "2026-01-01");
    expect(santos.map((t) => t.playerName)).toEqual(["pedro rocha"]);
    expect((await transfers.countByClub("A", "2026-01-01")).find((c) => c.slug === "santos")).toMatchObject({ arrivals: 1 });
  });

  it("hides a move from the site, keeps it hidden when its source reports it again, and restores it", async () => {
    const move = transfer({ playerName: "Rafael", from: { externalId: 20, name: "Vasco", logoUrl: null }, to: { externalId: 10, name: "Santos", logoUrl: null } });
    await transfers.upsertMany([move]);
    const [listed] = await transfers.listForReview({ since: "2026-01-01" });
    expect(listed).toMatchObject({ playerName: "Rafael", source: "fake", hidden: false, to: { clubSlug: "santos" } });

    expect(await transfers.setHidden(listed.id, true)).toBe(true);
    await transfers.upsertMany([move]);

    expect(await transfers.findByClub("santos", "2026-01-01")).toEqual([]);
    expect(await transfers.findLatest({ limit: 10, since: "2026-01-01" })).toEqual([]);
    expect((await transfers.countByClub("A", "2026-01-01")).find((c) => c.slug === "santos")).toMatchObject({ arrivals: 0 });
    expect(await transfers.listForReview({ since: "2026-01-01", clubSlug: "santos" })).toMatchObject([{ id: listed.id, hidden: true }]);

    await transfers.setHidden(listed.id, false);
    expect((await transfers.findByClub("santos", "2026-01-01")).map((t) => t.playerName)).toEqual(["Rafael"]);
    expect(await transfers.setHidden("999999", true)).toBe(false);
  });

  it("keeps another source's copy off the site when its curated move is hidden", async () => {
    await transfers.upsertMany([
      transfer({ playerName: "Pedro Rocha", from: { externalId: 20, name: "Vasco", logoUrl: null }, to: { externalId: 10, name: "Santos", logoUrl: null } }),
      transfer({
        source: "curation",
        playerName: "Pedro Rocha",
        from: { externalId: null, name: null, logoUrl: null, clubSlug: "vasco" },
        to: { externalId: null, name: null, logoUrl: null, clubSlug: "santos" },
      }),
    ]);
    const review = await transfers.listForReview({ since: "2026-01-01" });
    expect(review.map((t) => t.source)).toEqual(["curation"]);

    await transfers.setHidden(review[0].id, true);
    expect(await transfers.findByClub("santos", "2026-01-01")).toEqual([]);
  });

  it("saves an edit that the source's next report does not overwrite", async () => {
    const move = transfer({ playerName: "Rafa", kind: "fee", feeText: "€ 1M", from: { externalId: 20, name: "Vasco", logoUrl: "v.png" }, to: { externalId: 10, name: "Santos", logoUrl: null } });
    await transfers.upsertMany([move]);
    const [listed] = await transfers.listForReview({ since: "2026-01-01" });

    const saved = await transfers.update(listed.id, {
      playerName: "Rafael Silva",
      date: "2026-12-02",
      kind: "loan",
      from: { clubSlug: null, name: "Al Hilal" },
      to: { clubSlug: "remo", name: null },
      playerTransfermarktId: 363173,
      playerPosition: "left_back",
      sourceUrl: "https://example.com/rafael",
    });
    expect(saved).toBe(true);
    expect(await transfers.upsertMany([move])).toBe(0);

    expect(await transfers.findById(listed.id)).toMatchObject({
      playerName: "Rafael Silva",
      date: "2026-12-02",
      kind: "loan",
      feeText: null,
      playerTransfermarktId: 363173,
      playerPosition: "left_back",
      sourceUrl: "https://example.com/rafael",
      from: { name: "Al Hilal", logoUrl: null, clubSlug: null },
      to: { clubSlug: "remo" },
    });
    expect(await transfers.findByClub("vasco", "2026-01-01")).toEqual([]);
    expect(await transfers.findByClub("santos", "2026-01-01")).toEqual([]);
    expect((await transfers.findByClub("remo", "2026-01-01")).map((t) => t.playerName)).toEqual(["Rafael Silva"]);
    expect(await transfers.update("999999", { ...(await transfers.findById(listed.id))!, from: { clubSlug: null, name: "X" }, to: { clubSlug: "remo", name: null }, sourceUrl: null })).toBe(false);
    expect(await transfers.findById("999999")).toBeNull();
  });

  it("leaves out moves dated before `since`", async () => {
    await transfers.upsertMany([
      transfer({ playerExternalId: 1, date: "2026-09-10", from: { externalId: 10, name: "Santos", logoUrl: null } }),
      transfer({ playerExternalId: 2, date: "2026-09-11", from: { externalId: 10, name: "Santos", logoUrl: null } }),
    ]);

    expect((await transfers.findByClub("santos", "2026-09-11")).map((t) => t.date)).toEqual(["2026-09-11"]);
    expect((await transfers.findLatest({ limit: 10, since: "2026-09-11" })).map((t) => t.date)).toEqual(["2026-09-11"]);
    const counts = await transfers.countByClub("A", "2026-09-11");
    expect(counts.find((c) => c.slug === "santos")).toMatchObject({ arrivals: 0, departures: 1 });
  });

  it("reports the end of the last successful run", async () => {
    expect(await runs.lastSuccessfulAt()).toBeNull();
    const id = await runs.start("fake");
    await runs.finish(id, { status: "failed", requestsUsed: 0, newTransfers: 0, message: "x" });
    expect(await runs.lastSuccessfulAt()).toBeNull();
    const ok = await runs.start("fake");
    await runs.finish(ok, { status: "ok", requestsUsed: 3, newTransfers: 2, message: null });
    expect(await runs.lastSuccessfulAt()).toBeInstanceOf(Date);
  });

  it("stores candidates once per news link and lists the pending ones, newest first", async () => {
    const news = (url: string | null, publishedAt: string | null) => ({
      clubSlug: "remo",
      direction: "arrival" as const,
      headline: "Remo anuncia o meia Fulano",
      sourceUrl: url,
      publishedAt,
      suggestedPlayerName: "Fulano",
    });

    expect(await candidates.addNew([news("https://a", "2026-12-01T10:00:00Z"), news("https://b", "2026-12-02T10:00:00Z")])).toBe(2);
    expect(await candidates.addNew([news("https://a", "2026-12-01T10:00:00Z")])).toBe(0);
    const manual = await candidates.create(news(null, null));
    const another = await candidates.create(news(null, null));
    expect(another.id).not.toBe(manual.id);

    const pending = await candidates.listPending();
    expect(pending.slice(2).map((c) => c.sourceUrl)).toEqual(["https://b", "https://a"]);
    expect(pending[2]).toMatchObject({ clubSlug: "remo", status: "detected", publishedAt: "2026-12-02T10:00:00.000Z" });

    await candidates.save({ ...pending[2], status: "rejected" });
    expect((await candidates.findById(pending[2].id))?.status).toBe("rejected");
    expect((await candidates.listPending()).map((c) => c.sourceUrl)).not.toContain("https://b");
    expect(await candidates.findById(999)).toBeNull();
  });
});
