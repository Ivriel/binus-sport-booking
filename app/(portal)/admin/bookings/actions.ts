"use server";

/** Server Actions UC-09 Modify & UC-10 Cancel Booking oleh Admin (FR-10, FR-07) — Sequence 9.1b langkah 2.x. */
import { refresh } from "next/cache";
import { ROUTE_ACCESS, requireSession } from "@/lib/auth";
import { BookingError, cancelByAdmin, modifyByAdmin } from "@/lib/services/booking.service";
import { getAvailableSlots } from "@/lib/services/facility.service";
import { addDays, isValidDateString, todayInJakarta } from "@/lib/time";
import { adminCancelBookingSchema, adminModifyBookingSchema, BOOKING_WINDOW_DAYS, facilityIdSchema } from "@/lib/validators";

const GENERIC_ERROR = "Terjadi gangguan saat memproses booking. Silakan coba lagi.";

export type AdminBookingActionResult = { ok: true; bookingId: string; summary: string } | { ok: false; message: string };

export type ReplacementSlot = { scheduleId: string; startTime: string; endTime: string; bookable: boolean; display: string };
export type ReplacementSlotsResult =
  | { ok: true; facilityStatus: string; slots: ReplacementSlot[] }
  | { ok: false; message: string };

/** Slot pengganti untuk modal Modify (generate slot bila belum ada, PRD 4.2). Tidak menulis booking. */
export async function getReplacementSlotsAction(facilityId: string, date: string): Promise<ReplacementSlotsResult> {
  await requireSession(ROUTE_ACCESS.admin);
  const id = facilityIdSchema.safeParse(facilityId);
  const today = todayInJakarta();
  if (!id.success) return { ok: false, message: "Lapangan tidak valid." };
  if (!isValidDateString(date) || date < today || date > addDays(today, BOOKING_WINDOW_DAYS)) {
    return { ok: false, message: `Tanggal harus antara hari ini dan ${BOOKING_WINDOW_DAYS} hari ke depan.` };
  }
  try {
    const availability = await getAvailableSlots(date);
    const facility = availability.find((item) => item.facility.facilityId === id.data);
    if (!facility) return { ok: false, message: "Lapangan tidak tersedia (Inactive) untuk dipesan." };
    return {
      ok: true,
      facilityStatus: facility.facility.status,
      slots: facility.slots.map(({ scheduleId, startTime, endTime, bookable, display }) => ({
        scheduleId,
        startTime,
        endTime,
        bookable,
        display,
      })),
    };
  } catch (error) {
    console.error("[admin-booking:slots]", error);
    return { ok: false, message: GENERIC_ERROR };
  }
}

function handleError(error: unknown, scope: string): { ok: false; message: string } {
  if (error instanceof BookingError) return { ok: false, message: error.message };
  console.error(`[admin-booking:${scope}]`, error);
  return { ok: false, message: GENERIC_ERROR };
}

/** UC-09 modifyByAdmin — actionReason wajib (Zod + service), modifiedBy = admin.userId. */
export async function modifyBookingAction(input: {
  bookingId: string;
  newScheduleId: string;
  actionReason: string;
}): Promise<AdminBookingActionResult> {
  const session = await requireSession(ROUTE_ACCESS.admin);
  const parsed = adminModifyBookingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Data perubahan tidak valid." };
  try {
    const result = await modifyByAdmin(session.user, parsed.data.bookingId, parsed.data.newScheduleId, parsed.data.actionReason);
    refresh();
    return { ok: true, ...result };
  } catch (error) {
    refresh();
    return handleError(error, "modify");
  }
}

/** UC-10 cancelByAdmin — actionReason wajib (Zod + service), modifiedBy = admin.userId. */
export async function cancelBookingByAdminAction(input: {
  bookingId: string;
  actionReason: string;
}): Promise<AdminBookingActionResult> {
  const session = await requireSession(ROUTE_ACCESS.admin);
  const parsed = adminCancelBookingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Data pembatalan tidak valid." };
  try {
    const result = await cancelByAdmin(session.user, parsed.data.bookingId, parsed.data.actionReason);
    refresh();
    return { ok: true, ...result };
  } catch (error) {
    refresh();
    return handleError(error, "cancel");
  }
}
