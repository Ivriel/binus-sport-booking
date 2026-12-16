/**
 * Schedule service — slot 1 jam per fasilitas (Class Schedule, Sequence 9.1a).
 * checkSlotAvailability, lockSlot, updateSlotStatus + generate slot idempotent (PRD 4.2).
 * Tahap 3 (UC-08): setOperatingSchedule, blockUpcomingSlots, unblockUpcomingSlots.
 */
import "server-only";
import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { db, type Transaction } from "@/db";
import { bookings, schedules, type Schedule, type SlotStatus, type SportsFacility } from "@/db/schema";
import { buildScheduleId } from "@/lib/ids";
import { addDays, generateHourlySlots, hasReachedJakarta, todayInJakarta } from "@/lib/time";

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

// ---------------------------------------------------------------------------
// UC-08 — Manage Facilities & Schedules (FR-09, NFR Maintainability, State Machine 9.3b)
// ---------------------------------------------------------------------------
/** Rentang generate slot otomatis untuk fasilitas baru / jam operasional baru (PRD 4.5: 7 hari ke depan). */
export const SLOT_GENERATION_DAYS = 7;

export type OperatingScheduleResult = {
  /** Slot baru `Available`/`Blocked` yang dibuat karena jam diperpanjang. */
  created: number;
  /** Slot `Available` di luar jam baru yang dihapus permanen (satu-satunya operasi D, CRUDE 9.4). */
  deleted: number;
  /** Slot `Available` di luar jam baru yang punya riwayat booking → di-`Blocked` (riwayat FK tetap utuh). */
  retired: number;
  /** Slot `Booked` di luar jam baru yang dipertahankan (perlu ditangani Admin di /admin/bookings). */
  keptBooked: { scheduleId: string; date: string; startTime: string; endTime: string }[];
};

/**
 * setOperatingSchedule(start, end) — Sequence 9.1c langkah 1.2.
 * Berlaku untuk slot hari ini dan ke depan (riwayat lampau tidak disentuh):
 *  - Diperpendek: `DELETE` slot `Available` di luar jam baru yang tidak pernah direferensikan booking.
 *    Slot `Available` yang punya riwayat (mis. booking Cancelled) tidak bisa dihapus tanpa merusak
 *    riwayat (FK) → diubah ke `Blocked`. Slot `Booked` dipertahankan + dilaporkan sebagai peringatan.
 *  - Diperpanjang: slot baru di dalam jam baru dibuat (`ON CONFLICT DO NOTHING`) untuk hari ini s.d.
 *    tanggal slot terjauh yang sudah ada (minimal 7 hari); slot `Blocked` hasil pemendekan sebelumnya
 *    yang kini kembali di dalam jam dibuka lagi bila fasilitas `Active`.
 * Wajib dipanggil di dalam transaksi yang sama dengan perubahan `sports_facilities`.
 */
