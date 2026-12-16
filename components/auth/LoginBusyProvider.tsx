"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

type LoginBusyContext = {
  busy: string | null;
  claim: (key: string, event?: { preventDefault: () => void }) => boolean;
  release: (key: string) => void;
};

const Context = createContext<LoginBusyContext | null>(null);

/**
 * Kunci bersama halaman /login: selama satu aksi (SSO, 2FA/Passkey, atau salah satu akun
 * demo) diproses, semua tombol aksi lain ikut nonaktif agar tidak terjadi submit ganda.
 * Kunci ref bersifat sinkron sehingga kebal double-click sebelum React sempat re-render.
 */
export function LoginBusyProvider({ children }: { children: React.ReactNode }) {
  const lockRef = useRef<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const claim = useCallback((key: string, event?: { preventDefault: () => void }) => {
    if (lockRef.current !== null) {
      event?.preventDefault(); // membatalkan form action React 19
      return false;
    }
    lockRef.current = key;
    setBusy(key);
    return true;
  }, []);

  const release = useCallback((key: string) => {
    if (lockRef.current !== key) return;
    lockRef.current = null;
    setBusy(null);
  }, []);

  const value = useMemo(() => ({ busy, claim, release }), [busy, claim, release]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

/**
 * Hubungkan satu form ke kunci bersama. `pending` = status aksi form tersebut; kunci dilepas
 * otomatis saat `pending` kembali false (aksi selesai/gagal). Pada sukses yang me-redirect,
 * `pending` tetap true sampai halaman berpindah, sehingga tombol tetap terkunci.
 */
export function useLoginBusy(key: string, pending: boolean) {
  const context = useContext(Context);
  if (!context) throw new Error("useLoginBusy harus dipakai di dalam <LoginBusyProvider>.");
  const { busy, claim, release } = context;

  useEffect(() => {
    if (!pending) release(key);
  }, [pending, key, release]);

  return {
    /** Ada aksi login apa pun yang sedang berjalan. */
    locked: busy !== null || pending,
    onSubmit: (event: React.FormEvent) => claim(key, event),
  };
}
