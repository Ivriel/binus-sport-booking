/**
 * Facility service — UC-02 Check Facility Availability (FR-02, FR-03).
 * UC-08 Manage Facilities & Schedules (FR-09, NFR Maintainability): addFacility, updateFacility,
 * setStatus — selaras Sequence 9.1c (langkah 1.x) & State Machine 9.3b.
 */
import "server-only";
import { asc, eq, ne, sql } from "drizzle-orm";
import { db, type Transaction } from "@/db";
import { sportsFacilities, type FacilityStatus, type SlotStatus, type SportsFacility } from "@/db/schema";
import { hasReachedJakarta, nowInJakarta } from "@/lib/time";
import {
  advisoryXactLock,
  blockUpcomingSlots,
  ensureSchedulesForDate,
  getSchedulesForDate,
  setOperatingSchedule,
  unblockUpcomingSlots,
  type OperatingScheduleResult,
} from "./schedule.service";

/** Status tampilan slot di grid /book. `Past` = "Waktu lewat" (slot hari ini yang jam mulainya sudah tiba). */
export type SlotDisplayStatus = SlotStatus | "Past";

export type SlotView = {
  scheduleId: string;
  startTime: string;
  endTime: string;
  slotStatus: SlotStatus;
  display: SlotDisplayStatus;
  bookable: boolean;
};

export type FacilityAvailability = {
  facility: SportsFacility;
  slots: SlotView[];
  availableCount: number;
};

/** Fasilitas yang tampil di /book: semua kecuali `Inactive` (PRD 4.2). */
export async function listBookingFacilities(): Promise<SportsFacility[]> {
  return db
    .select()
    .from(sportsFacilities)
    .where(ne(sportsFacilities.status, "Inactive"))
    .orderBy(asc(sportsFacilities.facilityId));
}

export async function getFacilityById(facilityId: string): Promise<SportsFacility | null> {
  const [row] = await db.select().from(sportsFacilities).where(eq(sportsFacilities.facilityId, facilityId)).limit(1);
  return row ?? null;
}

function toSlotDisplay(
  facility: SportsFacility,
  slot: { slotStatus: SlotStatus; date: string; startTime: string },
  now: Date,
): SlotDisplayStatus {
  if (slot.slotStatus === "Booked") return "Booked";
  if (slot.slotStatus === "Blocked" || facility.status !== "Active") return "Blocked";
  if (hasReachedJakarta(slot.date, slot.startTime, now)) return "Past";
  return "Available";
}

/**
 * getAvailableSlots (Sequence 9.1a langkah 1.1–1.2) untuk seluruh fasilitas yang tampil
 * pada satu tanggal. Slot hanya yang berada di jam operasional fasilitas (FR-03).
 */
export async function getAvailableSlots(date: string, now = new Date()): Promise<FacilityAvailability[]> {
  const facilities = await listBookingFacilities();
  await ensureSchedulesForDate(facilities, date);
  const rows = await getSchedulesForDate(
    facilities.map((f) => f.facilityId),
    date,
  );

  return facilities.map((facility) => {
    const slots: SlotView[] = rows
      .filter(
        (row) =>
          row.facilityId === facility.facilityId &&
          row.startTime >= facility.operatingStartTime &&
          row.endTime <= facility.operatingEndTime,
      )
      .map((row) => {
        const display = toSlotDisplay(facility, row, now);
        return {
          scheduleId: row.scheduleId,
          startTime: row.startTime,
          endTime: row.endTime,
          slotStatus: row.slotStatus,
          display,
          bookable: display === "Available",
        };
      });
    return { facility, slots, availableCount: slots.filter((s) => s.bookable).length };
  });
}

// ---------------------------------------------------------------------------
// UC-08 — Admin: in-web CRUD fasilitas & jadwal
// ---------------------------------------------------------------------------
export type FacilityRuleCode = "NOT_FOUND" | "DUPLICATE_NAME" | "NO_CHANGE";

export class FacilityError extends Error {
  constructor(
    readonly code: FacilityRuleCode,
    message: string,
  ) {
    super(message);
    this.name = "FacilityError";
  }
}

export type AdminFacilityRow = SportsFacility & {
  /** Slot hari ini & ke depan per status. */
  upcomingAvailable: number;
  upcomingBooked: number;
  upcomingBlocked: number;
  /** Booking Confirmed/Modified yang belum dimulai (terdampak bila fasilitas dinonaktifkan). */
  upcomingActiveBookings: number;
};

