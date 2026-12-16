/**
 * Booking service — UC-03 Book Facility (+UC-04 Confirm, UC-05 Update Slot), UC-06 Cancel, UC-07 History.
 * Selaras Sequence 9.1a & State Machine 9.3a; FR-03, FR-04, FR-05, FR-06, FR-07, FR-08, FR-12.
 *
 * Jaminan konsistensi (CLAUDE.md aturan 3):
 *  - Setiap perubahan `bookings.booking_status` + `schedules.slot_status` terjadi dalam 1 transaksi.
 *  - lockSlot() = `SELECT ... FOR UPDATE` pada baris `schedules` → permintaan bersamaan ke slot sama
 *    diproses berurutan; yang kedua melihat slot sudah `Booked` (FR-04).
 *  - Advisory lock per pengguna → 2 permintaan bersamaan dari user yang sama di lapangan berbeda
 *    pada jam yang sama tidak bisa lolos cek FR-05 berbarengan.
 *  - Partial unique index `bookings_active_schedule_uidx` sebagai pengaman terakhir (kode 23505).
 *
 * modifyByAdmin / cancelByAdmin (UC-09, UC-10) dibangun di Tahap 3.
 */
import "server-only";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db, type Transaction } from "@/db";
import {
  bookings,
  schedules,
  sportsFacilities,
  users,
  type BookingStatus,
  type Schedule,
  type SportsFacility,
  type UserRole,
} from "@/db/schema";
import { REGISTERED_USER_ROLES } from "@/lib/roles";
import { buildBookingId } from "@/lib/ids";
import { compactDate, formatDateId, hasReachedJakarta, nowInJakarta } from "@/lib/time";
import { advisoryXactLock, getScheduleById, lockSlot, updateSlotStatus } from "./schedule.service";

export const ACTIVE_BOOKING_STATUSES: BookingStatus[] = ["Pending", "Confirmed", "Modified"];
const CANCELLABLE_STATUSES: BookingStatus[] = ["Confirmed", "Modified"];

export type BookingRuleCode =
  | "NOT_FOUND"
  | "FORBIDDEN"
  | "FACILITY_INACTIVE"
  | "OUTSIDE_HOURS"
  | "SLOT_BLOCKED"
  | "SLOT_TAKEN"
  | "USER_CONFLICT"
  | "TIME_PASSED"
  | "NOT_CANCELLABLE"
  | "CANCEL_TOO_LATE";

/** Penolakan aturan bisnis dengan pesan Bahasa Indonesia yang aman ditampilkan ke pengguna. */
export class BookingError extends Error {
  constructor(
    readonly code: BookingRuleCode,
    message: string,
  ) {
    super(message);
    this.name = "BookingError";
  }
}

export type BookingActor = { userId: string; name: string; role: UserRole };

export type BookingSummary = {
  scheduleId: string;
  facilityId: string;
  facilityName: string;
  date: string;
  dateLabel: string;
  startTime: string;
  endTime: string;
  bookerName: string;
};

/** Penolakan yang dicatat sebagai baris `Rejected` (State Machine 9.3a: Pending → Rejected). */
const RECORDED_REJECTIONS: BookingRuleCode[] = [
  "FACILITY_INACTIVE",
  "OUTSIDE_HOURS",
  "SLOT_BLOCKED",
  "SLOT_TAKEN",
  "USER_CONFLICT",
  "TIME_PASSED",
];

type Executor = typeof db | Transaction;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function slotLabel(schedule: Pick<Schedule, "startTime" | "endTime">): string {
  return `${schedule.startTime}–${schedule.endTime}`;
}

function assertCanBook(actor: BookingActor): void {
  if (!REGISTERED_USER_ROLES.includes(actor.role)) {
    throw new BookingError(
      "FORBIDDEN",
      "Peran Anda hanya dapat memantau slot. Pemesanan dilakukan oleh Student, Lecturer, atau Staff.",
    );
  }
}

