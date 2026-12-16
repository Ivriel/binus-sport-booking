/**
 * Seed data demo (Object Diagram 8.3a & 8.3b + survei n=16).
 *
 * - `seedDemoData()`  : idempotent (ON CONFLICT DO NOTHING), aman dijalankan berulang.
 * - `resetDemoData()` : mengosongkan tabel berurutan reports -> bookings -> schedules ->
 *                       sports_facilities -> users lalu mengisi ulang data demo bersih.
 *                       Hanya untuk reset demo eksplisit (endpoint /api/demo/reset, Tahap 4).
 *
 * CLI:
 *   npx tsx db/seed.ts           -> seedDemoData()
 *   npx tsx db/seed.ts --reset   -> resetDemoData()
 */
import "./load-env";
import { and, eq, gt, inArray, sql } from "drizzle-orm";
import { buildBookingId, buildReportId, buildScheduleId } from "../lib/ids";
import { addDays, generateHourlySlots, jakartaDateTime, todayInJakarta } from "../lib/time";
import { db, pool, type Database, type Transaction } from "./index";
import {
  bookings,
  reports,
  schedules,
  sportsFacilities,
  users,
  type BookingStatus,
  type NewBooking,
  type NewSchedule,
  type NewSportsFacility,
  type NewUser,
} from "./schema";

// ---------------------------------------------------------------------------
// Data master
// ---------------------------------------------------------------------------
/**
 * 4 akun demo fiktif (bukan data anggota tim). BINUS ID resmi 11 karakter `BN` + 9 digit;
 * harus sama dengan QUICK_DEMO_ACCOUNTS di lib/validators.ts.
 */
export const DEMO_USERS: NewUser[] = [
  {
    userId: "USR-001",
    binusId: "BN001234567",
    name: "Raka Pratama",
    email: "raka.pratama@binus.ac.id",
    role: "Student",
    isTwoFactorEnabled: true,
  },
  {
    userId: "USR-002",
    binusId: "BN001234568",
    name: "Nadia Kusuma",
    email: "nadia.kusuma@binus.ac.id",
    role: "Student",
    isTwoFactorEnabled: true,
  },
  {
    userId: "USR-ADM01",
    binusId: "BN009001001",
    name: "Sports Facility Admin",
    email: "admin.sport@binus.ac.id",
    role: "Admin",
    isTwoFactorEnabled: true,
  },
  {
    userId: "USR-FM01",
    binusId: "BN009002001",
    name: "BINUS Facility Manager",
    email: "manager.sport@binus.ac.id",
    role: "Facility Manager",
    isTwoFactorEnabled: true,
  },
];

export const DEMO_FACILITIES: NewSportsFacility[] = [
  { facilityId: "FAC-01", facilityName: "Basketball Court", operatingStartTime: "06:00", operatingEndTime: "19:00", status: "Active" },
  // Futsal dibiarkan Active agar perubahan ke Maintenance bisa didemokan Admin (UC-08).
  { facilityId: "FAC-02", facilityName: "Futsal Court", operatingStartTime: "06:00", operatingEndTime: "19:00", status: "Active" },
  { facilityId: "FAC-03", facilityName: "Volleyball Court", operatingStartTime: "06:00", operatingEndTime: "19:00", status: "Active" },
  { facilityId: "FAC-04", facilityName: "Badminton Court", operatingStartTime: "06:00", operatingEndTime: "19:00", status: "Active" },
];

/** Rentang jadwal: 2 hari sebelum hari ini s.d. 7 hari ke depan (WIB). */
const SCHEDULE_DAYS_BEFORE = 2;
const SCHEDULE_DAYS_AFTER = 7;

type DemoBookingSpec = {
  userId: string;
  facilityId: string;
  dayOffset: number;
  startTime: string;
  status: BookingStatus;
  /** Waktu pembuatan relatif: hari sebelum slot + jam WIB. */
  createdDayOffset: number;
  createdTime: string;
  actionReason?: string;
  modifiedBy?: string;
};

/**
 * Booking contoh. Badminton Court mendominasi (minat survei 93,8%).
 * - Completed  : 1–2 hari lalu.
 * - Confirmed  : hari ini 16:00 & 17:00 (cerminan Object Diagram 8.3a) + besok.
 * - Cancelled  : oleh USR-ADM01 karena perawatan Futsal Court (cerminan Object Diagram 8.3b).
 */
