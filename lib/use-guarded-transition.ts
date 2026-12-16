"use client";

import { useCallback, useRef, useTransition } from "react";

/**
 * `useTransition` + kunci ref untuk aksi server (anti double-click / spam klik).
 * `isPending` React baru ter-render setelah event selesai, sehingga 2 klik sangat cepat
 * bisa lolos sebelum tombol `disabled`; ref dikunci secara sinkron di klik pertama dan
 * baru dilepas setelah aksi selesai. Klik berikutnya selama terkunci diabaikan.
 */
export function useGuardedTransition() {
  const [isPending, startTransition] = useTransition();
  const lockRef = useRef(false);

  const run = useCallback((action: () => Promise<void>): boolean => {
    if (lockRef.current) return false;
    lockRef.current = true;
    startTransition(async () => {
      try {
        await action();
      } finally {
        lockRef.current = false;
      }
    });
    return true;
  }, []);

  return [isPending, run] as const;
}

/**
 * Kunci sinkron untuk `<form action={...}>` (useActionState / useFormStatus):
 * panggil `claim(event)` di `onSubmit` — `preventDefault()` membatalkan aksi form React
 * bila masih ada submit yang berjalan; `release()` saat `pending` kembali false.
 */
export function useSubmitLock() {
  const lockRef = useRef(false);
  const claim = useCallback((event: React.FormEvent) => {
    if (lockRef.current) {
      event.preventDefault();
      return false;
    }
    lockRef.current = true;
    return true;
  }, []);
  const release = useCallback(() => {
    lockRef.current = false;
  }, []);
  return { claim, release };
}
