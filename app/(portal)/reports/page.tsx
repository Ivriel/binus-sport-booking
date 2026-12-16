import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { KpiStrip } from "@/components/admin/KpiStrip";
import { UtilizationBars } from "@/components/admin/ReportCharts";
import { ReportControls } from "@/components/admin/ReportControls";
import { BookingStatusBadge } from "@/components/booking/BookingStatusBadge";
import { ReportsSkeleton } from "@/components/layout/PageSkeletons";
import type { BookingStatus } from "@/db/schema";
import { ROUTE_ACCESS, requireSession } from "@/lib/auth";
import { syncCompletedBookings } from "@/lib/services/booking.service";
import {
  formatMonthId,
  generateReport,
  listReports,
  type ComputedReport,
  type SavedReport,
} from "@/lib/services/report.service";
import { addDays, formatDateId, formatDateTimeId, isValidDateString, todayInJakarta } from "@/lib/time";
import { BOOKING_WINDOW_DAYS, type ReportRequestInput } from "@/lib/validators";

export const metadata: Metadata = { title: "Laporan" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const MIN_DATE = "2020-01-01";
const STATUS_ORDER: BookingStatus[] = ["Confirmed", "Modified", "Completed", "Cancelled", "Rejected"];

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function exportHref(request: ReportRequestInput): string {
  const params = new URLSearchParams({ reportType: request.reportType });
  if (request.reportType === "DailyReservation") params.set("date", request.date);
  else params.set("month", request.month);
  return `/api/reports/export?${params.toString()}`;
}

function reviewHref(report: SavedReport): string {
  return report.reportType === "DailyReservation"
    ? `/reports?mode=daily&date=${report.periodStart}`
    : `/reports?mode=monthly&month=${report.periodStart.slice(0, 7)}`;
}

/** UC-11 Generate Reports (FR-11): Admin (generate + simpan) & Facility Manager (tinjau read-only + export). */
async function ReportsContent({ searchParams }: { searchParams: SearchParams }) {
  const session = await requireSession(ROUTE_ACCESS.reports);
  const params = await searchParams;
  const isAdmin = session.user.role === "Admin";

  const today = todayInJakarta();
  const maxDate = addDays(today, BOOKING_WINDOW_DAYS);
  const maxMonth = maxDate.slice(0, 7);
  const mode = firstParam(params.mode) === "monthly" ? "monthly" : "daily";
  const rawDate = firstParam(params.date);
  const date = rawDate && isValidDateString(rawDate) && rawDate >= MIN_DATE && rawDate <= maxDate ? rawDate : today;
  const rawMonth = firstParam(params.month);
  const month =
    rawMonth && /^\d{4}-(0[1-9]|1[0-2])$/.test(rawMonth) && rawMonth >= MIN_DATE.slice(0, 7) && rawMonth <= maxMonth
      ? rawMonth
      : today.slice(0, 7);

  const request: ReportRequestInput =
    mode === "daily" ? { reportType: "DailyReservation", date } : { reportType: "MonthlyUtilization", month };

  // State Machine 9.3a: Confirmed/Modified → Completed (WIB) sebelum laporan dihitung.
  await syncCompletedBookings();
  const [report, saved] = await Promise.all([generateReport(request), listReports()]);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="hidden text-xs text-ink-muted print:block">
          BINUS Sports Facility Booking System · Sports and Multipurpose Hall BINUS @Malang
        </p>
        <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
          <span className="print:hidden">Laporan</span>
          <span className="hidden print:inline">
            {mode === "daily" ? "Daily Reservation Report" : "Monthly Utilization Report"}
          </span>
        </h1>
        <p className="text-sm text-ink-muted">
          {mode === "daily" ? "Daily Reservation Report" : "Monthly Utilization Report"} · {report.periodLabel}
          <span className="print:hidden">
            {isAdmin ? "" : " · mode tinjau (read-only)"}
          </span>
        </p>
        <p className="hidden text-xs text-ink-muted print:block">
          Dicetak {formatDateTimeId(new Date())} oleh {session.user.name} ({session.user.role})
        </p>
      </div>

      <ReportControls
        mode={mode}
        date={date}
        month={month}
        maxDate={maxDate}
        maxMonth={maxMonth}
        canSave={isAdmin}
        exportHref={exportHref(request)}
      />

      <KpiStrip
        items={[
          { label: "Total pemesanan", value: report.totalBookings, hint: "Semua status" },
          { label: "Terpakai", value: report.usedBookings, hint: "Confirmed, Modified, Completed" },
          { label: "Kapasitas slot", value: report.totalSlotCapacity, hint: "Slot non-Blocked pada periode" },
          {
            label: mode === "daily" ? "Utilisasi harian" : "Utilisasi rata-rata",
            value: `${report.utilizationRate.toFixed(1)}%`,
          },
        ]}
      />

      <section className="space-y-3 rounded-lg border border-line bg-white p-4 sm:p-5 break-inside-avoid">
        <h2 className="text-base font-semibold text-ink sm:text-lg">Rincian status</h2>
        <div className="flex flex-wrap gap-2">
          {STATUS_ORDER.map((status) => (
            <BookingStatusBadge
              key={status}
              status={status}
              label={`${status} ${report.statusCounts[status]}`}
              className="h-6 px-2 tabular-nums"
            />
          ))}
        </div>
      </section>

      <section className="space-y-4 rounded-lg border border-line bg-white p-4 sm:p-5 break-inside-avoid">
        <div className="space-y-0.5">
          <h2 className="text-base font-semibold text-ink sm:text-lg">Utilisasi per lapangan</h2>
          <p className="text-xs text-ink-muted">
            Utilisasi = pemesanan terpakai ÷ kapasitas slot × 100, dibulatkan 1 desimal.
          </p>
        </div>
        <UtilizationBars facilities={report.facilities} />
      </section>

      {mode === "monthly" ? <PopularFacilities report={report} /> : <ReservationTable report={report} />}

      <SavedReports reports={saved} />
    </div>
  );
}

