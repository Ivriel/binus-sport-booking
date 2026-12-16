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
 * Tahap 3: modifyByAdmin / cancelByAdmin (UC-09, UC-10 / FR-10, Sequence 9.1b) + listAdminBookings.
 */
import "server-only";
import { and, desc, eq, ilike, inArray, ne, or, sql, type SQL } from "drizzle-orm";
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
  | "CANCEL_TOO_LATE"
  | "REASON_REQUIRED"
  | "SAME_SLOT"
  | "BOOKING_ENDED";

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
  options: { excludeBookingId?: string } = {},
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
        // modifyByAdmin: booking yang sedang dipindahkan tidak dihitung sebagai konflik dirinya sendiri.
        options.excludeBookingId ? ne(bookings.bookingId, options.excludeBookingId) : undefined,
      ),
    )
    .limit(1);
  if (conflict) {
    throw new BookingError(
      "USER_CONFLICT",
      options.excludeBookingId
        ? `Pemesan sudah memiliki pemesanan aktif lain pada jam ${slotLabel(schedule)} di ${conflict.facilityName} (FR-05). Pilih jam lain.`
        : `Anda sudah memiliki pemesanan aktif pada jam ${slotLabel(schedule)} di ${conflict.facilityName} (FR-05). Satu pengguna hanya dapat memesan 1 lapangan pada jam yang sama.`,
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

// ---------------------------------------------------------------------------
// UC-09 & UC-10 — Manage Booking Records (FR-10, Sequence 9.1b langkah 2.x)
// ---------------------------------------------------------------------------
export type AdminActor = Pick<BookingActor, "userId" | "role">;

function assertAdmin(actor: AdminActor): void {
  if (actor.role !== "Admin") {
    throw new BookingError("FORBIDDEN", "Hanya Sports Facility Administrator yang dapat mengelola booking.");
  }
}

/** FR-10 / Sequence 9.1b 2.10: `validationError("Reason is required")` bila alasan kosong. */
function requireReason(reason: string): string {
  const trimmed = reason.trim();
  if (trimmed.length === 0) {
    throw new BookingError("REASON_REQUIRED", "Reason is required — alasan wajib diisi (FR-10).");
  }
  return trimmed;
}

/** Ambil booking (tanpa lock) untuk mengetahui pemiliknya sebelum urutan lock ditegakkan. */
async function getBookingOwner(bookingId: string): Promise<string | null> {
  const [row] = await db.select({ userId: bookings.userId }).from(bookings).where(eq(bookings.bookingId, bookingId)).limit(1);
  return row?.userId ?? null;
}

export type AdminActionResult = { bookingId: string; summary: string };

/**
 * modifyByAdmin(newScheduleId, reason, adminId) — Sequence 9.1b 2.1 → 2.2 → 2.3, State Machine 9.3a
 * (Confirmed/Modified → Modified). 1 transaksi atomik dengan urutan lock tetap:
 * advisory lock pemesan → baris booking `FOR UPDATE` → slot lama & baru `FOR UPDATE` (urut ID, bebas deadlock)
 * → validateBookingRules (FR-03/04/05, pemesan) → slot lama Available/Blocked → slot baru Booked
 * → booking Modified + actionReason + modifiedBy.
 */
export async function modifyByAdmin(
  admin: AdminActor,
  bookingId: string,
  newScheduleId: string,
  reason: string,
  now: Date = new Date(),
): Promise<AdminActionResult> {
  assertAdmin(admin);
  const actionReason = requireReason(reason);
  const ownerId = await getBookingOwner(bookingId);
  if (!ownerId) throw new BookingError("NOT_FOUND", "Booking tidak ditemukan.");
  const locked: { slot?: Schedule } = {};

  try {
    return await db.transaction(async (tx) => {
      await advisoryXactLock(tx, `booking-user:${ownerId}`);
      const [booking] = await tx.select().from(bookings).where(eq(bookings.bookingId, bookingId)).for("update");
      if (!booking) throw new BookingError("NOT_FOUND", "Booking tidak ditemukan.");
      if (!CANCELLABLE_STATUSES.includes(booking.bookingStatus)) {
        throw new BookingError(
          "NOT_CANCELLABLE",
          `Booking ${booking.bookingId} berstatus ${booking.bookingStatus} sehingga tidak dapat diubah.`,
        );
      }
      if (booking.scheduleId === newScheduleId) {
        throw new BookingError("SAME_SLOT", "Slot pengganti sama dengan slot saat ini. Pilih slot lain.");
      }

      // Kunci kedua slot dengan urutan deterministik.
      const [firstId, secondId] = [booking.scheduleId, newScheduleId].sort();
      const first = await lockSlot(tx, firstId);
      const second = await lockSlot(tx, secondId);
      const oldSlot = firstId === booking.scheduleId ? first : second;
      const newSlot = firstId === newScheduleId ? first : second;
      if (!oldSlot) throw new BookingError("NOT_FOUND", "Slot lama booking tidak ditemukan.");
      if (!newSlot) throw new BookingError("NOT_FOUND", "Slot pengganti tidak ditemukan. Muat ulang lalu pilih kembali.");
      locked.slot = newSlot;

      if (hasReachedJakarta(oldSlot.date, oldSlot.endTime, now)) {
        throw new BookingError("BOOKING_ENDED", `Booking ${booking.bookingId} sudah selesai sehingga tidak dapat diubah.`);
      }

      const oldFacility = await getFacility(tx, oldSlot.facilityId);
      const newFacility = await getFacility(tx, newSlot.facilityId);
      if (!oldFacility || !newFacility) throw new BookingError("NOT_FOUND", "Data fasilitas tidak ditemukan.");

      // FR-03/04/05 untuk pemesan pada slot baru (booking ini sendiri dikecualikan dari cek FR-05).
      await validateBookingRules(tx, booking.userId, newSlot, newFacility, now, { excludeBookingId: booking.bookingId });

      // 2.2 release old slot, 2.3 lockSlot/updateSlotStatus(Booked) new slot — atomik dengan booking.
      await tx
        .update(bookings)
        .set({
          facilityId: newFacility.facilityId,
          scheduleId: newSlot.scheduleId,
          bookingStatus: "Modified",
          actionReason,
          modifiedBy: admin.userId,
        })
        .where(eq(bookings.bookingId, booking.bookingId));
      await updateSlotStatus(tx, oldSlot.scheduleId, oldFacility.status === "Active" ? "Available" : "Blocked");
      await updateSlotStatus(tx, newSlot.scheduleId, "Booked");

      return {
        bookingId: booking.bookingId,
        summary: `${oldFacility.facilityName} ${slotLabel(oldSlot)} (${formatDateId(oldSlot.date)}) → ${newFacility.facilityName} ${slotLabel(newSlot)} (${formatDateId(newSlot.date)})`,
      };
    });
  } catch (error) {
    const translated = translateDbError(error, locked.slot);
    if (translated) throw translated;
    throw error;
  }
}

/**
 * cancelByAdmin(reason, adminId) — Sequence 9.1b 2.6 → 2.7, State Machine 9.3a (→ Cancelled).
 * Slot dikembalikan Available, atau tetap Blocked bila fasilitas sedang non-aktif (PRD 4.6).
 */
export async function cancelByAdmin(
  admin: AdminActor,
  bookingId: string,
  reason: string,
  now: Date = new Date(),
): Promise<AdminActionResult> {
  assertAdmin(admin);
  const actionReason = requireReason(reason);

  return db.transaction(async (tx) => {
    const [booking] = await tx.select().from(bookings).where(eq(bookings.bookingId, bookingId)).for("update");
    if (!booking) throw new BookingError("NOT_FOUND", "Booking tidak ditemukan.");
    const schedule = await lockSlot(tx, booking.scheduleId);
    const facility = await getFacility(tx, booking.facilityId);
    if (!schedule || !facility) throw new BookingError("NOT_FOUND", "Data slot booking tidak ditemukan.");

    if (!CANCELLABLE_STATUSES.includes(booking.bookingStatus)) {
      throw new BookingError(
        "NOT_CANCELLABLE",
        `Booking ${booking.bookingId} berstatus ${booking.bookingStatus} sehingga tidak dapat dibatalkan.`,
      );
    }
    if (hasReachedJakarta(schedule.date, schedule.endTime, now)) {
      throw new BookingError("BOOKING_ENDED", `Booking ${booking.bookingId} sudah selesai sehingga tidak dapat dibatalkan.`);
    }

    await tx
      .update(bookings)
      .set({ bookingStatus: "Cancelled", actionReason, modifiedBy: admin.userId })
      .where(eq(bookings.bookingId, booking.bookingId));
    await updateSlotStatus(tx, schedule.scheduleId, facility.status === "Active" ? "Available" : "Blocked");

    return {
      bookingId: booking.bookingId,
      summary: `${facility.facilityName}, ${formatDateId(schedule.date)} ${slotLabel(schedule)}`,
    };
  });
}

// ---------------------------------------------------------------------------
// Daftar booking lintas pengguna untuk /admin/bookings (UC-09)
// ---------------------------------------------------------------------------
export const ADMIN_BOOKING_STATUS_FILTERS = ["All", "Confirmed", "Modified", "Cancelled", "Completed", "Rejected"] as const;
export type AdminBookingStatusFilter = (typeof ADMIN_BOOKING_STATUS_FILTERS)[number];

export type AdminBookingFilters = {
  status: AdminBookingStatusFilter;
  facilityId: string | null;
  query: string;
};

export type AdminBookingItem = {
  bookingId: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  facilityId: string;
  facilityName: string;
  facilityStatus: SportsFacility["status"];
  date: string;
  startTime: string;
  endTime: string;
  bookingStatus: BookingStatus;
  createdAt: Date;
  actionReason: string | null;
  modifiedByName: string | null;
  canManage: boolean;
};

export const ADMIN_BOOKING_LIST_LIMIT = 200;

export async function listAdminBookings(
  filters: AdminBookingFilters,
  now: Date = new Date(),
): Promise<{ items: AdminBookingItem[]; total: number; counts: Record<BookingStatus, number> }> {
  const owner = alias(users, "owner");
  const modifier = alias(users, "modifier");
  const conditions: (SQL | undefined)[] = [];
  if (filters.status !== "All") conditions.push(eq(bookings.bookingStatus, filters.status));
  if (filters.facilityId) conditions.push(eq(bookings.facilityId, filters.facilityId));
  const query = filters.query.trim();
  if (query) {
    const pattern = `%${query.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    conditions.push(or(ilike(bookings.bookingId, pattern), ilike(owner.name, pattern), ilike(owner.binusId, pattern)));
  }
  const where = and(...conditions);

  const rows = await db
    .select({
      bookingId: bookings.bookingId,
      userId: bookings.userId,
      userName: owner.name,
      userRole: owner.role,
      facilityId: bookings.facilityId,
      facilityName: sportsFacilities.facilityName,
      facilityStatus: sportsFacilities.status,
      date: schedules.date,
      startTime: schedules.startTime,
      endTime: schedules.endTime,
      bookingStatus: bookings.bookingStatus,
      createdAt: bookings.createdAt,
      actionReason: bookings.actionReason,
      modifiedByName: modifier.name,
    })
    .from(bookings)
    .innerJoin(owner, eq(bookings.userId, owner.userId))
    .innerJoin(schedules, eq(bookings.scheduleId, schedules.scheduleId))
    .innerJoin(sportsFacilities, eq(bookings.facilityId, sportsFacilities.facilityId))
    .leftJoin(modifier, eq(bookings.modifiedBy, modifier.userId))
    .where(where)
    .orderBy(desc(schedules.date), desc(schedules.startTime), desc(bookings.createdAt))
    .limit(ADMIN_BOOKING_LIST_LIMIT);

  const [totalRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(bookings)
    .innerJoin(owner, eq(bookings.userId, owner.userId))
    .where(where);

  const countRows = await db
    .select({ status: bookings.bookingStatus, count: sql<number>`count(*)::int` })
    .from(bookings)
    .groupBy(bookings.bookingStatus);
  const counts = { Pending: 0, Confirmed: 0, Modified: 0, Cancelled: 0, Completed: 0, Rejected: 0 } as Record<BookingStatus, number>;
  for (const row of countRows) counts[row.status] = Number(row.count);

  return {
    items: rows.map((row) => ({
      ...row,
      canManage: CANCELLABLE_STATUSES.includes(row.bookingStatus) && !hasReachedJakarta(row.date, row.endTime, now),
    })),
    total: Number(totalRow?.count ?? 0),
    counts,
  };
}
