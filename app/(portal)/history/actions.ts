"use server";

/** Server Action UC-06 Cancel Booking (pembatalan mandiri, FR-06 + FR-07). */
import { refresh } from "next/cache";
import { ROUTE_ACCESS, requireSession } from "@/lib/auth";
import { BookingError, cancelByUser } from "@/lib/services/booking.service";
import { cancelBookingSchema } from "@/lib/validators";

export type CancelBookingResult = { ok: true; bookingId: string; summary: string } | { ok: false; message: string };

export async function cancelBookingAction(bookingId: string): Promise<CancelBookingResult> {
  const session = await requireSession(ROUTE_ACCESS.history);
  const parsed = cancelBookingSchema.safeParse({ bookingId });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Kode booking tidak valid." };
  }
  try {
    const result = await cancelByUser(session.user, parsed.data.bookingId);
    refresh();
    return { ok: true, ...result };
  } catch (error) {
    refresh();
    if (error instanceof BookingError) return { ok: false, message: error.message };
    console.error("[booking:cancel]", error);
    return { ok: false, message: "Terjadi gangguan saat membatalkan pemesanan. Silakan coba lagi." };
  }
}
