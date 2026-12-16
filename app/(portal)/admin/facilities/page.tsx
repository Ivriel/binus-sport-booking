import type { Metadata } from "next";
import { Suspense } from "react";
import { FacilityTable, type FacilityRow } from "@/components/admin/FacilityTable";
import { KpiStrip } from "@/components/admin/KpiStrip";
import { ResetDemoButton } from "@/components/admin/ResetDemoButton";
import { AdminFacilitiesSkeleton } from "@/components/layout/PageSkeletons";
import { ROUTE_ACCESS, requireSession } from "@/lib/auth";
import { listAdminFacilities } from "@/lib/services/facility.service";
import { formatDateTimeId } from "@/lib/time";

export const metadata: Metadata = { title: "Fasilitas & Jadwal" };

/** UC-08 Manage Facilities & Schedules (FR-09, NFR Maintainability) — in-web CRUD khusus Admin. */
async function AdminFacilitiesContent() {
  await requireSession(ROUTE_ACCESS.admin);
  const facilities = await listAdminFacilities();

  const rows: FacilityRow[] = facilities.map((f) => ({
    facilityId: f.facilityId,
    facilityName: f.facilityName,
    operatingStartTime: f.operatingStartTime,
    operatingEndTime: f.operatingEndTime,
    status: f.status,
    updatedLabel: formatDateTimeId(f.updatedAt),
    upcomingAvailable: f.upcomingAvailable,
    upcomingBooked: f.upcomingBooked,
    upcomingBlocked: f.upcomingBlocked,
    upcomingActiveBookings: f.upcomingActiveBookings,
  }));
  const active = facilities.filter((f) => f.status === "Active").length;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">Fasilitas &amp; Jadwal</h1>
        <p className="text-sm text-ink-muted">
          Kelola lapangan, jam operasional, dan status fasilitas langsung dari web tanpa mengubah kode.
        </p>
      </div>

      <KpiStrip
        items={[
          { label: "Total fasilitas", value: facilities.length },
          { label: "Active", value: active, hint: `${facilities.length - active} non-aktif` },
          {
            label: "Slot Available ke depan",
            value: facilities.reduce((sum, f) => sum + f.upcomingAvailable, 0),
          },
          {
            label: "Slot Blocked ke depan",
            value: facilities.reduce((sum, f) => sum + f.upcomingBlocked, 0),
          },
        ]}
      />

      <FacilityTable rows={rows} />

      <div className="flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-start sm:justify-between">
        <p className="text-xs text-ink-muted sm:max-w-2xl">
          Status Maintenance, Cleaning, dan Inactive adalah soft delete: data fasilitas dan riwayat booking tetap
          tersimpan. Satu-satunya penghapusan permanen adalah slot Available di luar jam operasional baru saat jam
          diperpendek.
        </p>
        <div className="-ml-2 shrink-0 sm:ml-0">
          <ResetDemoButton />
        </div>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<AdminFacilitiesSkeleton />}>
      <AdminFacilitiesContent />
    </Suspense>
  );
}
