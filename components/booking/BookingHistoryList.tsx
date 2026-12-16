"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarDays, Clock, Info } from "lucide-react";
import type { BookingStatus, UserRole } from "@/db/schema";
import { FormError } from "@/components/auth/FormError";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookingStatusBadge } from "./BookingStatusBadge";
import { CancelBookingDialog } from "./CancelBookingDialog";

export type HistoryRow = {
  bookingId: string;
  facilityName: string;
  dateLabel: string;
  startTime: string;
  endTime: string;
  bookingStatus: BookingStatus;
  createdLabel: string;
  actionReason: string | null;
  modifiedByName: string | null;
  modifiedByRole: UserRole | null;
  hasStarted: boolean;
  canCancel: boolean;
};

type Props = { upcoming: HistoryRow[]; past: HistoryRow[] };

/** UC-07 View Booking History (FR-08): tab Akan Datang & Riwayat Lalu + pembatalan mandiri (UC-06). */
export function BookingHistoryList({ upcoming, past }: Props) {
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      {error ? <FormError message={error} /> : null}
      <Tabs defaultValue="upcoming" className="gap-4">
        <TabsList className="w-full sm:w-fit">
          <TabsTrigger value="upcoming" className="flex-1 sm:flex-none">
            Akan Datang <span className="tabular-nums text-ink-muted">({upcoming.length})</span>
          </TabsTrigger>
          <TabsTrigger value="past" className="flex-1 sm:flex-none">
            Riwayat Lalu <span className="tabular-nums text-ink-muted">({past.length})</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming">
          {upcoming.length === 0 ? (
            <EmptyState
              message="Belum ada pemesanan yang akan datang."
              action={
                <Button asChild size="sm" className="bg-brand text-white hover:bg-brand-hover">
                  <Link href="/book">Pesan Lapangan</Link>
                </Button>
              }
            />
          ) : (
            <BookingRows rows={upcoming} onError={setError} />
          )}
        </TabsContent>
        <TabsContent value="past">
          {past.length === 0 ? (
            <EmptyState message="Belum ada riwayat pemesanan." />
          ) : (
            <BookingRows rows={past} onError={setError} />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function BookingRows({ rows, onError }: { rows: HistoryRow[]; onError: (message: string) => void }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-white">
      {rows.map((row) => (
        <li key={row.bookingId} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-ink-muted tabular-nums">{row.bookingId}</span>
              <BookingStatusBadge status={row.bookingStatus} />
            </div>
            <p className="text-sm font-semibold text-ink">{row.facilityName}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted">
              <span className="flex items-center gap-1.5">
                <CalendarDays className="size-4" strokeWidth={1.75} aria-hidden />
                {row.dateLabel}
              </span>
              <span className="flex items-center gap-1.5 tabular-nums">
                <Clock className="size-4" strokeWidth={1.75} aria-hidden />
                {row.startTime}–{row.endTime} WIB
              </span>
            </div>
            <p className="text-xs text-ink-muted">Dibuat {row.createdLabel}</p>
            <ReasonNote row={row} />
          </div>

          {row.bookingStatus === "Confirmed" || row.bookingStatus === "Modified" ? (
            <div className="flex shrink-0 flex-col items-start gap-1.5 sm:items-end">
              {row.canCancel ? (
                <CancelBookingDialog
                  bookingId={row.bookingId}
                  facilityName={row.facilityName}
                  whenLabel={`${row.dateLabel} ${row.startTime}–${row.endTime} WIB`}
                  onError={onError}
                />
              ) : (
                <>
                  <Button variant="outline" size="sm" disabled>
                    Batalkan Pesanan
                  </Button>
                  <p className="max-w-56 text-xs text-ink-muted sm:text-right">
                    Tidak dapat dibatalkan setelah waktu bermain dimulai (FR-06)
                  </p>
                </>
              )}
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/** Transparansi FR-10: alasan admin (Modified/Cancelled) atau alasan penolakan sistem (Rejected). */
function ReasonNote({ row }: { row: HistoryRow }) {
  if (!row.actionReason) return null;
  const title = row.modifiedByName
    ? `${row.bookingStatus === "Modified" ? "Diubah" : "Dibatalkan"} oleh ${row.modifiedByName}${row.modifiedByRole ? ` (${row.modifiedByRole})` : ""}`
    : row.bookingStatus === "Rejected"
      ? "Ditolak sistem"
      : "Catatan";
  return (
    <div className="flex items-start gap-2 rounded-md border border-line bg-canvas px-3 py-2 text-sm">
      <Info className="mt-0.5 size-4 shrink-0 text-ink-muted" strokeWidth={1.75} aria-hidden />
      <p className="min-w-0 text-ink">
        <span className="font-medium">{title}:</span> <span className="break-words">{row.actionReason}</span>
      </p>
    </div>
  );
}

function EmptyState({ message, action }: { message: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-line bg-white px-4 py-10 text-center">
      <p className="text-sm text-ink-muted">{message}</p>
      {action}
    </div>
  );
}