/** Ambil kode error PostgreSQL dari error pg / DrizzleQueryError (dibungkus di `cause`). */
function pgErrorInfo(error: unknown): { code?: string; constraint?: string } {
  let current: unknown = error;
  for (let depth = 0; depth < 4 && current && typeof current === "object"; depth += 1) {
    const candidate = current as { code?: unknown; constraint?: unknown; cause?: unknown };
    if (typeof candidate.code === "string") {
      return {
        code: candidate.code,
        constraint: typeof candidate.constraint === "string" ? candidate.constraint : undefined,
      };
    }
    current = candidate.cause;
  }
  return {};
}

/** Terjemahkan unique violation (23505) partial index menjadi BookingError FR-04; selain itu null. */
function translateDbError(error: unknown, slot?: Pick<Schedule, "startTime" | "endTime">): BookingError | null {
  if (error instanceof BookingError) return error;
  if (pgErrorInfo(error).code === "23505") {
    const when = slot ? ` ${slotLabel(slot)}` : "";
    return new BookingError(
      "SLOT_TAKEN",
      `Slot${when} baru saja dipesan pengguna lain (FR-04). Silakan pilih slot lain.`,
    );
  }
  return null;
}

async function getFacility(executor: Executor, facilityId: string): Promise<SportsFacility | null> {
  const [row] = await executor
    .select()
    .from(sportsFacilities)
    .where(eq(sportsFacilities.facilityId, facilityId))
    .limit(1);
  return row ?? null;
}

/** BK-YYYYMMDD-XXX berurutan per tanggal slot; dikunci advisory lock agar tidak bentrok saat bersamaan. */
async function nextBookingId(tx: Transaction, slotDate: string): Promise<string> {
  await advisoryXactLock(tx, `booking-seq:${slotDate}`);
  const prefix = `BK-${compactDate(slotDate)}-`;
  const [row] = await tx
    .select({
      maxSeq: sql<number>`COALESCE(MAX(CAST(split_part(${bookings.bookingId}, '-', 3) AS integer)), 0)`,
    })
    .from(bookings)
    .where(sql`${bookings.bookingId} LIKE ${`${prefix}%`}`);
  return buildBookingId(slotDate, Number(row?.maxSeq ?? 0) + 1);
}

// ---------------------------------------------------------------------------
// validateBookingRules (Sequence 9.1a langkah 2.4)
// ---------------------------------------------------------------------------
/**
 * Validasi FR-03, FR-04, FR-05 + waktu belum lewat (WIB). Melempar BookingError bila gagal.
 * Dipanggil di dalam transaksi setelah lockSlot() saat konfirmasi, dan tanpa lock untuk pratinjau.
 */
