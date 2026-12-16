"use server";

import { redirect } from "next/navigation";
import { clearSessionCookie, getSession } from "@/lib/auth";
import { logout } from "@/lib/services/auth.service";

/** logout(): akhiri sesi di database + hapus cookie, lalu kembali ke /login. */
export async function logoutAction(): Promise<void> {
  const session = await getSession();
  if (session) {
    await logout(session.user.userId);
  }
  await clearSessionCookie();
  redirect("/login?reason=logout");
}
