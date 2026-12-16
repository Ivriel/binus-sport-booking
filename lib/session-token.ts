/**
 * Token bertanda tangan HMAC-SHA256 (NFR Security).
 * Modul murni (tanpa next/headers & tanpa DB) agar bisa dipakai di proxy.ts,
 * Server Actions, maupun Server Components.
 *
 * Format: base64url(JSON payload) + "." + base64url(HMAC-SHA256(payload, SESSION_SECRET))
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "binus_session";
export const SSO_PENDING_COOKIE = "binus_sso_pending";

/** Sesi login tepat 24 jam (UC-01 / FR-01). */
export const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
/** Batas waktu menyelesaikan langkah 2FA / Passkey setelah identitas diverifikasi. */
export const SSO_PENDING_TTL_MS = 5 * 60 * 1000;
/** Batas waktu menjawab CAPTCHA. */
export const CAPTCHA_TTL_MS = 5 * 60 * 1000;

export type SessionTokenPayload = {
  typ: "session";
  sub: string; // userId
  role: string;
  exp: number; // epoch ms, sama dengan users.session_expiry
};

export type SsoPendingPayload = {
  typ: "sso-pending";
  identifier: string; // BINUS ID atau email @binus.ac.id (sudah dinormalisasi)
  exp: number;
};

export type CaptchaPayload = {
  typ: "captcha";
  answerHash: string;
  nonce: string;
  exp: number;
};

type AnyPayload = SessionTokenPayload | SsoPendingPayload | CaptchaPayload;

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET belum diatur atau kurang dari 32 karakter (.env.local).");
  }
  return secret;
}

export function hmac(value: string): string {
  return createHmac("sha256", getSecret()).update(value).digest("base64url");
}

export function signToken(payload: AnyPayload): string {
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${body}.${hmac(body)}`;
}

/** Verifikasi tanda tangan, tipe token, dan masa berlaku. Mengembalikan null jika tidak sah. */
export function verifyToken<T extends AnyPayload>(
  token: string | undefined | null,
  typ: T["typ"],
  now: number = Date.now(),
): T | null {
  if (!token) return null;
  const [body, signature, extra] = token.split(".");
  if (!body || !signature || extra !== undefined) return null;

  const expected = Buffer.from(hmac(body));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as AnyPayload;
    if (payload.typ !== typ || typeof payload.exp !== "number" || payload.exp <= now) return null;
    return payload as T;
  } catch {
    return null;
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};