const DEMO_BOOKINGS: DemoBookingSpec[] = [
  { userId: "USR-001", facilityId: "FAC-04", dayOffset: -2, startTime: "16:00", status: "Completed", createdDayOffset: -1, createdTime: "15:35" },
  { userId: "USR-002", facilityId: "FAC-04", dayOffset: -1, startTime: "07:00", status: "Completed", createdDayOffset: -1, createdTime: "20:10" },
  { userId: "USR-001", facilityId: "FAC-01", dayOffset: -1, startTime: "15:00", status: "Completed", createdDayOffset: -2, createdTime: "09:15" },
  {
    userId: "USR-002",
    facilityId: "FAC-02",
    dayOffset: -1,
    startTime: "10:00",
    status: "Cancelled",
    createdDayOffset: -1,
    createdTime: "11:00",
    actionReason: "Perawatan lantai lapangan mendadak",
    modifiedBy: "USR-ADM01",
  },
  { userId: "USR-001", facilityId: "FAC-04", dayOffset: 0, startTime: "16:00", status: "Confirmed", createdDayOffset: -1, createdTime: "15:35" },
  { userId: "USR-002", facilityId: "FAC-04", dayOffset: 0, startTime: "17:00", status: "Confirmed", createdDayOffset: -1, createdTime: "19:20" },
  { userId: "USR-001", facilityId: "FAC-03", dayOffset: 1, startTime: "08:00", status: "Confirmed", createdDayOffset: -1, createdTime: "10:05" },
  { userId: "USR-002", facilityId: "FAC-04", dayOffset: 1, startTime: "16:00", status: "Confirmed", createdDayOffset: -1, createdTime: "12:45" },
];

/** Status yang menempati slot (slot -> Booked). */
const SLOT_HOLDING_STATUSES: BookingStatus[] = ["Pending", "Confirmed", "Modified", "Completed"];
/** Status yang dihitung sebagai pemakaian pada rumus utilisasi (PRD 4.7). */
const USED_STATUSES: BookingStatus[] = ["Confirmed", "Modified", "Completed"];

// ---------------------------------------------------------------------------
// Builder
// ---------------------------------------------------------------------------
function buildSchedules(today: string): NewSchedule[] {
  const rows: NewSchedule[] = [];
  for (let offset = -SCHEDULE_DAYS_BEFORE; offset <= SCHEDULE_DAYS_AFTER; offset++) {
    const date = addDays(today, offset);
    for (const facility of DEMO_FACILITIES) {
      for (const slot of generateHourlySlots(facility.operatingStartTime!, facility.operatingEndTime!)) {
        rows.push({
          scheduleId: buildScheduleId(facility.facilityId, date, slot.startTime),
          facilityId: facility.facilityId,
          date,
          startTime: slot.startTime,
          endTime: slot.endTime,
          slotStatus: "Available",
        });
      }
    }
  }
  return rows;
}

function buildBookings(today: string): { booking: NewBooking; holdsSlot: boolean }[] {
  const sequenceByDate = new Map<string, number>();
  return DEMO_BOOKINGS.map((spec) => {
    const slotDate = addDays(today, spec.dayOffset);
    const seq = (sequenceByDate.get(slotDate) ?? 0) + 1;
    sequenceByDate.set(slotDate, seq);
    return {
      booking: {
        bookingId: buildBookingId(slotDate, seq),
        userId: spec.userId,
        facilityId: spec.facilityId,
        scheduleId: buildScheduleId(spec.facilityId, slotDate, spec.startTime),
        bookingStatus: spec.status,
        createdAt: jakartaDateTime(addDays(slotDate, spec.createdDayOffset), spec.createdTime),
        actionReason: spec.actionReason ?? null,
        modifiedBy: spec.modifiedBy ?? null,
      },
      holdsSlot: SLOT_HOLDING_STATUSES.includes(spec.status),
    };
  });
}

/**
 * Snapshot laporan DailyReservation (kemarin) dihitung dari data seed dengan rumus PRD 4.7:
 * totalSlotCapacity = slot fasilitas Active pada tanggal itu,
 * usedBookings      = booking Confirmed/Modified/Completed,
 * utilizationRate   = round(used / capacity * 100, 1),
 * totalBookings     = seluruh booking tercatat pada periode (semua status).
 */
async function insertDailyReportSnapshot(tx: Transaction, date: string): Promise<void> {
  const [capacityRow] = await tx
    .select({ count: sql<number>`count(*)::int` })
    .from(schedules)
    .innerJoin(sportsFacilities, eq(schedules.facilityId, sportsFacilities.facilityId))
    .where(and(eq(schedules.date, date), eq(sportsFacilities.status, "Active")));

  const dayBookings = await tx
    .select({ status: bookings.bookingStatus })
    .from(bookings)
    .innerJoin(schedules, eq(bookings.scheduleId, schedules.scheduleId))
    .where(eq(schedules.date, date));

  const capacity = capacityRow?.count ?? 0;
  const used = dayBookings.filter((b) => USED_STATUSES.includes(b.status)).length;
  const utilizationRate = capacity > 0 ? Math.round((used / capacity) * 1000) / 10 : 0;

  await tx
    .insert(reports)
    .values({
      reportId: buildReportId(date, 1),
      reportType: "DailyReservation",
      periodStart: date,
      periodEnd: date,
      totalBookings: dayBookings.length,
      utilizationRate,
      generatedAt: jakartaDateTime(date, "19:05"),
      generatedBy: "USR-ADM01",
    })
    .onConflictDoNothing();
}

