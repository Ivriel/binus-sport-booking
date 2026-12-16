/**
 * Pemeriksaan optimistis di depan halaman (Next.js 16 "Proxy", pengganti middleware).
 * Hanya memeriksa tanda tangan & masa berlaku cookie; validasi otoritatif
 * (sessionExpiry di DB + role guard) tetap dilakukan requireSession() di server.
 */
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifyToken, type SessionTokenPayload } from "@/lib/session-token";

const PROTECTED_PREFIXES = ["/book", "/history", "/admin", "/reports"];

function isProtected(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function proxy(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const valid = verifyToken<SessionTokenPayload>(token, "session") !== null;
  const { pathname } = request.nextUrl;

  // `/` tanpa sesi langsung ke /login (tanpa landing page). Dengan sesi, app/page.tsx
  // menentukan dashboard sesuai peran berdasarkan data DB.
  if (pathname === "/" && !valid) {
    const response = NextResponse.redirect(new URL("/login", request.url));
    if (token) response.cookies.delete(SESSION_COOKIE);
    return response;
  }

  if (isProtected(pathname) && !valid) {
    const url = new URL("/login", request.url);
    if (token) url.searchParams.set("reason", "expired");
    const response = NextResponse.redirect(url);
    if (token) response.cookies.delete(SESSION_COOKIE);
    return response;
  }

  const response = NextResponse.next();
  // Cookie kedaluwarsa / rusak dibersihkan agar tidak dikirim berulang kali.
  if (token && !valid) response.cookies.delete(SESSION_COOKIE);
  return response;
}

export const config = {
  matcher: ["/", "/login", "/book/:path*", "/history/:path*", "/admin/:path*", "/reports/:path*"],
};
