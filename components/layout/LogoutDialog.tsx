"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { logoutAction } from "@/app/(portal)/actions";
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
import { useGuardedTransition } from "@/lib/use-guarded-transition";
import { PendingLabel } from "./PendingLabel";

/**
 * Tombol Keluar + konfirmasi AlertDialog; logout baru terjadi setelah "Ya, Keluar".
 * Selama proses, dialog tidak bisa ditutup dan kedua tombol terkunci sampai redirect ke /login.
 */
export function LogoutDialog() {
  const [open, setOpen] = useState(false);
  const [pending, runGuarded] = useGuardedTransition();

  function confirmLogout() {
    // logoutAction me-redirect ke /login; transition tetap pending sampai halaman berpindah.
    runGuarded(async () => {
      await logoutAction();
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => (pending ? undefined : setOpen(next))}>
      <AlertDialogTrigger asChild>
        <Button variant="outline" className="h-9 w-full justify-center text-ink-muted hover:text-ink">
          <LogOut strokeWidth={1.75} aria-hidden />
          Keluar
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent onEscapeKeyDown={(event) => pending && event.preventDefault()}>
        <AlertDialogHeader>
          <AlertDialogTitle>Keluar dari BINUS Sports?</AlertDialogTitle>
          <AlertDialogDescription>
            Sesi login aktif Anda akan diakhiri. Untuk kembali, Anda perlu masuk lagi melalui Microsoft SSO.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Batal</AlertDialogCancel>
          <Button className="bg-brand text-white hover:bg-brand-hover" onClick={confirmLogout} disabled={pending}>
            <PendingLabel pending={pending} idle="Ya, Keluar" busy="Keluar…" />
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
