"use server";

/**
 * Server Actions UC-01 (Simulated Microsoft SSO + CAPTCHA + 2FA/Passkey + Akses Cepat Demo).
 * Semua input divalidasi ulang dengan Zod di server.
 */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { roleHomePath, setSessionCookie } from "@/lib/auth";
import { FIRST_LOGIN_COOKIE, FIRST_LOGIN_TTL_SECONDS } from "@/lib/first-login";
import {
  AuthError,
  authenticate,
  completeSignIn,
  createCaptchaChallenge,
  startDemoSession,
  verify2FAOrPasskey,
  type CaptchaChallenge,
  type IssuedSession,
} from "@/lib/services/auth.service";
import {
  SSO_PENDING_COOKIE,
  SSO_PENDING_TTL_MS,
  sessionCookieOptions,
  signToken,
  verifyToken,
  type SsoPendingPayload,
} from "@/lib/session-token";
import { quickDemoSchema, secondFactorSchema, startSsoSchema } from "@/lib/validators";

const GENERIC_ERROR = "Layanan autentikasi sedang bermasalah. Silakan coba lagi.";

export type IdentityState =
  | { status: "idle" }
  | { status: "error"; message: string; field?: "identifier" | "captchaAnswer" }
  | { status: "challenge"; displayName: string; email: string; isNewAccount: boolean };

export type FormErrorState = { status: "idle" } | { status: "error"; message: string };

function toErrorMessage(error: unknown): string {
  if (error instanceof AuthError) return error.message;
  console.error("[auth]", error);
  return GENERIC_ERROR;
}

export async function newCaptchaAction(): Promise<CaptchaChallenge> {
  return createCaptchaChallenge();
}

/** Langkah 1: CAPTCHA + BINUS ID / email (authenticate). */
export async function startSsoAction(_prev: IdentityState, formData: FormData): Promise<IdentityState> {
  const parsed = startSsoSchema.safeParse({
    identifier: formData.get("identifier"),
    captchaAnswer: formData.get("captchaAnswer"),
    captchaToken: formData.get("captchaToken"),
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue?.path[0] === "identifier" ? "identifier" : "captchaAnswer";
    return { status: "error", message: issue?.message ?? "Input tidak valid.", field };
  }

  try {
    const result = await authenticate(
      parsed.data.identifier,
      parsed.data.captchaToken,
      parsed.data.captchaAnswer,
    );
    const pending: SsoPendingPayload = {
      typ: "sso-pending",
      identifier: result.identifier,
      exp: Date.now() + SSO_PENDING_TTL_MS,
    };
    (await cookies()).set(SSO_PENDING_COOKIE, signToken(pending), {
      ...sessionCookieOptions,
      maxAge: SSO_PENDING_TTL_MS / 1000,
    });
    return {
      status: "challenge",
      displayName: result.displayName,
      email: result.email,
      isNewAccount: result.isNewAccount,
    };
  } catch (error) {
    const field =
      error instanceof AuthError && (error.field === "identifier" || error.field === "captchaAnswer")
        ? error.field
        : undefined;
    return { status: "error", message: toErrorMessage(error), field };
  }
}

/** Langkah 2: verifikasi 2FA (OTP 6 digit) atau Passkey, lalu terbitkan sesi 24 jam. */
export async function verifySecondFactorAction(_prev: FormErrorState, formData: FormData): Promise<FormErrorState> {
  const parsed = secondFactorSchema.safeParse({
    method: formData.get("method"),
    code: formData.get("code") ?? undefined,
  });
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Input tidak valid." };
  }

  const cookieStore = await cookies();
  const pending = verifyToken<SsoPendingPayload>(cookieStore.get(SSO_PENDING_COOKIE)?.value, "sso-pending");
  if (!pending) {
    return { status: "error", message: "Waktu verifikasi habis. Ulangi proses masuk dari awal." };
  }

  if (!verify2FAOrPasskey(parsed.data)) {
    return { status: "error", message: "Kode verifikasi salah. Periksa kembali kode 6 digit Anda." };
  }

  let issued: IssuedSession;
  try {
    issued = await completeSignIn(pending.identifier);
  } catch (error) {
    return { status: "error", message: toErrorMessage(error) };
  }

  cookieStore.delete(SSO_PENDING_COOKIE);
  await setSessionCookie(issued.user, issued.expiresAt);
  if (issued.isNewAccount) {
    // Aktivasi pertama: portal menampilkan toast berisi BINUS ID baru (BN00xxxxxxx).
    cookieStore.set(FIRST_LOGIN_COOKIE, issued.user.userId, {
      ...sessionCookieOptions,
      httpOnly: false,
      maxAge: FIRST_LOGIN_TTL_SECONDS,
    });
  }
  redirect(roleHomePath(issued.user.role));
}

/** Batalkan alur SSO yang sedang berjalan (kembali ke langkah 1). */
export async function cancelSsoAction(): Promise<void> {
  (await cookies()).delete(SSO_PENDING_COOKIE);
}

/** Akses Cepat Demo: 1 klik masuk sebagai Student / Admin / Facility Manager. */
export async function quickDemoLoginAction(_prev: FormErrorState, formData: FormData): Promise<FormErrorState> {
  const parsed = quickDemoSchema.safeParse({ userId: formData.get("userId") });
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Akun demo tidak dikenal." };
  }

  let issued: IssuedSession;
  try {
    issued = await startDemoSession(parsed.data.userId);
  } catch (error) {
    return { status: "error", message: toErrorMessage(error) };
  }

  await setSessionCookie(issued.user, issued.expiresAt);
  redirect(roleHomePath(issued.user.role));
}
