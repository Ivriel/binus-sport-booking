/**
 * Report service — UC-11 Generate Reports (FR-11), Sequence 9.1c langkah 2.x.
 * generateDailyReport, generateMonthlyUtilization, saveReportSnapshot, listReports, exportSummary.
 *
 * Rumus utilisasi transparan (PRD 4.7, selaras snapshot seed):
 *  - totalSlotCapacity = slot `schedules` pada periode yang masih ada (tidak dihapus) dan tidak `Blocked`
 *                        (slot lapangan Maintenance/Cleaning/Inactive bukan kapasitas operasional).
 *  - usedBookings      = booking `Confirmed`, `Modified`, `Completed` pada periode.
 *  - utilizationRate   = totalSlotCapacity > 0 ? round(used / capacity * 100, 1) : 0.
 *  - totalBookings     = seluruh booking tercatat pada periode (semua status).
 */
import "server-only";
import { and, asc, desc, eq, gte, lte, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db, type Transaction } from "@/db";
import {
  bookings,
  reports,
  schedules,
  sportsFacilities,
  users,
  type BookingStatus,
  type FacilityStatus,
  type ReportType,
  type UserRole,
} from "@/db/schema";
import { buildReportId } from "@/lib/ids";
import { addDays, formatDateId } from "@/lib/time";
import type { ReportRequestInput } from "@/lib/validators";
import { advisoryXactLock } from "./schedule.service";

type Executor = typeof db | Transaction;

export const USED_BOOKING_STATUSES: BookingStatus[] = ["Confirmed", "Modified", "Completed"];

export type FacilityUtilization = {
  facilityId: string;
  facilityName: string;
  facilityStatus: FacilityStatus;
  capacity: number;
  usedBookings: number;
  totalBookings: number;
  utilizationRate: number;
};

export type ReportReservation = {
  bookingId: string;
  userName: string;
  userRole: UserRole;
  facilityName: string;
  date: string;
  startTime: string;
  endTime: string;
  bookingStatus: BookingStatus;
  actionReason: string | null;
  modifiedByName: string | null;
};

export type ComputedReport = {
  reportType: ReportType;
  periodStart: string;
  periodEnd: string;
  periodLabel: string;
  totalBookings: number;
  usedBookings: number;
  totalSlotCapacity: number;
  utilizationRate: number;
  statusCounts: Record<BookingStatus, number>;
  facilities: FacilityUtilization[];
  reservations: ReportReservation[];
};

export function utilizationOf(used: number, capacity: number): number {
  return capacity > 0 ? Math.round((used / capacity) * 1000) / 10 : 0;
}

const monthFormatter = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });

/** `2026-12` → `Desember 2026`. */
export function formatMonthId(month: string): string {
  return monthFormatter.format(new Date(`${month}-01T00:00:00Z`));
}

/** Periode laporan dari permintaan (harian = 1 tanggal; bulanan = tanggal 1 s.d. akhir bulan). */
export function periodOf(request: ReportRequestInput): { periodStart: string; periodEnd: string; periodLabel: string } {
  if (request.reportType === "DailyReservation") {
    return { periodStart: request.date, periodEnd: request.date, periodLabel: formatDateId(request.date) };
  }
  const periodStart = `${request.month}-01`;
  const [year, month] = request.month.split("-").map(Number);
  const nextMonth = month === 12 ? `${year + 1}-01-01` : `${year}-${String(month + 1).padStart(2, "0")}-01`;
  return { periodStart, periodEnd: addDays(nextMonth, -1), periodLabel: formatMonthId(request.month) };
}

/**
 * Sequence 9.1c 2.1–2.7: getFacilityList → getScheduleSlots(period) → getBookingsByPeriod(period)
 * → generateDailyReport / generateMonthlyUtilization.
 */
