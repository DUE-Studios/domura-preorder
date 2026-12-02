import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;

const globalForDb = globalThis as unknown as { __domuraPool?: Pool };

function createPool() {
  if (!connectionString) {
    // Tidak dilempar saat import agar build tetap jalan; query akan gagal sampai DATABASE_URL diatur.
    console.warn("[db] DATABASE_URL belum diatur.");
  }
  return new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
  });
}

const pool = globalForDb.__domuraPool ?? createPool();
if (process.env.NODE_ENV !== "production") globalForDb.__domuraPool = pool;

export const db = drizzle(pool, { schema });
export type DB = typeof db;
export type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
export { schema };
