import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminBookingFilters } from "@/components/admin/AdminBookingFilters";
import { AdminBookingTable, type AdminBookingRow } from "@/components/admin/AdminBookingTable";
import { KpiStrip } from "@/components/admin/KpiStrip";
import { AdminBookingsSkeleton } from "@/components/layout/PageSkeletons";
import { ROUTE_ACCESS, requireSession } from "@/lib/auth";
import {
  ADMIN_BOOKING_LIST_LIMIT,
  ADMIN_BOOKING_STATUS_FILTERS,
  listAdminBookings,
  syncCompletedBookings,
  type AdminBookingStatusFilter,
} from "@/lib/services/booking.service";
import { listAllFacilities } from "@/lib/services/facility.service";
import { addDays, formatDateId, formatDateTimeId, todayInJakarta } from "@/lib/time";
import { BOOKING_WINDOW_DAYS } from "@/lib/validators";

export const metadata: Metadata = { title: "Kelola Booking" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

const STATUS_LABELS: Record<AdminBookingStatusFilter, string> = {
  All: "Semua",
  Confirmed: "Confirmed",
  Modified: "Modified",
  Cancelled: "Cancelled",
  Completed: "Completed",
  Rejected: "Rejected",
};

/** UC-09 Manage Booking Records + UC-10 Record Admin Action Reason (FR-10, FR-07). */
async function AdminBookingsContent({ searchParams }: { searchParams: SearchParams }) {
  await requireSession(ROUTE_ACCESS.admin);
  const params = await searchParams;

  // State Machine 9.3a: Confirmed/Modified → Completed (WIB) sebelum daftar ditampilkan.
  await syncCompletedBookings();

  const facilities = await listAllFacilities();
  const rawStatus = firstParam(params.status);
  const status = ADMIN_BOOKING_STATUS_FILTERS.find((s) => s === rawStatus) ?? "All";
  const rawFacility = firstParam(params.facility);
  const facilityId = facilities.some((f) => f.facilityId === rawFacility) ? rawFacility! : null;
  const query = (firstParam(params.q) ?? "").slice(0, 80);

  const { items, total, counts } = await listAdminBookings({ status, facilityId, query });
  const today = todayInJakarta();
  const allCount = Object.values(counts).reduce((sum, n) => sum + n, 0);

  const rows: AdminBookingRow[] = items.map((item) => ({
    bookingId: item.bookingId,
    userName: item.userName,
    userRole: item.userRole,
    facilityId: item.facilityId,
    facilityName: item.facilityName,
    date: item.date,
    dateLabel: formatDateId(item.date),
    startTime: item.startTime,
    endTime: item.endTime,
    bookingStatus: item.bookingStatus,
    createdLabel: formatDateTimeId(item.createdAt),
    actionReason: item.actionReason,
    modifiedByName: item.modifiedByName,
    canManage: item.canManage,
  }));

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">Kelola Booking</h1>
        <p className="text-sm text-ink-muted">
          Pindahkan atau batalkan pemesanan lintas pengguna. Setiap tindakan wajib disertai alasan dan tercatat atas nama
          Admin.
        </p>
      </div>

      <KpiStrip
        items={[
          { label: "Total booking", value: allCount },
          { label: "Aktif (Confirmed + Modified)", value: counts.Confirmed + counts.Modified },
          { label: "Completed", value: counts.Completed },
          { label: "Cancelled / Rejected", value: counts.Cancelled + counts.Rejected },
        ]}
      />

      <AdminBookingFilters
        statuses={ADMIN_BOOKING_STATUS_FILTERS.map((value) => ({
          value,
          label: STATUS_LABELS[value],
          count: value === "All" ? allCount : counts[value],
        }))}
        facilities={facilities.map((f) => ({ facilityId: f.facilityId, facilityName: f.facilityName }))}
        current={{ status, facility: facilityId ?? "all", q: query }}
      />

      <p className="text-xs text-ink-muted tabular-nums">
        Menampilkan {rows.length} dari {total} booking
        {total > ADMIN_BOOKING_LIST_LIMIT ? ` (dibatasi ${ADMIN_BOOKING_LIST_LIMIT} terbaru; persempit filter)` : ""}.
      </p>

      <AdminBookingTable
        rows={rows}
        facilities={facilities
          .filter((f) => f.status !== "Inactive")
          .map((f) => ({ facilityId: f.facilityId, facilityName: f.facilityName }))}
        minDate={today}
        maxDate={addDays(today, BOOKING_WINDOW_DAYS)}
      />
    </div>
  );
}

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<AdminBookingsSkeleton />}>
      <AdminBookingsContent searchParams={searchParams} />
    </Suspense>
  );
}