/** Seluruh fasilitas termasuk Maintenance/Cleaning/Inactive + ringkasan slot ke depan (PRD 4.5). */
export async function listAdminFacilities(now: Date = new Date()): Promise<AdminFacilityRow[]> {
  const { date, time } = nowInJakarta(now);
  const result = await db.execute<{
    facility_id: string;
    available: number;
    booked: number;
    blocked: number;
    active_bookings: number;
  }>(sql`
    SELECT f.facility_id,
      (SELECT count(*)::int FROM schedules s WHERE s.facility_id = f.facility_id AND s.date >= ${date} AND s.slot_status = 'Available') AS available,
      (SELECT count(*)::int FROM schedules s WHERE s.facility_id = f.facility_id AND s.date >= ${date} AND s.slot_status = 'Booked') AS booked,
      (SELECT count(*)::int FROM schedules s WHERE s.facility_id = f.facility_id AND s.date >= ${date} AND s.slot_status = 'Blocked') AS blocked,
      (SELECT count(*)::int FROM bookings b JOIN schedules s ON s.schedule_id = b.schedule_id
         WHERE b.facility_id = f.facility_id AND b.booking_status IN ('Confirmed', 'Modified')
           AND (s.date > ${date} OR (s.date = ${date} AND s.start_time > ${time}))) AS active_bookings
    FROM sports_facilities f
  `);
  const stats = new Map(result.rows.map((row) => [row.facility_id, row]));
  const facilities = await db.select().from(sportsFacilities).orderBy(asc(sportsFacilities.facilityId));
  return facilities.map((facility) => {
    const stat = stats.get(facility.facilityId);
    return {
      ...facility,
      upcomingAvailable: Number(stat?.available ?? 0),
      upcomingBooked: Number(stat?.booked ?? 0),
      upcomingBlocked: Number(stat?.blocked ?? 0),
      upcomingActiveBookings: Number(stat?.active_bookings ?? 0),
    };
  });
}

/** Hitung booking Confirmed/Modified yang belum dimulai pada fasilitas (peringatan PRD 4.5). */
async function countAffectedBookings(executor: typeof db | Transaction, facilityId: string, now: Date): Promise<number> {
  const { date, time } = nowInJakarta(now);
  const result = await executor.execute<{ count: number }>(sql`
    SELECT count(*)::int AS count FROM bookings b JOIN schedules s ON s.schedule_id = b.schedule_id
    WHERE b.facility_id = ${facilityId} AND b.booking_status IN ('Confirmed', 'Modified')
      AND (s.date > ${date} OR (s.date = ${date} AND s.start_time > ${time}))
  `);
  return Number(result.rows[0]?.count ?? 0);
}

function isUniqueNameViolation(error: unknown): boolean {
  let current: unknown = error;
  for (let depth = 0; depth < 4 && current && typeof current === "object"; depth += 1) {
    const candidate = current as { code?: unknown; constraint?: unknown; cause?: unknown };
    if (candidate.code === "23505") return String(candidate.constraint ?? "").includes("facility_name");
    current = candidate.cause;
  }
  return false;
}

type FacilityDetails = { facilityName: string; operatingStartTime: string; operatingEndTime: string };

export type FacilitySavedResult = {
  facilityId: string;
  facilityName: string;
  schedule: OperatingScheduleResult;
};

/**
 * addFacility(details) — Sequence 9.1c 1.1 → 1.2. Status awal `Active` (State Machine 9.3b,
 * initial → Active) + generate slot 1 jam `Available` untuk 7 hari ke depan, dalam 1 transaksi.
 */
export async function addFacility(details: FacilityDetails, now: Date = new Date()): Promise<FacilitySavedResult> {
  try {
    return await db.transaction(async (tx) => {
      await advisoryXactLock(tx, "facility-seq");
      const [row] = await tx
        .select({
          maxSeq: sql<number>`COALESCE(MAX(CAST(split_part(${sportsFacilities.facilityId}, '-', 2) AS integer)), 0)`,
        })
        .from(sportsFacilities);
      const facilityId = `FAC-${String(Number(row?.maxSeq ?? 0) + 1).padStart(2, "0")}`;

      await tx.insert(sportsFacilities).values({
        facilityId,
        facilityName: details.facilityName,
        operatingStartTime: details.operatingStartTime,
        operatingEndTime: details.operatingEndTime,
        status: "Active",
      });
      const schedule = await setOperatingSchedule(
        tx,
        { facilityId, status: "Active" },
        details.operatingStartTime,
        details.operatingEndTime,
        now,
      );
      return { facilityId, facilityName: details.facilityName, schedule };
    });
  } catch (error) {
    if (isUniqueNameViolation(error)) {
      throw new FacilityError("DUPLICATE_NAME", `Nama fasilitas "${details.facilityName}" sudah dipakai.`);
    }
    throw error;
  }
}

