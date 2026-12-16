"use client";

import { useState } from "react";
import type { FacilityStatus } from "@/db/schema";
import { setFacilityStatusAction } from "@/app/(portal)/admin/facilities/actions";
import type { FacilityStatusResult } from "@/lib/services/facility.service";
import { FormError } from "@/components/auth/FormError";
import { BookingStatusBadge } from "@/components/booking/BookingStatusBadge";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { PendingLabel } from "@/components/layout/PendingLabel";
import { useGuardedTransition } from "@/lib/use-guarded-transition";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS: { value: FacilityStatus; description: string }[] = [
  { value: "Active", description: "Dibuka kembali; slot Blocked ke depan menjadi Available." },
  { value: "Maintenance", description: "Perbaikan; slot Available ke depan menjadi Blocked." },
  { value: "Cleaning", description: "Pembersihan; slot Available ke depan menjadi Blocked." },
  { value: "Inactive", description: "Nonaktif (soft delete); disembunyikan dari pemesanan, riwayat tetap utuh." },
];

type Props = {
  facility: { facilityId: string; facilityName: string; status: FacilityStatus; upcomingActiveBookings: number } | null;
  onOpenChange: (open: boolean) => void;
  onChanged: (result: FacilityStatusResult) => void;
};

/** UC-08 setStatus (State Machine 9.3b) — konfirmasi via AlertDialog. */
export function FacilityStatusDialog({ facility, onOpenChange, onChanged }: Props) {
  return (
    <AlertDialog open={facility !== null} onOpenChange={onOpenChange}>
      {facility ? (
        <StatusBody key={facility.facilityId} facility={facility} onClose={() => onOpenChange(false)} onChanged={onChanged} />
      ) : null}
    </AlertDialog>
  );
}

function StatusBody({
  facility,
  onClose,
  onChanged,
}: {
  facility: NonNullable<Props["facility"]>;
  onClose: () => void;
  onChanged: Props["onChanged"];
}) {
  const [target, setTarget] = useState<FacilityStatus>(facility.status === "Active" ? "Maintenance" : "Active");
  const [error, setError] = useState<string | null>(null);
  const [pending, runGuarded] = useGuardedTransition();

  function confirm() {
    setError(null);
    runGuarded(async () => {
      try {
        const result = await setFacilityStatusAction(facility.facilityId, target);
        if (!result.ok) {
          setError(result.message);
          return;
        }
        onChanged(result.result);
        onClose();
      } catch {
        setError("Koneksi terputus. Periksa jaringan lalu coba lagi.");
      }
    });
  }

  const deactivating = target !== "Active";

  return (
    <AlertDialogContent className="sm:max-w-md" onEscapeKeyDown={(event) => pending && event.preventDefault()}>
      <AlertDialogHeader>
        <AlertDialogTitle>Ubah status {facility.facilityName}</AlertDialogTitle>
        <AlertDialogDescription>
          Status saat ini <BookingStatusBadge status={facility.status} />. Perubahan berlaku untuk slot hari ini dan ke
          depan.
        </AlertDialogDescription>
      </AlertDialogHeader>

      {error ? <FormError message={error} /> : null}

      <div role="radiogroup" aria-label="Status baru" className="grid gap-2">
        {STATUS_OPTIONS.filter((option) => option.value !== facility.status).map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={target === option.value}
            onClick={() => setTarget(option.value)}
            disabled={pending}
            className={cn(
              "flex items-start gap-3 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors duration-150",
              target === option.value ? "border-brand bg-brand/5" : "border-line hover:bg-slate-50",
            )}
          >
            <span
              className={cn(
                "mt-1 size-3.5 shrink-0 rounded-full border",
                target === option.value ? "border-[4px] border-brand" : "border-slate-300",
              )}
              aria-hidden
            />
            <span className="min-w-0 space-y-0.5">
              <BookingStatusBadge status={option.value} />
              <span className="block text-xs text-ink-muted">{option.description}</span>
            </span>
          </button>
        ))}
      </div>

      {deactivating && facility.upcomingActiveBookings > 0 ? (
        <p className="rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs text-[#92400E]">
          {facility.upcomingActiveBookings} booking Confirmed/Modified mendatang di lapangan ini tidak dibatalkan
          otomatis. Tangani lewat Kelola Booking (pindahkan atau batalkan dengan alasan).
        </p>
      ) : null}

      <AlertDialogFooter>
        <AlertDialogCancel disabled={pending}>Batal</AlertDialogCancel>
        <Button className="bg-brand text-white hover:bg-brand-hover" onClick={confirm} disabled={pending}>
          <PendingLabel pending={pending} idle={`Ubah ke ${target}`} busy="Mengubah status…" />
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  );
}
