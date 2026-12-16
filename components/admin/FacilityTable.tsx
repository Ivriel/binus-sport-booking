"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Pencil, Plus, Power } from "lucide-react";
import type { FacilityStatus } from "@/db/schema";
import type { FacilitySavedResult, FacilityStatusResult } from "@/lib/services/facility.service";
import { BookingStatusBadge } from "@/components/booking/BookingStatusBadge";
import { Button } from "@/components/ui/button";
import { ActionNotice, type Notice } from "./ActionNotice";
import { FacilityFormDialog } from "./FacilityFormDialog";
import { FacilityStatusDialog } from "./FacilityStatusDialog";

export type FacilityRow = {
  facilityId: string;
  facilityName: string;
  operatingStartTime: string;
  operatingEndTime: string;
  status: FacilityStatus;
  updatedLabel: string;
  upcomingAvailable: number;
  upcomingBooked: number;
  upcomingBlocked: number;
  upcomingActiveBookings: number;
};

function savedNotice(result: FacilitySavedResult, mode: "add" | "edit"): Notice {
  const { created, deleted, retired, keptBooked } = result.schedule;
  const lines: string[] = [];
  if (created > 0) lines.push(`${created} slot baru dibuat (Available).`);
  if (deleted > 0) lines.push(`${deleted} slot Available di luar jam baru dihapus permanen.`);
  if (retired > 0) lines.push(`${retired} slot di luar jam baru memiliki riwayat booking sehingga diubah menjadi Blocked.`);
  if (keptBooked.length > 0) {
    const sample = keptBooked
      .slice(0, 3)
      .map((s) => `${s.date} ${s.startTime}–${s.endTime}`)
      .join(", ");
    lines.push(
      `${keptBooked.length} slot Booked di luar jam baru dipertahankan (${sample}${keptBooked.length > 3 ? ", …" : ""}).`,
    );
  }
  return {
    tone: keptBooked.length > 0 ? "warning" : "success",
    title: `${result.facilityName} (${result.facilityId}) ${mode === "add" ? "ditambahkan" : "diperbarui"}`,
    lines,
    link:
      keptBooked.length > 0
        ? { href: `/admin/bookings?facility=${result.facilityId}&status=Confirmed`, label: "Tangani di Kelola Booking" }
        : undefined,
  };
}

function statusNotice(result: FacilityStatusResult): Notice {
  const lines: string[] = [];
  if (result.slotsBlocked > 0) lines.push(`${result.slotsBlocked} slot Available ke depan diubah menjadi Blocked.`);
  if (result.slotsReleased > 0) lines.push(`${result.slotsReleased} slot Blocked ke depan dibuka kembali (Available).`);
  if (result.affectedBookings > 0) {
    lines.push(`${result.affectedBookings} booking Confirmed/Modified mendatang terdampak dan masih aktif.`);
  }
  return {
    tone: result.affectedBookings > 0 ? "warning" : "success",
    title: `${result.facilityName}: ${result.from} → ${result.to}`,
    lines,
    link:
      result.affectedBookings > 0
        ? { href: `/admin/bookings?facility=${result.facilityId}&status=All`, label: "Tangani booking terdampak" }
        : undefined,
  };
}

