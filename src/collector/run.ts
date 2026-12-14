/**
 * Collector entry point: npm run collect
 *
 * 1. Syncs the tracked clubs from src/config/clubs.ts into the database.
 * 2. Resolves missing API-Football team ids (one search request per club, once).
 * 3. Fetches /transfers for each club, oldest-collected first, within the
 *    daily request budget, and upserts the moves dated on or after TRANSFERS_SINCE.
 *
 * Env: DATABASE_URL, API_FOOTBALL_KEY, optional API_FOOTBALL_MAX_REQUESTS (default 90),
 * TRANSFERS_SINCE (default 2026-01-01).
 */
import { CLUBS, SEASON, findClub } from "../config/clubs";
import { getPool } from "../lib/db";
import { ApiFootballClient, SOURCE, normalizeTransfers, pickTeam } from "./sources/apiFootball";
import * as store from "./store";

async function main() {
  const apiKey = process.env.API_FOOTBALL_KEY;
  if (!apiKey) throw new Error("API_FOOTBALL_KEY is not set");
  const budget = Number(process.env.API_FOOTBALL_MAX_REQUESTS ?? 90);
  const since = process.env.TRANSFERS_SINCE ?? "2026-01-01";

  const pool = getPool();
  const api = new ApiFootballClient(apiKey);
  const runId = await store.startRun(pool, SOURCE);
  const problems: string[] = [];
  let newTransfers = 0;

  const hasBudget = () => api.requestsUsed < budget && (api.remainingToday === null || api.remainingToday > 0);

  try {
    await store.syncClubs(pool, CLUBS, SEASON);
    const clubs = await store.listClubs(pool);

    for (const club of clubs) {
      if (club.api_football_id || !hasBudget()) continue;
      const cfg = findClub(club.slug)!;
      const team = pickTeam(await api.searchTeams(cfg.apiSearch), cfg.apiNames);
      if (team) {
        await store.setClubApiId(pool, club.slug, team.id, team.logo);
        club.api_football_id = team.id;
        console.log(`resolved ${club.slug} -> ${team.id} (${team.name})`);
      } else {
        problems.push(`no unique API team for ${club.slug}; pin apiFootballId in src/config/clubs.ts`);
      }
    }

    for (const club of clubs) {
      if (!club.api_football_id) continue;
      if (!hasBudget()) {
        problems.push("request budget used up; remaining clubs will be collected next run");
        break;
      }
      try {
        const items = await api.transfersByTeam(club.api_football_id);
        const records = normalizeTransfers(items, since);
        const added = await store.upsertTransfers(pool, records);
        await store.markCollected(pool, club.slug);
        newTransfers += added;
        console.log(`${club.slug}: ${records.length} moves since ${since}, ${added} new`);
      } catch (err) {
        problems.push(`${club.slug}: ${(err as Error).message}`);
      }
    }

    const status = problems.length ? "partial" : "ok";
    await store.finishRun(pool, runId, status, api.requestsUsed, newTransfers, problems.join("\n") || null);
    console.log(`done: ${status}, ${api.requestsUsed} requests, ${newTransfers} new transfers`);
    problems.forEach((p) => console.warn(`warning: ${p}`));
  } catch (err) {
    await store.finishRun(pool, runId, "failed", api.requestsUsed, newTransfers, (err as Error).message);
    throw err;
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
