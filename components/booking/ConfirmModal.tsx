"use client";

import { Loader2 } from "lucide-react";
import type { BookingSummary } from "@/lib/services/booking.service";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Props = {
  summary: BookingSummary | null;
  open: boolean;
  pending: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
};

/**
 * Modal Konfirmasi Pemesanan (UC-04 / FR-12, langkah 4–5).
 * Menutup modal tidak menulis apa pun ke database, sehingga slot tidak terkunci.
 */
export function ConfirmModal({ summary, open, pending, onOpenChange, onConfirm }: Props) {
  return (
    <Dialog open={open} onOpenChange={(next) => (pending ? undefined : onOpenChange(next))}>
      <DialogContent className="sm:max-w-md" showCloseButton={!pending}>
        <DialogHeader>
          <DialogTitle>Konfirmasi Pemesanan</DialogTitle>
          <DialogDescription>Periksa detail berikut sebelum pemesanan disimpan.</DialogDescription>
        </DialogHeader>

        {summary ? (
          <dl className="divide-y divide-line rounded-lg border border-line text-sm">
            <Row label="Lapangan" value={summary.facilityName} />
            <Row label="Tanggal" value={summary.dateLabel} />
            <Row
              label="Slot waktu"
              value={
                <span className="tabular-nums">
                  {summary.startTime}–{summary.endTime} WIB <span className="text-ink-muted">(1 jam)</span>
                </span>
              }
            />
            <Row label="Pemesan" value={summary.bookerName} />
          </dl>
        ) : null}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
            Batal
          </Button>
          <Button className="bg-brand text-white hover:bg-brand-hover" onClick={onConfirm} disabled={pending || !summary}>
            {pending ? <Loader2 className="animate-spin" strokeWidth={1.75} aria-hidden /> : null}
            Konfirmasi Pemesanan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[7.5rem_1fr] gap-3 px-3 py-2.5">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="font-medium text-ink">{value}</dd>
    </div>
  );
}
