"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { FIRST_LOGIN_COOKIE } from "@/lib/first-login";

function readCookie(name: string): string | null {
  const entry = document.cookie.split("; ").find((part) => part.startsWith(`${name}=`));
  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : null;
}

/**
 * Toast aktivasi pertama (UC-01 JIT provisioning): menampilkan BINUS ID baru (`BN00xxxxxxx`)
 * agar pengguna bisa login ulang memakai BINUS ID tersebut. Penanda cookie dihapus setelah
 * dibaca sehingga toast hanya muncul sekali; BINUS ID diambil dari sesi server, bukan cookie.
 */
export function FirstLoginNotice({ userId, binusId }: { userId: string; binusId: string }) {
  useEffect(() => {
    const flaggedUserId = readCookie(FIRST_LOGIN_COOKIE);
    if (flaggedUserId === null) return;
    document.cookie = `${FIRST_LOGIN_COOKIE}=; Max-Age=0; Path=/; SameSite=Lax`;
    if (flaggedUserId !== userId) return;
    toast.success(`Akun aktif. BINUS ID Anda: ${binusId}`, {
      id: "first-login",
      duration: 20_000,
      closeButton: true,
      description: `Simpan BINUS ID ini. Berikutnya Anda dapat masuk memakai ${binusId} atau email @binus.ac.id yang sama.`,
    });
  }, [userId, binusId]);

  return null;
}