export async function validateBookingRules(
  executor: Executor,
  userId: string,
  schedule: Schedule,
  facility: SportsFacility,
  now: Date = new Date(),
): Promise<void> {
  // FR-03: fasilitas harus Active dan slot di dalam jam operasional.
  if (facility.status !== "Active") {
    throw new BookingError(
      "FACILITY_INACTIVE",
      `${facility.facilityName} sedang berstatus ${facility.status} sehingga tidak dapat dipesan (FR-03).`,
    );
  }
  if (schedule.startTime < facility.operatingStartTime || schedule.endTime > facility.operatingEndTime) {
    throw new BookingError(
      "OUTSIDE_HOURS",
      `Slot ${slotLabel(schedule)} berada di luar jam operasional ${facility.operatingStartTime}–${facility.operatingEndTime} (FR-03).`,
    );
  }

  // Waktu slot belum lewat (WIB).
  if (hasReachedJakarta(schedule.date, schedule.startTime, now)) {
    throw new BookingError(
      "TIME_PASSED",
      `Waktu slot ${slotLabel(schedule)} pada ${formatDateId(schedule.date)} sudah lewat. Pilih slot lain.`,
    );
  }

  // FR-04: slot Available dan tidak ada booking aktif pada scheduleId.
  if (schedule.slotStatus === "Blocked") {
    throw new BookingError(
      "SLOT_BLOCKED",
      `Slot ${slotLabel(schedule)} sedang diblokir (Maintenance/Cleaning) dan tidak dapat dipesan (FR-03).`,
    );
  }
  const [activeOnSlot] = await executor
    .select({ bookingId: bookings.bookingId })
    .from(bookings)
    .where(and(eq(bookings.scheduleId, schedule.scheduleId), inArray(bookings.bookingStatus, ACTIVE_BOOKING_STATUSES)))
    .limit(1);
  if (schedule.slotStatus !== "Available" || activeOnSlot) {
    throw new BookingError(
      "SLOT_TAKEN",
      `Slot ${slotLabel(schedule)} di ${facility.facilityName} baru saja dipesan pengguna lain (FR-04). Silakan pilih slot lain.`,
    );
  }

  // FR-05: 1 pengguna maksimal 1 fasilitas pada tanggal + jam mulai yang sama.
  const [conflict] = await executor
    .select({ facilityName: sportsFacilities.facilityName })
    .from(bookings)
    .innerJoin(schedules, eq(bookings.scheduleId, schedules.scheduleId))
    .innerJoin(sportsFacilities, eq(bookings.facilityId, sportsFacilities.facilityId))
    .where(
      and(
        eq(bookings.userId, userId),
        inArray(bookings.bookingStatus, ACTIVE_BOOKING_STATUSES),
        eq(schedules.date, schedule.date),
        eq(schedules.startTime, schedule.startTime),
      ),
    )
    .limit(1);
  if (conflict) {
    throw new BookingError(
      "USER_CONFLICT",
      `Anda sudah memiliki pemesanan aktif pada jam ${slotLabel(schedule)} di ${conflict.facilityName} (FR-05). Satu pengguna hanya dapat memesan 1 lapangan pada jam yang sama.`,
    );
  }
}

// ---------------------------------------------------------------------------
// Pratinjau (Sequence 9.1a 2.4 → 2.5 displayBookingSummary, FR-12) — tanpa menulis data
// ---------------------------------------------------------------------------
export async function previewBooking(actor: BookingActor, scheduleId: string): Promise<BookingSummary> {
  assertCanBook(actor);
  const schedule = await getScheduleById(scheduleId);
  const facility = schedule ? await getFacility(db, schedule.facilityId) : null;
  if (!schedule || !facility) {
    throw new BookingError("NOT_FOUND", "Slot tidak ditemukan. Muat ulang halaman lalu pilih slot kembali.");
  }
  await validateBookingRules(db, actor.userId, schedule, facility);
  return {
    scheduleId: schedule.scheduleId,
    facilityId: facility.facilityId,
    facilityName: facility.facilityName,
    date: schedule.date,
    dateLabel: formatDateId(schedule.date),
    startTime: schedule.startTime,
    endTime: schedule.endTime,
    bookerName: actor.name,
  };
}

// ---------------------------------------------------------------------------
// createBooking → lockSlot → validateBookingRules → confirmBooking → updateSlotStatus(Booked)
// ---------------------------------------------------------------------------
export type CreateBookingResult =
  | { ok: true; bookingId: string; summary: BookingSummary }
  | { ok: false; code: BookingRuleCode; message: string; rejectedBookingId?: string };

/** confirmBooking (Sequence 9.1a langkah 3.1): Pending → Confirmed. */
export async function confirmBooking(tx: Transaction, bookingId: string): Promise<void> {
  await tx
    .update(bookings)
    .set({ bookingStatus: "Confirmed" })
    .where(and(eq(bookings.bookingId, bookingId), eq(bookings.bookingStatus, "Pending")));
}

/**
 * UC-03/04/05 dalam 1 transaksi atomik. Gagal validasi → baris `Rejected` dicatat (alasan di
 * `actionReason`), slot tidak berubah, lock dilepas saat commit (releaseSlotLock).
 */