/**
 * updateFacility(details) + setOperatingSchedule(start, end) — Sequence 9.1c 1.1 → 1.2 (self-transition
 * Active, State Machine 9.3b). Baris fasilitas dikunci `FOR UPDATE` agar tidak bentrok dengan setStatus.
 */
export async function updateFacility(
  facilityId: string,
  details: FacilityDetails,
  now: Date = new Date(),
): Promise<FacilitySavedResult> {
  try {
    return await db.transaction(async (tx) => {
      const [facility] = await tx
        .select()
        .from(sportsFacilities)
        .where(eq(sportsFacilities.facilityId, facilityId))
        .for("update");
      if (!facility) throw new FacilityError("NOT_FOUND", "Fasilitas tidak ditemukan.");

      await tx
        .update(sportsFacilities)
        .set({
          facilityName: details.facilityName,
          operatingStartTime: details.operatingStartTime,
          operatingEndTime: details.operatingEndTime,
          updatedAt: now,
        })
        .where(eq(sportsFacilities.facilityId, facilityId));

      const hoursChanged =
        facility.operatingStartTime !== details.operatingStartTime ||
        facility.operatingEndTime !== details.operatingEndTime;
      const schedule = hoursChanged
        ? await setOperatingSchedule(tx, facility, details.operatingStartTime, details.operatingEndTime, now)
        : { created: 0, deleted: 0, retired: 0, keptBooked: [] };
      return { facilityId, facilityName: details.facilityName, schedule };
    });
  } catch (error) {
    if (isUniqueNameViolation(error)) {
      throw new FacilityError("DUPLICATE_NAME", `Nama fasilitas "${details.facilityName}" sudah dipakai.`);
    }
    throw error;
  }
}

export type FacilityStatusResult = {
  facilityId: string;
  facilityName: string;
  from: FacilityStatus;
  to: FacilityStatus;
  slotsBlocked: number;
  slotsReleased: number;
  /** Booking Confirmed/Modified mendatang yang tetap berjalan & perlu ditangani di /admin/bookings. */
  affectedBookings: number;
};

/**
 * setStatus(status) — Sequence 9.1c 1.5 → 1.6, State Machine 9.3b.
 * Active → Maintenance/Cleaning/Inactive: slot Available hari ini & ke depan → Blocked (soft delete).
 * → Active: slot Blocked hari ini & ke depan (di dalam jam operasional) → Available.
 * Perubahan status fasilitas & slot terjadi dalam 1 transaksi.
 */
export async function setStatus(
  facilityId: string,
  status: FacilityStatus,
  now: Date = new Date(),
): Promise<FacilityStatusResult> {
  return db.transaction(async (tx) => {
    const [facility] = await tx
      .select()
      .from(sportsFacilities)
      .where(eq(sportsFacilities.facilityId, facilityId))
      .for("update");
    if (!facility) throw new FacilityError("NOT_FOUND", "Fasilitas tidak ditemukan.");
    if (facility.status === status) {
      throw new FacilityError("NO_CHANGE", `${facility.facilityName} sudah berstatus ${status}.`);
    }

    await tx
      .update(sportsFacilities)
      .set({ status, updatedAt: now })
      .where(eq(sportsFacilities.facilityId, facilityId));

    let slotsBlocked = 0;
    let slotsReleased = 0;
    if (status === "Active") {
      slotsReleased = await unblockUpcomingSlots(tx, facility, now);
    } else {
      slotsBlocked = await blockUpcomingSlots(tx, facilityId, now);
    }
    const affectedBookings = status === "Active" ? 0 : await countAffectedBookings(tx, facilityId, now);

    return {
      facilityId,
      facilityName: facility.facilityName,
      from: facility.status,
      to: status,
      slotsBlocked,
      slotsReleased,
      affectedBookings,
    };
  });
}

/** Fasilitas untuk pilihan filter / modal Modify (semua, urut ID). */
export async function listAllFacilities(): Promise<SportsFacility[]> {
  return db.select().from(sportsFacilities).orderBy(asc(sportsFacilities.facilityId));
}
