/** npm run db:migrate */
import path from "node:path";
import { migrate } from "@/shared/infrastructure/postgres/migrate";
import { createPool } from "@/shared/infrastructure/postgres/pool";
import { requireEnv } from "../env";

async function main() {
  const pool = createPool(requireEnv("DATABASE_URL"));
  try {
    const applied = await migrate(pool, path.join(process.cwd(), "db", "migrations"));
    applied.forEach((f) => console.log(`applied ${f}`));
    console.log("migrations up to date");
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
