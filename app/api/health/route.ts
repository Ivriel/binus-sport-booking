import { connection } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";

/** GET /api/health — cek koneksi Neon PostgreSQL (NFR System Availability). */
export async function GET() {
  await connection();
  const started = performance.now();
  try {
    await db.execute(sql`select 1`);
    return Response.json(
      {
        status: "ok",
        database: "connected",
        latencyMs: Math.round(performance.now() - started),
        checkedAt: new Date().toISOString(),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[health]", error);
    return Response.json(
      { status: "error", database: "unreachable", checkedAt: new Date().toISOString() },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
