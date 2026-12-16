/**
 * Memuat environment variable untuk skrip CLI (drizzle-kit, tsx db/seed.ts).
 * Next.js memuat `.env.local` sendiri; file ini hanya untuk proses di luar Next.
 * Urutan: `.env.local` (prioritas) lalu fallback `.env`. dotenv tidak menimpa
 * variabel yang sudah ada, jadi nilai `.env.local` selalu menang.
 */
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });
config({ path: ".env", quiet: true });
