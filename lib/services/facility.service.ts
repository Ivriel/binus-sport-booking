/**
 * Facility service — UC-02 Check Facility Availability (FR-02, FR-03).
 * addFacility / updateFacility / setStatus (UC-08) dibangun di Tahap 3.
 */
import "server-only";
import { asc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { sportsFacilities, type SlotStatus, type SportsFacility } from "@/db/schema";
import { hasReachedJakarta } from "@/lib/time";
import { ensureSchedulesForDate, getSchedulesForDate } from "./schedule.service";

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