export async function createBooking(actor: BookingActor, scheduleId: string): Promise<CreateBookingResult> {
  try {
    assertCanBook(actor);
  } catch (error) {
    if (error instanceof BookingError) return { ok: false, code: error.code, message: error.message };
    throw error;
  }
  const locked: { slot?: Schedule } = {};

  try {
    return await db.transaction(async (tx) => {
      // Serialisasi permintaan milik user yang sama (FR-05 aman dari race antar-lapangan).
      await advisoryXactLock(tx, `booking-user:${actor.userId}`);

      const schedule = await lockSlot(tx, scheduleId);
      const facility = schedule ? await getFacility(tx, schedule.facilityId) : null;
      if (!schedule || !facility) {
        throw new BookingError("NOT_FOUND", "Slot tidak ditemukan. Muat ulang halaman lalu pilih slot kembali.");
      }
      locked.slot = schedule;

      const summary: BookingSummary = {
        scheduleId: schedule.scheduleId,
        facilityId: facility.facilityId,
        facilityName: facility.facilityName,
        date: schedule.date,
        dateLabel: formatDateId(schedule.date),
        startTime: schedule.startTime,
        endTime: schedule.endTime,
        bookerName: actor.name,
      };

      try {
        await validateBookingRules(tx, actor.userId, schedule, facility);
      } catch (error) {
        if (error instanceof BookingError && RECORDED_REJECTIONS.includes(error.code)) {
          // Pending → Rejected (State Machine 9.3a). Status Rejected tidak termasuk partial index.
          const rejectedBookingId = await nextBookingId(tx, schedule.date);
          await tx.insert(bookings).values({
            bookingId: rejectedBookingId,
            userId: actor.userId,
            facilityId: facility.facilityId,
            scheduleId: schedule.scheduleId,
            bookingStatus: "Rejected",
            actionReason: error.message,
          });
          return { ok: false as const, code: error.code, message: error.message, rejectedBookingId };
        }
        throw error;
      }

      // createBooking [Pending] → confirmBooking [Confirmed] → updateSlotStatus(Booked).
      const bookingId = await nextBookingId(tx, schedule.date);
      await tx.insert(bookings).values({
        bookingId,
        userId: actor.userId,
        facilityId: facility.facilityId,
        scheduleId: schedule.scheduleId,
        bookingStatus: "Pending",
      });
      await confirmBooking(tx, bookingId);
      await updateSlotStatus(tx, schedule.scheduleId, "Booked");

      return { ok: true as const, bookingId, summary };
    });
  } catch (error) {
    const translated = translateDbError(error, locked.slot);
    if (!translated) throw error;
    return { ok: false, code: translated.code, message: translated.message };
  }
}

// ---------------------------------------------------------------------------
// cancelByUser (UC-06 / FR-06 + FR-07)
// ---------------------------------------------------------------------------
export async function cancelByUser(
  actor: Pick<BookingActor, "userId">,
  bookingId: string,
  now: Date = new Date(),
): Promise<{ bookingId: string; summary: string }> {
  return db.transaction(async (tx) => {
    const [booking] = await tx
      .select()
      .from(bookings)
      .where(and(eq(bookings.bookingId, bookingId), eq(bookings.userId, actor.userId)))
      .for("update");
    if (!booking) {
      throw new BookingError("NOT_FOUND", "Booking tidak ditemukan pada akun Anda.");
    }

    const schedule = await lockSlot(tx, booking.scheduleId);
    const facility = await getFacility(tx, booking.facilityId);
    if (!schedule || !facility) {
      throw new BookingError("NOT_FOUND", "Data slot booking tidak ditemukan.");
    }

    if (!CANCELLABLE_STATUSES.includes(booking.bookingStatus)) {
      throw new BookingError(
        "NOT_CANCELLABLE",
        `Booking ${booking.bookingId} berstatus ${booking.bookingStatus} sehingga tidak dapat dibatalkan.`,
      );
    }
    // FR-06: currentTime < startTime (WIB), dicek ulang di server.
    if (hasReachedJakarta(schedule.date, schedule.startTime, now)) {
      throw new BookingError(
        "CANCEL_TOO_LATE",
        "Tidak dapat dibatalkan setelah waktu bermain dimulai (FR-06).",
      );
    }

    // Soft delete: status Cancelled + slot dilepas dalam transaksi yang sama (FR-07).
    await tx
      .update(bookings)
      .set({ bookingStatus: "Cancelled" })
      .where(eq(bookings.bookingId, booking.bookingId));
    await updateSlotStatus(tx, schedule.scheduleId, facility.status === "Active" ? "Available" : "Blocked");

    return {
      bookingId: booking.bookingId,
      summary: `${facility.facilityName}, ${formatDateId(schedule.date)} ${slotLabel(schedule)}`,
    };
  });
}

