import { Pool } from "pg";

export function createPool(connectionString: string, max = 5): Pool {
  return new Pool({
    connectionString,
    max,
    ssl: /sslmode=require/.test(connectionString) ? { rejectUnauthorized: false } : undefined,
  });
}
