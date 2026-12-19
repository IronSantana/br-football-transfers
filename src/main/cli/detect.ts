/**
 * npm run detect
 *
 * Reads the clubs' news feeds and stores likely moves for review in the admin panel.
 * Env: DATABASE_URL. News published before TRANSFER_WINDOW_START is skipped.
 */
import { TRANSFER_WINDOW_START } from "@/modules/transfers/domain/transfer-window";
import { createPool } from "@/shared/infrastructure/postgres/pool";
import { createDetector } from "../detector";
import { requireEnv } from "../env";

async function main() {
  const pool = createPool(requireEnv("DATABASE_URL"));
  try {
    const report = await createDetector(pool).execute(TRANSFER_WINDOW_START);
    console.log(`done: ${report.sitesRead} sites read, ${report.newCandidates} new candidates`);
    report.problems.forEach((p) => console.warn(`warning: ${p}`));
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
