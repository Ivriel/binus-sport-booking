/**
 * Normalisasi connection string Neon untuk driver `pg` (node-postgres).
 *
 * Keputusan (lihat PROGRESS.md Tahap 1):
 * - Parameter `sslmode` & `channel_binding` dilepas dari URL lalu diganti opsi
 *   eksplisit: TLS terverifikasi penuh (`rejectUnauthorized: true`, setara
 *   `verify-full`) dan `enableChannelBinding` (SCRAM-SHA-256-PLUS) bila URL asli
 *   meminta `channel_binding=require`. Diuji berhasil ke Neon dari Windows.
 * - Ini menghindari SECURITY WARNING `pg` tentang alias `sslmode=require`.
 */
export type PgConnectionOptions = {
  connectionString: string;
  ssl: { rejectUnauthorized: boolean };
  enableChannelBinding: boolean;
};

export function readDatabaseUrl(): string {
  const raw = process.env.DATABASE_URL;
  if (!raw || raw.trim().length === 0) {
    throw new Error(
      "DATABASE_URL belum diatur. Isi di .env.local (lihat .env.example).",
    );
  }
  return raw.trim();
}

export function getPgConnectionOptions(): PgConnectionOptions {
  const url = new URL(readDatabaseUrl());
  const wantsChannelBinding = url.searchParams.get("channel_binding") === "require";
  url.searchParams.delete("sslmode");
  url.searchParams.delete("channel_binding");
  return {
    connectionString: url.toString(),
    ssl: { rejectUnauthorized: true },
    enableChannelBinding: wantsChannelBinding,
  };
}

/** URL untuk drizzle-kit: TLS terverifikasi penuh, tanpa parameter channel_binding. */
export function getMigrationUrl(): string {
  const url = new URL(readDatabaseUrl());
  url.searchParams.delete("channel_binding");
  url.searchParams.set("sslmode", "verify-full");
  return url.toString();
}
