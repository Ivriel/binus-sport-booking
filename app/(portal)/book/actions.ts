"use server";

/**
 * Server Actions UC-03/04/05 (Pesan Lapangan). Input divalidasi ulang dengan Zod;
 * userId selalu diambil dari sesi, tidak pernah dari klien.
 */
import { refresh } from "next/cache";
import { ROUTE_ACCESS, requireSession } from "@/lib/auth";
import {
  BookingError,
  createBooking,
  previewBooking,
  type BookingSummary,
} from "@/lib/services/booking.service";
import { bookingRequestSchema } from "@/lib/validators";

const GENERIC_ERROR = "Terjadi gangguan saat memproses pemesanan. Silakan coba lagi.";

export type PreviewBookingResult = { ok: true; summary: BookingSummary } | { ok: false; message: string };

export type ConfirmBookingResult =
  | { ok: true; bookingId: string; summary: BookingSummary }
  | { ok: false; message: string };

/** Langkah 3 → 4: validasi aturan (FR-03/04/05) lalu tampilkan ringkasan FR-12. Tidak menulis data. */
export async function previewBookingAction(scheduleId: string): Promise<PreviewBookingResult> {
  const session = await requireSession(ROUTE_ACCESS.book);
  const parsed = bookingRequestSchema.safeParse({ scheduleId });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Slot tidak valid." };
  }
  try {
    const summary = await previewBooking(session.user, parsed.data.scheduleId);
    return { ok: true, summary };
  } catch (error) {
    if (error instanceof BookingError) return { ok: false, message: error.message };
    console.error("[booking:preview]", error);
    return { ok: false, message: GENERIC_ERROR };
  }
}

/** Langkah 5: Konfirmasi Pemesanan — transaksi atomik createBooking → confirmBooking → slot Booked. */
export async function confirmBookingAction(scheduleId: string): Promise<ConfirmBookingResult> {
  const session = await requireSession(ROUTE_ACCESS.book);
  const parsed = bookingRequestSchema.safeParse({ scheduleId });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Slot tidak valid." };
  }
  try {
    const result = await createBooking(session.user, parsed.data.scheduleId);
    refresh();
    if (!result.ok) return { ok: false, message: result.message };
    return { ok: true, bookingId: result.bookingId, summary: result.summary };
  } catch (error) {
    if (error instanceof BookingError) return { ok: false, message: error.message };
    console.error("[booking:create]", error);
    return { ok: false, message: GENERIC_ERROR };
  }
}