export async function setOperatingSchedule(
  tx: Transaction,
  facility: Pick<SportsFacility, "facilityId" | "status">,
  start: string,
  end: string,
  now: Date = new Date(),
): Promise<OperatingScheduleResult> {
  const today = todayInJakarta(now);
  const outside = sql`(${schedules.startTime} < ${start} OR ${schedules.endTime} > ${end})`;
  const upcomingOfFacility = and(eq(schedules.facilityId, facility.facilityId), gte(schedules.date, today));

  // 1. Hard delete — HANYA slot Available di luar jam baru tanpa riwayat booking.
  const deletedRows = await tx
    .delete(schedules)
    .where(
      and(
        upcomingOfFacility,
        eq(schedules.slotStatus, "Available"),
        outside,
        sql`NOT EXISTS (SELECT 1 FROM ${bookings} WHERE ${bookings.scheduleId} = ${schedules.scheduleId})`,
      ),
    )
    .returning({ scheduleId: schedules.scheduleId });

  // 2. Slot Available di luar jam yang masih direferensikan riwayat booking → Blocked (soft).
  const retiredRows = await tx
    .update(schedules)
    .set({ slotStatus: "Blocked" })
    .where(and(upcomingOfFacility, eq(schedules.slotStatus, "Available"), outside))
    .returning({ scheduleId: schedules.scheduleId });

  // 3. Slot Booked di luar jam baru dipertahankan → peringatan.
  const keptBooked = await tx
    .select({
      scheduleId: schedules.scheduleId,
      date: schedules.date,
      startTime: schedules.startTime,
      endTime: schedules.endTime,
    })
    .from(schedules)
    .where(and(upcomingOfFacility, eq(schedules.slotStatus, "Booked"), outside))
    .orderBy(schedules.date, schedules.startTime);

  // 4. Slot Blocked yang kini berada di dalam jam baru dibuka kembali (hanya bila fasilitas Active).
  if (facility.status === "Active") {
    await tx
      .update(schedules)
      .set({ slotStatus: "Available" })
      .where(
        and(
          upcomingOfFacility,
          eq(schedules.slotStatus, "Blocked"),
          sql`${schedules.startTime} >= ${start} AND ${schedules.endTime} <= ${end}`,
        ),
      );
  }

  // 5. Generate slot di dalam jam baru (Inactive tidak digenerate, selaras ensureSchedulesForDate).
  let created = 0;
  if (facility.status !== "Inactive") {
    const [horizonRow] = await tx
      .select({ maxDate: sql<string | null>`MAX(${schedules.date})` })
      .from(schedules)
      .where(upcomingOfFacility);
    const minHorizon = addDays(today, SLOT_GENERATION_DAYS - 1);
    const horizon = horizonRow?.maxDate && horizonRow.maxDate > minHorizon ? horizonRow.maxDate : minHorizon;

    const slotStatus: SlotStatus = facility.status === "Active" ? "Available" : "Blocked";
    const rows: (typeof schedules.$inferInsert)[] = [];
    for (let date = today; date <= horizon; date = addDays(date, 1)) {
      for (const slot of generateHourlySlots(start, end)) {
        rows.push({
          scheduleId: buildScheduleId(facility.facilityId, date, slot.startTime),
          facilityId: facility.facilityId,
          date,
          startTime: slot.startTime,
          endTime: slot.endTime,
          slotStatus,
        });
      }
    }
    if (rows.length > 0) {
      const inserted = await tx
        .insert(schedules)
        .values(rows)
        .onConflictDoNothing()
        .returning({ scheduleId: schedules.scheduleId });
      created = inserted.length;
    }
  }

  return { created, deleted: deletedRows.length, retired: retiredRows.length, keptBooked };
}

/**
 * Entry action State `Maintenance`/`Cleaning`/`Inactive` (State Machine 9.3b):
 * `updateSlotStatus(Blocked)` untuk semua slot `Available` hari ini & ke depan.
 */
export async function blockUpcomingSlots(tx: Transaction, facilityId: string, now: Date = new Date()): Promise<number> {
  const rows = await tx
    .update(schedules)
    .set({ slotStatus: "Blocked" })
    .where(
      and(
        eq(schedules.facilityId, facilityId),
        gte(schedules.date, todayInJakarta(now)),
        eq(schedules.slotStatus, "Available"),
      ),
    )
    .returning({ scheduleId: schedules.scheduleId });
  return rows.length;
}

/**
 * Transisi `setStatus(Active)` (State Machine 9.3b): slot `Blocked` hari ini & ke depan yang berada
 * di dalam jam operasional → `Available`. Slot di luar jam tetap `Blocked`.
 */
export async function unblockUpcomingSlots(
  tx: Transaction,
  facility: Pick<SportsFacility, "facilityId" | "operatingStartTime" | "operatingEndTime">,
  now: Date = new Date(),
): Promise<number> {
  const rows = await tx
    .update(schedules)
    .set({ slotStatus: "Available" })
    .where(
      and(
        eq(schedules.facilityId, facility.facilityId),
        gte(schedules.date, todayInJakarta(now)),
        eq(schedules.slotStatus, "Blocked"),
        sql`${schedules.startTime} >= ${facility.operatingStartTime} AND ${schedules.endTime} <= ${facility.operatingEndTime}`,
      ),
    )
    .returning({ scheduleId: schedules.scheduleId });
  return rows.length;
}