// ---------------------------------------------------------------------------
// API publik
// ---------------------------------------------------------------------------
export type SeedSummary = {
  today: string;
  users: number;
  facilities: number;
  schedules: number;
  bookings: number;
  reports: number;
};

async function seedInTransaction(tx: Transaction, today: string): Promise<void> {
  await tx.insert(users).values(DEMO_USERS).onConflictDoNothing();
  await tx.insert(sportsFacilities).values(DEMO_FACILITIES).onConflictDoNothing();
  await tx.insert(schedules).values(buildSchedules(today)).onConflictDoNothing();

  // Booking + status slot diubah dalam transaksi yang sama (CLAUDE.md aturan 3).
  for (const { booking, holdsSlot } of buildBookings(today)) {
    const inserted = await tx
      .insert(bookings)
      .values(booking)
      .onConflictDoNothing()
      .returning({ bookingId: bookings.bookingId });
    if (inserted.length > 0 && holdsSlot) {
      await tx
        .update(schedules)
        .set({ slotStatus: "Booked" })
        .where(eq(schedules.scheduleId, booking.scheduleId));
    }
  }

  await insertDailyReportSnapshot(tx, addDays(today, -1));
}

async function countAll(database: Database, today: string): Promise<SeedSummary> {
  const count = async (table: typeof users | typeof sportsFacilities | typeof schedules | typeof bookings | typeof reports) => {
    const [row] = await database.select({ count: sql<number>`count(*)::int` }).from(table);
    return row?.count ?? 0;
  };
  return {
    today,
    users: await count(users),
    facilities: await count(sportsFacilities),
    schedules: await count(schedules),
    bookings: await count(bookings),
    reports: await count(reports),
  };
}

/** Seed idempotent: data yang sudah ada tidak ditimpa. */
export async function seedDemoData(database: Database = db): Promise<SeedSummary> {
  const today = todayInJakarta();
  await database.transaction(async (tx) => seedInTransaction(tx, today));
  return countAll(database, today);
}

export type ResetOptions = {
  /**
   * Pertahankan `session_expiry` akun demo (USR-001, USR-002, USR-ADM01, USR-FM01) agar
   * sesi yang sedang login (mis. Admin yang menekan tombol Reset) tetap sah setelah reset.
   * Akun JIT (bukan akun demo) tetap dihapus beserta sesinya.
   */
  preserveSessions?: boolean;
};

/**
 * Reset demo eksplisit: kosongkan seluruh tabel (urutan aman FK) lalu seed ulang,
 * semuanya dalam 1 transaksi agar tidak pernah tersisa data setengah jadi.
 */
export async function resetDemoData(database: Database = db, options: ResetOptions = {}): Promise<SeedSummary> {
  const today = todayInJakarta();
  const demoUserIds = DEMO_USERS.map((u) => u.userId!);
  await database.transaction(async (tx) => {
    const activeSessions = options.preserveSessions
      ? await tx
          .select({ userId: users.userId, sessionExpiry: users.sessionExpiry })
          .from(users)
          .where(and(inArray(users.userId, demoUserIds), gt(users.sessionExpiry, sql`now()`)))
      : [];

    await tx.delete(reports);
    await tx.delete(bookings);
    await tx.delete(schedules);
    await tx.delete(sportsFacilities);
    await tx.delete(users);
    await seedInTransaction(tx, today);

    for (const { userId, sessionExpiry } of activeSessions) {
      await tx.update(users).set({ sessionExpiry }).where(eq(users.userId, userId));
    }
  });
  return countAll(database, today);
}

// ---------------------------------------------------------------------------
// Entry point CLI
// ---------------------------------------------------------------------------
const invokedDirectly = /[\\/]db[\\/]seed\.ts$/.test(process.argv[1] ?? "");
if (invokedDirectly) {
  const reset = process.argv.includes("--reset");
  (reset ? resetDemoData() : seedDemoData())
    .then((summary) => {
      console.log(`[seed] ${reset ? "Reset + seed" : "Seed"} selesai (hari ini WIB: ${summary.today})`);
      console.table({
        users: summary.users,
        sports_facilities: summary.facilities,
        schedules: summary.schedules,
        bookings: summary.bookings,
        reports: summary.reports,
      });
    })
    .catch((error: unknown) => {
      console.error("[seed] Gagal:", error);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
