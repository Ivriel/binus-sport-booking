"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { RotateCcw } from "lucide-react";
import { FormError } from "@/components/auth/FormError";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { PendingLabel } from "@/components/layout/PendingLabel";
import { useGuardedTransition } from "@/lib/use-guarded-transition";

type ResetResponse =
  | { ok: true; summary: { today: string; schedules: number; bookings: number } }
  | { error: string };

/** Tombol Reset Data Demo (khusus Admin) — memanggil POST /api/demo/reset setelah konfirmasi. */
export function ResetDemoButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, runGuarded] = useGuardedTransition();

  function reset() {
    setError(null);
    runGuarded(async () => {
      try {
        const response = await fetch("/api/demo/reset", { method: "POST" });
        const body = (await response.json().catch(() => null)) as ResetResponse | null;
        if (response.status === 401) {
          router.replace("/login?reason=expired");
          return;
        }
        if (!response.ok || !body || !("ok" in body)) {
          setError(body && "error" in body ? body.error : "Gagal mereset data demo. Coba lagi.");
          return;
        }
        setOpen(false);
        toast.success("Data demo dikembalikan ke kondisi awal", {
          description: `${body.summary.bookings} booking contoh dan ${body.summary.schedules} slot disinkronkan ke ${body.summary.today} (WIB).`,
        });
        router.refresh();
      } catch {
        setError("Koneksi terputus. Periksa jaringan lalu coba lagi.");
      }
    });
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        setOpen(next);
        if (!next) setError(null);
      }}
    >
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="sm" className="h-8 gap-1.5 px-2 text-xs text-ink-muted hover:text-ink">
          <RotateCcw className="size-3.5" strokeWidth={1.75} aria-hidden />
          Reset Data Demo
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="sm:max-w-md" onEscapeKeyDown={(event) => pending && event.preventDefault()}>
        <AlertDialogHeader>
          <AlertDialogTitle>Kembalikan semua data ke kondisi demo awal?</AlertDialogTitle>
          <AlertDialogDescription>
            Seluruh booking, perubahan fasilitas, jadwal, laporan, dan akun baru (JIT) akan dihapus lalu diisi ulang
            dengan data contoh Object Diagram 8.3a &amp; 8.3b sesuai tanggal hari ini (WIB). Sesi login Anda tetap aktif.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error ? <FormError message={error} /> : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Batal</AlertDialogCancel>
          <Button className="bg-brand text-white hover:bg-brand-hover" onClick={reset} disabled={pending}>
            <PendingLabel pending={pending} idle="Ya, Reset Data" busy="Mereset data…" />
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
