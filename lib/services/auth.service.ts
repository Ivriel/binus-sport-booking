/**
 * UC-01 Authenticate User (FR-01, NFR Security & Performance).
 * Simulated Microsoft SSO: CAPTCHA -> identitas BINUS -> 2FA/Passkey -> JIT provisioning -> sesi 24 jam.
 * Bukan OAuth Microsoft Entra ID asli (PRD bagian 2, Non-Tujuan).
 */
import "server-only";
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { and, eq, ne, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { users, type User } from "@/db/schema";
import {
  CAPTCHA_TTL_MS,
  SESSION_TTL_MS,
  hmac,
  signToken,
  verifyToken,
  type CaptchaPayload,
} from "@/lib/session-token";

/** NFR Performance & Security: kapasitas maksimum sesi aktif bersamaan. */
export const MAX_ACTIVE_SESSIONS = 300;
/** Kode OTP simulasi (ditampilkan terbuka di UI sebagai petunjuk demo). */
export const DEMO_OTP_CODE = "123456";

export class AuthError extends Error {
  constructor(
    message: string,
    readonly field?: "identifier" | "captchaAnswer" | "code",
  ) {
    super(message);
    this.name = "AuthError";
  }
}

// ---------------------------------------------------------------------------
// CAPTCHA matematika (divalidasi server, jawaban tidak pernah dikirim ke klien)
// ---------------------------------------------------------------------------
export type CaptchaChallenge = { question: string; token: string };

export function createCaptchaChallenge(): CaptchaChallenge {
  const a = randomInt(2, 20);
  const b = randomInt(1, 10);
  const useMinus = randomInt(0, 2) === 1 && a > b;
  const answer = useMinus ? a - b : a + b;
  const nonce = randomBytes(9).toString("base64url");
  const token = signToken({
    typ: "captcha",
    nonce,
    answerHash: hmac(`${nonce}:${answer}`),
    exp: Date.now() + CAPTCHA_TTL_MS,
  });
  return { question: `${a} ${useMinus ? "−" : "+"} ${b}`, token };
}

export function verifyCaptcha(token: string, answer: string): boolean {
  const payload = verifyToken<CaptchaPayload>(token, "captcha");
  if (!payload) return false;
  const expected = Buffer.from(payload.answerHash);
  const received = Buffer.from(hmac(`${payload.nonce}:${Number.parseInt(answer, 10)}`));
  return expected.length === received.length && timingSafeEqual(expected, received);
}

// ---------------------------------------------------------------------------
// Batas sesi aktif (< 300)
// ---------------------------------------------------------------------------
export async function countActiveSessions(excludeUserId?: string): Promise<number> {
  // Dibandingkan dengan jam server database (now()) agar konsisten antar instance.
  const isActive = sql`${users.sessionExpiry} > now()`;
  const condition = excludeUserId ? and(isActive, ne(users.userId, excludeUserId)) : isActive;
  const [row] = await db.select({ count: sql<number>`count(*)::int` }).from(users).where(condition);
  return row?.count ?? 0;
}

/** Tolak login baru bila sesi aktif (selain milik user ini) sudah mencapai 300. */
export async function checkActiveLimit(excludeUserId?: string): Promise<void> {
  const active = await countActiveSessions(excludeUserId);
  if (active >= MAX_ACTIVE_SESSIONS) {
    throw new AuthError(
      `Kapasitas layanan penuh (${active} / ${MAX_ACTIVE_SESSIONS} sesi aktif). Silakan coba beberapa saat lagi.`,
    );
  }
}

// ---------------------------------------------------------------------------
// authenticate(binusId, token) — langkah identitas
// ---------------------------------------------------------------------------
export async function findUserByIdentifier(identifier: string): Promise<User | undefined> {
  const [user] = await db
    .select()
    .from(users)
    .where(or(eq(users.binusId, identifier), eq(users.email, identifier)))
    .limit(1);
  return user;
}

export type AuthenticateResult = {
  identifier: string;
  displayName: string;
  email: string;
  isNewAccount: boolean;
  requiresSecondFactor: boolean;
};

/**
 * Verifikasi CAPTCHA + identitas BINUS. Akun belum terdaftar hanya boleh lewat
 * email `@binus.ac.id` (akan dibuat otomatis setelah 2FA berhasil — JIT provisioning).
 */
export async function authenticate(
  identifier: string,
  captchaToken: string,
  captchaAnswer: string,
): Promise<AuthenticateResult> {
  if (!verifyCaptcha(captchaToken, captchaAnswer)) {
    throw new AuthError("Jawaban CAPTCHA salah atau kedaluwarsa. Coba soal yang baru.", "captchaAnswer");
  }

  const user = await findUserByIdentifier(identifier);
  await checkActiveLimit(user?.userId);

  if (user) {
    return {
      identifier,
      displayName: user.name,
      email: user.email,
      isNewAccount: false,
      requiresSecondFactor: user.isTwoFactorEnabled,
    };
  }

  if (!identifier.includes("@")) {
    throw new AuthError(
      "BINUS ID belum terdaftar. Masuk dengan email @binus.ac.id untuk aktivasi akun otomatis.",
      "identifier",
    );
  }

  return {
    identifier,
    displayName: nameFromEmail(identifier),
    email: identifier,
    isNewAccount: true,
    requiresSecondFactor: true,
  };
}

// ---------------------------------------------------------------------------
// verify2FAOrPasskey(code)
// ---------------------------------------------------------------------------
export function verify2FAOrPasskey(
  input: { method: "otp"; code: string } | { method: "passkey" },
): boolean {
  if (input.method === "passkey") {
    // Simulasi: tantangan Passkey dianggap berhasil ditandatangani perangkat.
    return true;
  }
  const expected = Buffer.from(DEMO_OTP_CODE);
  const received = Buffer.from(input.code);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

// ---------------------------------------------------------------------------
// Penerbitan sesi 24 jam (+ JIT provisioning)
// ---------------------------------------------------------------------------
export type IssuedSession = { user: User; expiresAt: Date };

function nameFromEmail(email: string): string {
  return email
    .split("@")[0]
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function shortId(): string {
  return randomBytes(4).toString("hex").toUpperCase().slice(0, 6);
}

/**
 * Selesaikan login: buat User baru (role Student) bila belum ada, lalu set
 * `sessionExpiry = now + 24 jam` (CRUDE C & U pada User).
 */
export async function completeSignIn(identifier: string): Promise<IssuedSession> {
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const existing = await findUserByIdentifier(identifier);
  await checkActiveLimit(existing?.userId);

  if (existing) {
    const [user] = await db
      .update(users)
      .set({ sessionExpiry: expiresAt })
      .where(eq(users.userId, existing.userId))
      .returning();
    return { user, expiresAt };
  }

  if (!identifier.includes("@")) {
    throw new AuthError("BINUS ID belum terdaftar.", "identifier");
  }

  // BINUS ID simulasi deterministik dari email (direktori Microsoft disimulasikan).
  const binusId = `MS${createHash("sha256").update(identifier).digest("hex").slice(0, 8).toUpperCase()}`;
  const [created] = await db
    .insert(users)
    .values({
      userId: `USR-${shortId()}`,
      binusId,
      name: nameFromEmail(identifier),
      email: identifier,
      role: "Student",
      isTwoFactorEnabled: true,
      sessionExpiry: expiresAt,
    })
    .onConflictDoUpdate({ target: users.email, set: { sessionExpiry: expiresAt } })
    .returning();
  return { user: created, expiresAt };
}

/** Jalur Akses Cepat Demo: langsung terbitkan sesi untuk akun demo yang sudah di-seed. */
export async function startDemoSession(userId: string): Promise<IssuedSession> {
  await checkActiveLimit(userId);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const [user] = await db
    .update(users)
    .set({ sessionExpiry: expiresAt })
    .where(eq(users.userId, userId))
    .returning();
  if (!user) {
    throw new AuthError("Akun demo belum tersedia. Jalankan seed database terlebih dahulu.");
  }
  return { user, expiresAt };
}

/** logout(): akhiri sesi di sisi server (sessionExpiry dikosongkan). */
export async function logout(userId: string): Promise<void> {
  await db.update(users).set({ sessionExpiry: null }).where(eq(users.userId, userId));
}

export async function getUserById(userId: string): Promise<User | undefined> {
  const [user] = await db.select().from(users).where(eq(users.userId, userId)).limit(1);
  return user;
}
