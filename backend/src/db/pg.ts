import { Pool } from "pg";

let pool: Pool | null = null;

export function getPgPool(): Pool {
  if (pool) {
    console.log("[db] reusing existing pool");
    return pool;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("[db] DATABASE_URL is missing!");
    throw new Error("DATABASE_URL is not set");
  }

  console.log(
    "[db] creating new pool with connection string ending in...",
    connectionString.slice(-5),
  );

  pool = new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 30_000,
  });

  return pool;
}
