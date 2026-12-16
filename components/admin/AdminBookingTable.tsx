"use client";

import { useState } from "react";
import { ArrowRightLeft, Info, XCircle } from "lucide-react";
import type { BookingStatus, UserRole } from "@/db/schema";
import { FormError } from "@/components/auth/FormError";
import { BookingStatusBadge } from "@/components/booking/BookingStatusBadge";
import { Button } from "@/components/ui/button";
import { AdminBookingActionDialog, type BookingAction, type ManagedBooking } from "./AdminBookingActionDialog";

export type AdminBookingRow = ManagedBooking & {
  userRole: UserRole;
  bookingStatus: BookingStatus;
  createdLabel: string;
  actionReason: string | null;
  modifiedByName: string | null;
  canManage: boolean;
};

type Props = {
  rows: AdminBookingRow[];
  facilities: { facilityId: string; facilityName: string }[];
  minDate: string;
  maxDate: string;
};

/** UC-09: seluruh catatan booking lintas pengguna — tabel (desktop) / kartu tumpuk (mobile). */
export function AdminBookingTable({ rows, facilities, minDate, maxDate }: Props) {
  const [action, setAction] = useState<BookingAction | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (rows.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-line bg-white px-4 py-10 text-center text-sm text-ink-muted">
        Tidak ada booking yang cocok dengan filter.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {error ? <FormError message={error} /> : null}

      <div className="hidden overflow-hidden rounded-lg border border-line bg-white md:block">
        <table className="w-full text-sm">
          <thead className="bg-canvas text-left">
            <tr className="border-b border-line">
              {["Booking", "Pemesan", "Jadwal", "Status", ""].map((head) => (
                <th key={head} className="px-4 py-3 text-xs font-medium tracking-wider text-slate-600 uppercase">
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => (
              <tr key={row.bookingId} className="align-top">
                <td className="px-4 py-3">
                  <p className="font-mono text-xs text-ink tabular-nums">{row.bookingId}</p>
                  <p className="text-xs text-ink-muted">Dibuat {row.createdLabel}</p>
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium text-ink">{row.userName}</p>
                  <p className="text-xs text-ink-muted">{row.userRole}</p>
                </td>
                <td className="px-4 py-3">
                  <p className="text-ink">{row.facilityName}</p>
                  <p className="text-xs text-ink-muted tabular-nums">
                    {row.dateLabel} · {row.startTime}–{row.endTime}
                  </p>
                </td>
                <td className="max-w-72 px-4 py-3">
                  <BookingStatusBadge status={row.bookingStatus} />
                  <Reason row={row} />
                </td>
                <td className="px-4 py-3">
                  <Actions row={row} onAction={setAction} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 md:hidden">
        {rows.map((row) => (
          <li key={row.bookingId} className="space-y-2 rounded-lg border border-line bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs text-ink-muted tabular-nums">{row.bookingId}</span>
              <BookingStatusBadge status={row.bookingStatus} />
            </div>
            <p className="text-sm font-semibold text-ink">{row.facilityName}</p>
            <p className="text-sm text-ink-muted tabular-nums">
              {row.dateLabel} · {row.startTime}–{row.endTime} WIB
            </p>
            <p className="text-sm text-ink">
              {row.userName} <span className="text-xs text-ink-muted">({row.userRole})</span>
            </p>
            <Reason row={row} />
            <Actions row={row} onAction={setAction} />
          </li>
        ))}
      </ul>

      <AdminBookingActionDialog
        action={action}
        facilities={facilities}
        minDate={minDate}
        maxDate={maxDate}
        onOpenChange={(open) => (open ? undefined : setAction(null))}
        onError={setError}
      />
    </div>
  );
}

function Reason({ row }: { row: AdminBookingRow }) {
  if (!row.actionReason) return null;
  const by = row.modifiedByName ? `oleh ${row.modifiedByName}` : row.bookingStatus === "Rejected" ? "sistem" : "";
  return (
    <p className="mt-1.5 flex items-start gap-1.5 text-xs text-ink-muted">
      <Info className="mt-px size-3.5 shrink-0" strokeWidth={1.75} aria-hidden />
      <span className="min-w-0 break-words">
        {by ? <span className="font-medium text-ink">{by}: </span> : null}
        {row.actionReason}
      </span>
    </p>
  );
}

function Actions({ row, onAction }: { row: AdminBookingRow; onAction: (action: BookingAction) => void }) {
  if (!row.canManage) return null;
  return (
    <div className="flex gap-2 md:justify-end">
      <Button variant="outline" size="sm" className="flex-1 md:flex-none" onClick={() => onAction({ mode: "modify", booking: row })}>
        <ArrowRightLeft strokeWidth={1.75} aria-hidden />
        Ubah
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="flex-1 border-[#FECACA] text-[#991B1B] hover:bg-[#FEF2F2] hover:text-[#991B1B] md:flex-none"
        onClick={() => onAction({ mode: "cancel", booking: row })}
      >
        <XCircle strokeWidth={1.75} aria-hidden />
        Batalkan
      </Button>
    </div>
  );
}
