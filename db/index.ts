/**
 * Pool node-postgres + instance Drizzle.
 * Driver `pg` (bukan neon-http) dipakai agar transaksi interaktif dengan
 * `SELECT ... FOR UPDATE` (lockSlot, FR-04/FR-05) didukung penuh.
 */
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { getPgConnectionOptions } from "./connection";
import * as schema from "./schema";

type GlobalWithPool = typeof globalThis & { __binusPgPool?: Pool };

function createPool(): Pool {
  const options = getPgConnectionOptions();
  return new Pool({
    ...options,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });
}

// Next.js dev (hot reload) mengevaluasi ulang modul; simpan Pool di globalThis
// agar tidak membuka koneksi baru ke Neon di setiap reload.
const globalForPool = globalThis as GlobalWithPool;
export const pool: Pool = globalForPool.__binusPgPool ?? createPool();
if (process.env.NODE_ENV !== "production") {
  globalForPool.__binusPgPool = pool;
}

export const db: NodePgDatabase<typeof schema> = drizzle(pool, { schema });
export type Database = typeof db;
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
export { schema };
