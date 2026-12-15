/**
 * npm run collect
 *
 * Env: DATABASE_URL, API_FOOTBALL_KEY, optional API_FOOTBALL_MAX_REQUESTS (default 90),
 * API_FOOTBALL_BASE_URL (for tests). Moves before TRANSFER_WINDOW_START are skipped.
 */
import { CLUBS, SEASON } from "@/modules/clubs/domain/season-clubs";
import { TRANSFER_WINDOW_START } from "@/modules/transfers/domain/transfer-window";
import { createPool } from "@/shared/infrastructure/postgres/pool";
import { createCollector } from "../collector";
import { requireEnv } from "../env";

async function main() {
  const pool = createPool(requireEnv("DATABASE_URL"));
  try {
    const collector = createCollector(pool, {
      apiKey: requireEnv("API_FOOTBALL_KEY"),
      apiBaseUrl: process.env.API_FOOTBALL_BASE_URL,
      maxRequests: Number(process.env.API_FOOTBALL_MAX_REQUESTS ?? 90),
    });
    const result = await collector.execute({
      clubs: CLUBS,
      season: SEASON,
      since: TRANSFER_WINDOW_START,
    });
    console.log(`done: ${result.status}, ${result.requestsUsed} requests, ${result.newTransfers} new transfers`);
    result.message?.split("\n").forEach((m) => console.warn(`warning: ${m}`));
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
