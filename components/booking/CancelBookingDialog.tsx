"use client";

import { useState } from "react";
import { toast } from "sonner";
import { cancelBookingAction } from "@/app/(portal)/history/actions";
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

type Props = {
  bookingId: string;
  facilityName: string;
  whenLabel: string;
  onError: (message: string) => void;
};

/** Konfirmasi pembatalan mandiri (UC-06, Activity Diagram 7.3b). */
export function CancelBookingDialog({ bookingId, facilityName, whenLabel, onError }: Props) {
  const [open, setOpen] = useState(false);
  const [pending, runGuarded] = useGuardedTransition();

  function handleConfirm() {
    runGuarded(async () => {
      try {
        const result = await cancelBookingAction(bookingId);
        setOpen(false);
        if (result.ok) {
          toast.success(`Pemesanan ${result.bookingId} dibatalkan`, {
            description: `${result.summary}. Slot kembali Available.`,
          });
        } else {
          onError(result.message);
        }
      } catch {
        setOpen(false);
        onError("Koneksi terputus. Periksa jaringan lalu coba lagi.");
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => (pending ? undefined : setOpen(next))}>
      <AlertDialogTrigger asChild>
        <Button variant="outline" size="sm" className="border-[#FECACA] text-[#991B1B] hover:bg-[#FEF2F2] hover:text-[#991B1B]">
          Batalkan Pesanan
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent onEscapeKeyDown={(event) => pending && event.preventDefault()}>
        <AlertDialogHeader>
          <AlertDialogTitle>Batalkan pemesanan ini?</AlertDialogTitle>
          <AlertDialogDescription>
            <span className="font-mono">{bookingId}</span> · {facilityName}, {whenLabel}. Status berubah menjadi
            Cancelled dan slot dikembalikan menjadi Available untuk pengguna lain. Tindakan ini tidak dapat diurungkan.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Kembali</AlertDialogCancel>
          <Button className="bg-[#B91C1C] text-white hover:bg-[#991B1B]" onClick={handleConfirm} disabled={pending}>
            <PendingLabel pending={pending} idle="Ya, Batalkan" busy="Membatalkan…" />
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
