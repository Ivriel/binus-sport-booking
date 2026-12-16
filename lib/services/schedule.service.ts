/**
 * Schedule service — slot 1 jam per fasilitas (Class Schedule, Sequence 9.1a).
 * checkSlotAvailability, lockSlot, updateSlotStatus + generate slot idempotent (PRD 4.2).
 * setOperatingSchedule (UC-08) dibangun di Tahap 3.
 */
import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db, type Transaction } from "@/db";
import { schedules, type Schedule, type SlotStatus, type SportsFacility } from "@/db/schema";
import { buildScheduleId } from "@/lib/ids";
import { generateHourlySlots, hasReachedJakarta } from "@/lib/time";

type Executor = typeof db | Transaction;

/**
 * Pastikan baris `schedules` untuk tanggal tersebut sudah ada (PRD 4.2).
 * Idempotent (`ON CONFLICT DO NOTHING` pada unique index fasilitas+tanggal+jam), sehingga aman
 * dipanggil berulang/bersamaan. Lapangan non-Active langsung mendapat slot `Blocked`
 * (selaras State Machine 9.3b). Lapangan `Inactive` tidak digenerate.
 */
export async function ensureSchedulesForDate(
  facilities: Pick<SportsFacility, "facilityId" | "operatingStartTime" | "operatingEndTime" | "status">[],
  date: string,
): Promise<void> {
  const rows = facilities
    .filter((facility) => facility.status !== "Inactive")
    .flatMap((facility) =>
      generateHourlySlots(facility.operatingStartTime, facility.operatingEndTime).map((slot) => ({
        scheduleId: buildScheduleId(facility.facilityId, date, slot.startTime),
        facilityId: facility.facilityId,
        date,
        startTime: slot.startTime,
        endTime: slot.endTime,
        slotStatus: (facility.status === "Active" ? "Available" : "Blocked") as SlotStatus,
      })),
    );
  if (rows.length === 0) return;
  await db.insert(schedules).values(rows).onConflictDoNothing();
}

/** Semua slot beberapa fasilitas pada 1 tanggal, urut jam mulai. */
export async function getSchedulesForDate(facilityIds: string[], date: string): Promise<Schedule[]> {
  if (facilityIds.length === 0) return [];
  return db
    .select()
    .from(schedules)
    .where(and(inArray(schedules.facilityId, facilityIds), eq(schedules.date, date)))
    .orderBy(schedules.facilityId, schedules.startTime);
}

export async function getScheduleById(scheduleId: string, executor: Executor = db): Promise<Schedule | null> {
  const [row] = await executor.select().from(schedules).where(eq(schedules.scheduleId, scheduleId)).limit(1);
  return row ?? null;
}

/**
 * checkSlotAvailability (Sequence 9.1a langkah 1.1): slot dapat dipesan bila berstatus
 * `Available` dan jam mulainya belum lewat (WIB).
 */
export function checkSlotAvailability(schedule: Pick<Schedule, "slotStatus" | "date" | "startTime">, now = new Date()): boolean {
  return schedule.slotStatus === "Available" && !hasReachedJakarta(schedule.date, schedule.startTime, now);
}

/**
 * lockSlot (Sequence 9.1a langkah 2.2 — concurrency control):
 * `SELECT ... FROM schedules WHERE schedule_id = $1 FOR UPDATE`.
 * Lock dilepas otomatis saat transaksi commit/rollback (releaseSlotLock, langkah 2.7).
 */
export async function lockSlot(tx: Transaction, scheduleId: string): Promise<Schedule | null> {
  const [row] = await tx
    .select()
    .from(schedules)
    .where(eq(schedules.scheduleId, scheduleId))
    .for("update");
  return row ?? null;
}

/** updateSlotStatus (UC-05 / FR-07): selalu dipanggil di dalam transaksi yang sama dengan perubahan Booking. */
export async function updateSlotStatus(tx: Transaction, scheduleId: string, status: SlotStatus): Promise<void> {
  await tx.update(schedules).set({ slotStatus: status }).where(eq(schedules.scheduleId, scheduleId));
}

/** Kunci advisory per-transaksi berbasis teks (dilepas otomatis saat commit/rollback). */
export async function advisoryXactLock(tx: Transaction, key: string): Promise<void> {
  await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${key}))`);
}