async function computeReport(
  executor: Executor,
  request: ReportRequestInput,
  options: { includeReservations: boolean },
): Promise<ComputedReport> {
  const { periodStart, periodEnd, periodLabel } = periodOf(request);

  // 2.1–2.2 getFacilityList
  const facilityRows = await executor.select().from(sportsFacilities).orderBy(asc(sportsFacilities.facilityId));

  // 2.3–2.4 getScheduleSlots → totalSlotCapacity per fasilitas
  const capacityRows = await executor
    .select({ facilityId: schedules.facilityId, count: sql<number>`count(*)::int` })
    .from(schedules)
    .where(
      and(
        gte(schedules.date, periodStart),
        lte(schedules.date, periodEnd),
        sql`${schedules.slotStatus} <> 'Blocked'`,
      ),
    )
    .groupBy(schedules.facilityId);
  const capacityByFacility = new Map(capacityRows.map((row) => [row.facilityId, Number(row.count)]));

  // 2.5–2.6 getBookingsByPeriod
  const bookingRows = await executor
    .select({ facilityId: bookings.facilityId, status: bookings.bookingStatus, count: sql<number>`count(*)::int` })
    .from(bookings)
    .innerJoin(schedules, eq(bookings.scheduleId, schedules.scheduleId))
    .where(and(gte(schedules.date, periodStart), lte(schedules.date, periodEnd)))
    .groupBy(bookings.facilityId, bookings.bookingStatus);

  const statusCounts = { Pending: 0, Confirmed: 0, Modified: 0, Cancelled: 0, Completed: 0, Rejected: 0 } as Record<
    BookingStatus,
    number
  >;
  const usedByFacility = new Map<string, number>();
  const totalByFacility = new Map<string, number>();
  for (const row of bookingRows) {
    const count = Number(row.count);
    statusCounts[row.status] += count;
    totalByFacility.set(row.facilityId, (totalByFacility.get(row.facilityId) ?? 0) + count);
    if (USED_BOOKING_STATUSES.includes(row.status)) {
      usedByFacility.set(row.facilityId, (usedByFacility.get(row.facilityId) ?? 0) + count);
    }
  }

  const facilities: FacilityUtilization[] = facilityRows.map((facility) => {
    const capacity = capacityByFacility.get(facility.facilityId) ?? 0;
    const usedBookings = usedByFacility.get(facility.facilityId) ?? 0;
    return {
      facilityId: facility.facilityId,
      facilityName: facility.facilityName,
      facilityStatus: facility.status,
      capacity,
      usedBookings,
      totalBookings: totalByFacility.get(facility.facilityId) ?? 0,
      utilizationRate: utilizationOf(usedBookings, capacity),
    };
  });

  const totalSlotCapacity = facilities.reduce((sum, f) => sum + f.capacity, 0);
  const usedBookings = facilities.reduce((sum, f) => sum + f.usedBookings, 0);
  const totalBookings = Object.values(statusCounts).reduce((sum, n) => sum + n, 0);

  let reservations: ReportReservation[] = [];
  if (options.includeReservations) {
    const owner = alias(users, "owner");
    const modifier = alias(users, "modifier");
    reservations = await executor
      .select({
        bookingId: bookings.bookingId,
        userName: owner.name,
        userRole: owner.role,
        facilityName: sportsFacilities.facilityName,
        date: schedules.date,
        startTime: schedules.startTime,
        endTime: schedules.endTime,
        bookingStatus: bookings.bookingStatus,
        actionReason: bookings.actionReason,
        modifiedByName: modifier.name,
      })
      .from(bookings)
      .innerJoin(owner, eq(bookings.userId, owner.userId))
      .innerJoin(schedules, eq(bookings.scheduleId, schedules.scheduleId))
      .innerJoin(sportsFacilities, eq(bookings.facilityId, sportsFacilities.facilityId))
      .leftJoin(modifier, eq(bookings.modifiedBy, modifier.userId))
      .where(and(gte(schedules.date, periodStart), lte(schedules.date, periodEnd)))
      .orderBy(asc(schedules.date), asc(schedules.startTime), asc(sportsFacilities.facilityId));
  }

  return {
    reportType: request.reportType,
    periodStart,
    periodEnd,
    periodLabel,
    totalBookings,
    usedBookings,
    totalSlotCapacity,
    utilizationRate: utilizationOf(usedBookings, totalSlotCapacity),
    statusCounts,
    facilities,
    reservations,
  };
}

/** generateDailyReport(date) — Daily Reservation Report (DailyReservation). */
export function generateDailyReport(date: string): Promise<ComputedReport> {
  return computeReport(db, { reportType: "DailyReservation", date }, { includeReservations: true });
}

/** generateMonthlyUtilization(month, year) — Monthly Utilization Report (MonthlyUtilization). */
export function generateMonthlyUtilization(month: string): Promise<ComputedReport> {
  return computeReport(db, { reportType: "MonthlyUtilization", month }, { includeReservations: true });
}

export function generateReport(request: ReportRequestInput): Promise<ComputedReport> {
  return request.reportType === "DailyReservation"
    ? generateDailyReport(request.date)
    : generateMonthlyUtilization(request.month);
}

// ---------------------------------------------------------------------------
// Persistensi snapshot (CRUDE `C` pada Report) — khusus Admin
// ---------------------------------------------------------------------------
export type SavedReport = {
  reportId: string;
  reportType: ReportType;
  periodStart: string;
  periodEnd: string;
  totalBookings: number;
  utilizationRate: number;
  generatedAt: Date;
  generatedByName: string;
};

