/**
 * Sesi signed HTTP-only cookie (24 jam) + role guard server-side (FR-01, NFR Security).
 *
 * Sebuah sesi sah bila:
 *  1. cookie `binus_session` bertanda tangan HMAC valid dan belum melewati `exp`, dan
 *  2. `users.session_expiry` di database masih di masa depan dan tidak lebih awal dari
 *     `exp` token (logout mengosongkan `session_expiry` sehingga cookie lama langsung tidak sah).
 */
import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { User, UserRole } from "@/db/schema";
import { REGISTERED_USER_ROLES } from "@/lib/roles";
import { getUserById } from "@/lib/services/auth.service";
import {
  SESSION_COOKIE,
  sessionCookieOptions,
  signToken,
  verifyToken,
  type SessionTokenPayload,
} from "@/lib/session-token";

export type Session = {
  user: Pick<User, "userId" | "binusId" | "name" | "email" | "role">;
  expiresAt: Date;
};

// ---------------------------------------------------------------------------
// RBAC (PRD bagian 3)
// ---------------------------------------------------------------------------
export { REGISTERED_USER_ROLES };

export const ROUTE_ACCESS = {
  book: [...REGISTERED_USER_ROLES, "Admin"],
  history: REGISTERED_USER_ROLES,
  admin: ["Admin"],
  reports: ["Admin", "Facility Manager"],
} as const satisfies Record<string, readonly UserRole[]>;

export function roleHomePath(role: UserRole): string {
  if (role === "Admin") return "/admin/bookings";
  if (role === "Facility Manager") return "/reports";
  return "/book";
}

// ---------------------------------------------------------------------------
// Membaca sesi (dideduplikasi per request)
// ---------------------------------------------------------------------------
export const getSession = cache(async (): Promise<Session | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  // Validasi masa berlaku membaca jam saat ini; io() memastikan pembacaan itu terjadi saat
  // request (bukan saat prerender/runtime prefetch Cache Components).
  await io();
  const payload = verifyToken<SessionTokenPayload>(token, "session");
  if (!payload) return null;

  const user = await getUserById(payload.sub);
  if (!user?.sessionExpiry) return null;

  const dbExpiry = user.sessionExpiry.getTime();
  if (dbExpiry <= Date.now() || payload.exp > dbExpiry) return null;

  return {
    user: {
      userId: user.userId,
      binusId: user.binusId,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    expiresAt: new Date(payload.exp),
  };
});

/** True bila browser mengirim cookie sesi (sah atau tidak) — untuk membedakan "kedaluwarsa" vs "belum login". */
async function hasSessionCookie(): Promise<boolean> {
  return (await cookies()).has(SESSION_COOKIE);
}

/**
 * Guard untuk Server Components & Server Actions.
 * Tanpa sesi -> /login (dengan pesan kedaluwarsa bila cookie ada tapi tidak sah).
 * Peran tidak diizinkan -> dashboard sesuai peran.
 */
export async function requireSession(allowedRoles?: readonly UserRole[]): Promise<Session> {
  const session = await getSession();
  if (!session) {
    redirect((await hasSessionCookie()) ? "/login?reason=expired" : "/login");
  }
  if (allowedRoles && !allowedRoles.includes(session.user.role)) {
    redirect(roleHomePath(session.user.role));
  }
  return session;
}

// ---------------------------------------------------------------------------
// Menulis cookie (hanya dari Server Actions / Route Handlers)
// ---------------------------------------------------------------------------
export async function setSessionCookie(user: Pick<User, "userId" | "role">, expiresAt: Date): Promise<void> {
  const token = signToken({
    typ: "session",
    sub: user.userId,
    role: user.role,
    exp: expiresAt.getTime(),
  });
  (await cookies()).set(SESSION_COOKIE, token, { ...sessionCookieOptions, expires: expiresAt });
}

export async function clearSessionCookie(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}