/** UC-08: tabel fasilitas (desktop) / kartu tumpuk (mobile) + aksi tambah, ubah, status. */
export function FacilityTable({ rows }: { rows: FacilityRow[] }) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<FacilityRow | null>(null);
  const [statusTarget, setStatusTarget] = useState<FacilityRow | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  function openAdd() {
    setEditing(null);
    setFormOpen(true);
  }
  function openEdit(row: FacilityRow) {
    setEditing(row);
    setFormOpen(true);
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-ink sm:text-lg">Daftar fasilitas</h2>
        <Button className="bg-brand text-white hover:bg-brand-hover" onClick={openAdd}>
          <Plus strokeWidth={1.75} aria-hidden />
          Tambah Fasilitas
        </Button>
      </div>

      {notice ? <ActionNotice notice={notice} onDismiss={() => setNotice(null)} /> : null}

      {/* Desktop: tabel */}
      <div className="hidden overflow-hidden rounded-lg border border-line bg-white md:block">
        <table className="w-full text-sm">
          <thead className="bg-canvas text-left">
            <tr className="border-b border-line">
              {["Fasilitas", "Jam operasional", "Status", "Slot ke depan", "Booking aktif", ""].map((head) => (
                <th key={head} className="px-4 py-3 text-xs font-medium tracking-wider text-slate-600 uppercase">
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => (
              <tr key={row.facilityId} className="align-top">
                <td className="px-4 py-3">
                  <p className="font-medium text-ink">{row.facilityName}</p>
                  <p className="font-mono text-xs text-ink-muted">{row.facilityId}</p>
                </td>
                <td className="px-4 py-3 tabular-nums text-ink">
                  {row.operatingStartTime}–{row.operatingEndTime}
                  <p className="text-xs text-ink-muted">Diubah {row.updatedLabel}</p>
                </td>
                <td className="px-4 py-3">
                  <BookingStatusBadge status={row.status} />
                </td>
                <td className="px-4 py-3">
                  <SlotCounts row={row} />
                </td>
                <td className="px-4 py-3 tabular-nums text-ink">{row.upcomingActiveBookings}</td>
                <td className="px-4 py-3">
                  <RowActions row={row} onEdit={openEdit} onStatus={setStatusTarget} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile: kartu tumpuk */}
      <ul className="space-y-3 md:hidden">
        {rows.map((row) => (
          <li key={row.facilityId} className="space-y-3 rounded-lg border border-line bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium text-ink">{row.facilityName}</p>
                <p className="font-mono text-xs text-ink-muted">{row.facilityId}</p>
              </div>
              <BookingStatusBadge status={row.status} />
            </div>
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <dt className="text-xs text-ink-muted">Jam operasional</dt>
                <dd className="tabular-nums text-ink">
                  {row.operatingStartTime}–{row.operatingEndTime}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Booking aktif</dt>
                <dd className="tabular-nums text-ink">{row.upcomingActiveBookings}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-ink-muted">Slot ke depan</dt>
                <dd>
                  <SlotCounts row={row} />
                </dd>
              </div>
            </dl>
            <RowActions row={row} onEdit={openEdit} onStatus={setStatusTarget} />
          </li>
        ))}
      </ul>

      <FacilityFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        facility={editing}
        onSaved={(result, mode) => {
          setNotice(savedNotice(result, mode));
          toast.success(mode === "add" ? "Fasilitas ditambahkan" : "Fasilitas diperbarui", {
            description: `${result.facilityName} (${result.facilityId})`,
          });
        }}
      />
      <FacilityStatusDialog
        facility={statusTarget}
        onOpenChange={(open) => (open ? undefined : setStatusTarget(null))}
        onChanged={(result) => {
          setNotice(statusNotice(result));
          toast.success(`Status ${result.facilityName} menjadi ${result.to}`);
        }}
      />
    </section>
  );
}

function SlotCounts({ row }: { row: FacilityRow }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <BookingStatusBadge status="Available" label={`${row.upcomingAvailable} Available`} className="tabular-nums" />
      <BookingStatusBadge status="Booked" label={`${row.upcomingBooked} Booked`} className="tabular-nums" />
      <BookingStatusBadge status="Blocked" label={`${row.upcomingBlocked} Blocked`} className="tabular-nums" />
    </div>
  );
}

function RowActions({
  row,
  onEdit,
  onStatus,
}: {
  row: FacilityRow;
  onEdit: (row: FacilityRow) => void;
  onStatus: (row: FacilityRow) => void;
}) {
  return (
    <div className="flex gap-2 md:justify-end">
      <Button variant="outline" size="sm" onClick={() => onEdit(row)} className="flex-1 md:flex-none">
        <Pencil strokeWidth={1.75} aria-hidden />
        Ubah
      </Button>
      <Button variant="outline" size="sm" onClick={() => onStatus(row)} className="flex-1 md:flex-none">
        <Power strokeWidth={1.75} aria-hidden />
        Status
      </Button>
    </div>
  );
}
