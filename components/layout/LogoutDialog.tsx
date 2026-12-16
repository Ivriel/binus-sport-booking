"use client";

import { Loader2, LogOut } from "lucide-react";
import { useFormStatus } from "react-dom";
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

function ConfirmLogoutButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="bg-brand text-white hover:bg-brand-hover" disabled={pending}>
      {pending ? <Loader2 className="animate-spin" strokeWidth={1.75} aria-hidden /> : null}
      Ya, Keluar
    </Button>
  );
}

/** Tombol Keluar + konfirmasi AlertDialog; logout baru terjadi setelah "Ya, Keluar". */
export function LogoutDialog() {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" className="h-9 w-full justify-center text-ink-muted hover:text-ink">
          <LogOut strokeWidth={1.75} aria-hidden />
          Keluar
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Keluar dari BINUS Sports?</AlertDialogTitle>
          <AlertDialogDescription>
            Sesi login aktif Anda akan diakhiri. Untuk kembali, Anda perlu masuk lagi melalui Microsoft SSO.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <form action={logoutAction}>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <ConfirmLogoutButton />
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