// ---------------------------------------------------------------------------
// Evaluasi waktu otomatis: Confirmed/Modified → Completed saat currentTime >= endTime (State Machine 9.3a)
// ---------------------------------------------------------------------------
export async function syncCompletedBookings(now: Date = new Date()): Promise<number> {
  const { date, time } = nowInJakarta(now);
  const result = await db.execute(sql`
    UPDATE ${bookings} AS b
    SET booking_status = 'Completed'
    FROM ${schedules} AS s
    WHERE b.schedule_id = s.schedule_id
      AND b.booking_status IN ('Confirmed', 'Modified')
      AND (s.date < ${date} OR (s.date = ${date} AND s.end_time <= ${time}))
  `);
  return result.rowCount ?? 0;
}

// ---------------------------------------------------------------------------
// getBookingHistory (UC-07 / FR-08)
// ---------------------------------------------------------------------------
export type BookingHistoryItem = {
  bookingId: string;
  facilityName: string;
  date: string;
  startTime: string;
  endTime: string;
  bookingStatus: BookingStatus;
  createdAt: Date;
  actionReason: string | null;
  modifiedByName: string | null;
  modifiedByRole: UserRole | null;
  isUpcoming: boolean;
  hasStarted: boolean;
  canCancel: boolean;
};

export async function getBookingHistory(
  userId: string,
  now: Date = new Date(),
): Promise<{ upcoming: BookingHistoryItem[]; past: BookingHistoryItem[] }> {
  const modifier = alias(users, "modifier");
  const rows = await db
    .select({
      bookingId: bookings.bookingId,
      facilityName: sportsFacilities.facilityName,
      date: schedules.date,
      startTime: schedules.startTime,
      endTime: schedules.endTime,
      bookingStatus: bookings.bookingStatus,
      createdAt: bookings.createdAt,
      actionReason: bookings.actionReason,
      modifiedByName: modifier.name,
      modifiedByRole: modifier.role,
    })
    .from(bookings)
    .innerJoin(schedules, eq(bookings.scheduleId, schedules.scheduleId))
    .innerJoin(sportsFacilities, eq(bookings.facilityId, sportsFacilities.facilityId))
    .leftJoin(modifier, eq(bookings.modifiedBy, modifier.userId))
    .where(eq(bookings.userId, userId))
    .orderBy(desc(schedules.date), desc(schedules.startTime), desc(bookings.createdAt));

  const items: BookingHistoryItem[] = rows.map((row) => {
    const ended = hasReachedJakarta(row.date, row.endTime, now);
    const hasStarted = hasReachedJakarta(row.date, row.startTime, now);
    const active = CANCELLABLE_STATUSES.includes(row.bookingStatus);
    return {
      ...row,
      isUpcoming: active && !ended,
      hasStarted,
      canCancel: active && !hasStarted,
    };
  });

  return {
    // Akan Datang: paling dekat lebih dulu.
    upcoming: items.filter((item) => item.isUpcoming).reverse(),
    past: items.filter((item) => !item.isUpcoming),
  };
}