function PopularFacilities({ report }: { report: ComputedReport }) {
  const ranked = [...report.facilities]
    .filter((f) => f.usedBookings > 0)
    .sort((a, b) => b.usedBookings - a.usedBookings || b.utilizationRate - a.utilizationRate);
  return (
    <section className="space-y-3 rounded-lg border border-line bg-white p-4 sm:p-5 break-inside-avoid">
      <h2 className="text-base font-semibold text-ink sm:text-lg">Lapangan terpopuler</h2>
      {ranked.length === 0 ? (
        <p className="text-sm text-ink-muted">Belum ada pemesanan terpakai pada {report.periodLabel}.</p>
      ) : (
        <ol className="divide-y divide-line">
          {ranked.map((f, index) => (
            <li key={f.facilityId} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <span className="flex min-w-0 items-center gap-3">
                <span className="w-5 text-ink-muted tabular-nums">{index + 1}.</span>
                <span className="truncate font-medium text-ink">{f.facilityName}</span>
              </span>
              <span className="shrink-0 text-ink-muted tabular-nums">
                {f.usedBookings} pemesanan · {f.utilizationRate.toFixed(1)}%
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function ReservationTable({ report }: { report: ComputedReport }) {
  return (
    <section className="space-y-3">
      <h2 className="text-base font-semibold text-ink sm:text-lg">Daftar reservasi</h2>
      {report.reservations.length === 0 ? (
        <div className="rounded-lg border border-dashed border-line bg-white px-4 py-8 text-center text-sm text-ink-muted">
          Tidak ada reservasi pada {report.periodLabel}.
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-lg border border-line bg-white md:block print:block">
            <table className="w-full text-sm">
              <thead className="bg-canvas text-left">
                <tr className="border-b border-line">
                  {["Jam", "Lapangan", "Pemesan", "Status", "Alasan admin / sistem"].map((head) => (
                    <th key={head} className="px-4 py-3 text-xs font-medium tracking-wider text-slate-600 uppercase">
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {report.reservations.map((r) => (
                  <tr key={r.bookingId} className="align-top break-inside-avoid">
                    <td className="px-4 py-3 tabular-nums text-ink">
                      {r.startTime}–{r.endTime}
                      <p className="font-mono text-xs text-ink-muted">{r.bookingId}</p>
                    </td>
                    <td className="px-4 py-3 text-ink">{r.facilityName}</td>
                    <td className="px-4 py-3">
                      <p className="text-ink">{r.userName}</p>
                      <p className="text-xs text-ink-muted">{r.userRole}</p>
                    </td>
                    <td className="px-4 py-3">
                      <BookingStatusBadge status={r.bookingStatus} />
                    </td>
                    <td className="max-w-72 px-4 py-3 text-xs break-words text-ink-muted">
                      {r.actionReason ? (
                        <>
                          {r.modifiedByName ? <span className="font-medium text-ink">{r.modifiedByName}: </span> : null}
                          {r.actionReason}
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="space-y-3 md:hidden print:hidden">
            {report.reservations.map((r) => (
              <li key={r.bookingId} className="space-y-1.5 rounded-lg border border-line bg-white p-4 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-ink-muted">{r.bookingId}</span>
                  <BookingStatusBadge status={r.bookingStatus} />
                </div>
                <p className="font-medium text-ink">
                  {r.facilityName} <span className="font-normal text-ink-muted tabular-nums">· {r.startTime}–{r.endTime}</span>
                </p>
                <p className="text-ink-muted">
                  {r.userName} ({r.userRole})
                </p>
                {r.actionReason ? (
                  <p className="text-xs break-words text-ink-muted">
                    {r.modifiedByName ? <span className="font-medium text-ink">{r.modifiedByName}: </span> : null}
                    {r.actionReason}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function periodText(report: SavedReport): string {
  return report.reportType === "DailyReservation"
    ? formatDateId(report.periodStart)
    : formatMonthId(report.periodStart.slice(0, 7));
}

function SavedReports({ reports }: { reports: SavedReport[] }) {
  return (
    <section className="space-y-3 print:hidden">
      <div className="space-y-0.5">
        <h2 className="text-base font-semibold text-ink sm:text-lg">Riwayat laporan tersimpan</h2>
        <p className="text-xs text-ink-muted">Snapshot pada tabel reports; 20 terbaru.</p>
      </div>
      {reports.length === 0 ? (
        <div className="rounded-lg border border-dashed border-line bg-white px-4 py-8 text-center text-sm text-ink-muted">
          Belum ada laporan yang disimpan.
        </div>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-white">
          {reports.map((r) => (
            <li key={r.reportId} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-ink tabular-nums">{r.reportId}</span>
                  <span className="rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-1.5 text-xs font-medium text-[#1E40AF]">
                    {r.reportType}
                  </span>
                </div>
                <p className="text-sm font-medium text-ink">{periodText(r)}</p>
                <p className="text-xs text-ink-muted">
                  Dibuat {formatDateTimeId(r.generatedAt)} oleh {r.generatedByName}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-4 text-sm">
                <span className="text-ink-muted tabular-nums">
                  <span className="font-semibold text-ink">{r.totalBookings}</span> pemesanan ·{" "}
                  <span className="font-semibold text-ink">{r.utilizationRate.toFixed(1)}%</span>
                </span>
                <Link href={reviewHref(r)} className="font-medium text-brand-secondary hover:underline">
                  Tinjau
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<ReportsSkeleton />}>
      <ReportsContent searchParams={searchParams} />
    </Suspense>
  );
}