/** Simpan snapshot `reports` (REP-YYYYMMDD-XXX harian / REP-YYYYMM-XXX bulanan), dihitung ulang di dalam transaksi. */
export async function saveReportSnapshot(
  admin: { userId: string; role: UserRole },
  request: ReportRequestInput,
): Promise<SavedReport & { report: ComputedReport }> {
  if (admin.role !== "Admin") {
    throw new Error("FORBIDDEN: hanya Admin yang dapat menyimpan laporan.");
  }
  return db.transaction(async (tx) => {
    const report = await computeReport(tx, request, { includeReservations: false });
    const periodKey = request.reportType === "DailyReservation" ? request.date : request.month;
    await advisoryXactLock(tx, `report-seq:${periodKey}`);
    const prefix = `REP-${periodKey.replaceAll("-", "")}-`;
    const [seqRow] = await tx
      .select({
        maxSeq: sql<number>`COALESCE(MAX(CAST(split_part(${reports.reportId}, '-', 3) AS integer)), 0)`,
      })
      .from(reports)
      .where(sql`${reports.reportId} LIKE ${`${prefix}%`}`);
    const reportId = buildReportId(periodKey, Number(seqRow?.maxSeq ?? 0) + 1);

    const [saved] = await tx
      .insert(reports)
      .values({
        reportId,
        reportType: request.reportType,
        periodStart: report.periodStart,
        periodEnd: report.periodEnd,
        totalBookings: report.totalBookings,
        utilizationRate: report.utilizationRate,
        generatedBy: admin.userId,
      })
      .returning();
    const [generator] = await tx.select({ name: users.name }).from(users).where(eq(users.userId, admin.userId));
    return { ...saved, generatedByName: generator?.name ?? admin.userId, report };
  });
}

/** Riwayat laporan tersimpan (terbaru dulu) — ditinjau Admin & Facility Manager. */
export async function listReports(limit = 20): Promise<SavedReport[]> {
  return db
    .select({
      reportId: reports.reportId,
      reportType: reports.reportType,
      periodStart: reports.periodStart,
      periodEnd: reports.periodEnd,
      totalBookings: reports.totalBookings,
      utilizationRate: reports.utilizationRate,
      generatedAt: reports.generatedAt,
      generatedByName: users.name,
    })
    .from(reports)
    .innerJoin(users, eq(reports.generatedBy, users.userId))
    .orderBy(desc(reports.generatedAt))
    .limit(limit);
}

// ---------------------------------------------------------------------------
// exportSummary() — Sequence 9.1c 2.8 (CSV)
// ---------------------------------------------------------------------------
function csvCell(value: string | number | null | undefined): string {
  const text = value === null || value === undefined ? "" : String(value);
  // Cegah CSV/formula injection saat dibuka di spreadsheet.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

function csvLine(values: (string | number | null | undefined)[]): string {
  return values.map(csvCell).join(",");
}

/** Ringkasan laporan dalam CSV (UTF-8 BOM agar terbaca benar di Excel). */
export function exportSummary(report: ComputedReport, generatedAt: Date = new Date()): string {
  const lines: string[] = [];
  lines.push(csvLine(["BINUS Sports Facility Booking System - Sports and Multipurpose Hall BINUS @Malang"]));
  lines.push(csvLine(["Jenis Laporan", report.reportType]));
  lines.push(csvLine(["Periode", `${report.periodStart} s.d. ${report.periodEnd}`, report.periodLabel]));
  lines.push(csvLine(["Dibuat", generatedAt.toISOString()]));
  lines.push("");
  lines.push(csvLine(["Metrik", "Nilai"]));
  lines.push(csvLine(["Total Pemesanan (semua status)", report.totalBookings]));
  lines.push(csvLine(["Pemesanan Terpakai (Confirmed/Modified/Completed)", report.usedBookings]));
  lines.push(csvLine(["Kapasitas Slot (totalSlotCapacity)", report.totalSlotCapacity]));
  lines.push(csvLine(["Tingkat Utilisasi (%)", report.utilizationRate]));
  for (const [status, count] of Object.entries(report.statusCounts)) {
    lines.push(csvLine([`Status ${status}`, count]));
  }
  lines.push("");
  lines.push(csvLine(["Facility ID", "Lapangan", "Status Lapangan", "Kapasitas Slot", "Terpakai", "Total Pemesanan", "Utilisasi (%)"]));
  for (const f of report.facilities) {
    lines.push(csvLine([f.facilityId, f.facilityName, f.facilityStatus, f.capacity, f.usedBookings, f.totalBookings, f.utilizationRate]));
  }
  if (report.reservations.length > 0) {
    lines.push("");
    lines.push(csvLine(["Booking ID", "Tanggal", "Jam", "Lapangan", "Pemesan", "Peran", "Status", "Alasan Admin / Sistem", "Diubah Oleh"]));
    for (const r of report.reservations) {
      lines.push(
        csvLine([
          r.bookingId,
          r.date,
          `${r.startTime}-${r.endTime}`,
          r.facilityName,
          r.userName,
          r.userRole,
          r.bookingStatus,
          r.actionReason,
          r.modifiedByName,
        ]),
      );
    }
  }
  return `﻿${lines.join("\r\n")}\r\n`;
}
