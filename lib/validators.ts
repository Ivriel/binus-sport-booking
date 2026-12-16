/**
 * Skema Zod untuk seluruh input dari klien (divalidasi ulang di server).
 * Tahap 1: UC-01 Authenticate User. Skema booking/admin ditambahkan di Tahap 2–3.
 */
import { z } from "zod";

export const BINUS_EMAIL_DOMAIN = "@binus.ac.id";

/**
 * Format resmi BINUS ID: 11 karakter = `BN` + 9 digit angka (mis. `BN001234567`).
 * Dinormalisasi ke huruf besar sebelum dicek. Akun JIT memakai prefiks `BN00` + 7 digit.
 */
export const BINUS_ID_RE = /^BN\d{9}$/i;
export const BINUS_ID_EXAMPLE = "BN001234567";

export function isBinusId(value: string): boolean {
  return BINUS_ID_RE.test(value);
}

/**
 * Akun Akses Cepat Demo (PRD bagian 3) — hanya 3 akun ini yang boleh lewat jalur cepat.
 * Nama & BINUS ID fiktif (privasi demo); harus sama dengan DEMO_USERS di db/seed.ts.
 */
export const QUICK_DEMO_ACCOUNTS = [
  { userId: "USR-001", role: "Student", name: "Raka Pratama", binusId: "BN001234567" },
  { userId: "USR-ADM01", role: "Admin", name: "Sports Facility Admin", binusId: "BN009001001" },
  { userId: "USR-FM01", role: "Facility Manager", name: "BINUS Facility Manager", binusId: "BN009002001" },
] as const;

type QuickDemoUserId = (typeof QUICK_DEMO_ACCOUNTS)[number]["userId"];
const QUICK_DEMO_USER_IDS = QUICK_DEMO_ACCOUNTS.map((a) => a.userId) as [
  QuickDemoUserId,
  ...QuickDemoUserId[],
];

const EMAIL_RE = /^[a-z0-9._%+-]+@binus\.ac\.id$/;

export function isBinusEmail(value: string): boolean {
  return EMAIL_RE.test(value);
}

/** BINUS ID 11 karakter (`BN` + 9 digit, mis. `BN001234567`) atau email `@binus.ac.id`. */
export const identifierSchema = z
  .string({ error: "BINUS ID atau email wajib diisi." })
  .trim()
  .min(1, "BINUS ID atau email wajib diisi.")
  .max(160, "Input terlalu panjang.")
  .transform((value) => (value.includes("@") ? value.toLowerCase() : value.toUpperCase()))
  .refine((value) => !value.includes("@") || EMAIL_RE.test(value), {
    error: `Gunakan email Microsoft kampus berakhiran ${BINUS_EMAIL_DOMAIN}.`,
  })
  .refine((value) => value.includes("@") || BINUS_ID_RE.test(value), {
    error: `Format BINUS ID tidak valid. Gunakan 11 karakter: BN + 9 digit angka (contoh: ${BINUS_ID_EXAMPLE}), atau email ${BINUS_EMAIL_DOMAIN}.`,
  });

export const startSsoSchema = z.object({
  identifier: identifierSchema,
  captchaAnswer: z
    .string({ error: "Jawaban CAPTCHA wajib diisi." })
    .trim()
    .regex(/^-?\d{1,3}$/, "Jawaban CAPTCHA harus berupa angka."),
  captchaToken: z.string({ error: "CAPTCHA tidak valid. Muat ulang CAPTCHA." }).min(10, "CAPTCHA tidak valid. Muat ulang CAPTCHA."),
});

export const secondFactorSchema = z.discriminatedUnion("method", [
  z.object({
    method: z.literal("otp"),
    code: z
      .string({ error: "Kode verifikasi wajib diisi." })
      .trim()
      .regex(/^\d{6}$/, "Kode verifikasi harus 6 digit angka."),
  }),
  z.object({ method: z.literal("passkey") }),
]);

export const quickDemoSchema = z.object({
  userId: z.enum(QUICK_DEMO_USER_IDS, { error: "Akun demo tidak dikenal." }),
});

export type StartSsoInput = z.infer<typeof startSsoSchema>;
export type SecondFactorInput = z.infer<typeof secondFactorSchema>;

// ---------------------------------------------------------------------------
// Tahap 2 — Portal Pengguna (UC-02 s.d. UC-07)
// ---------------------------------------------------------------------------
/** Batas pilih tanggal ke depan pada /book (mencegah generate slot tanpa batas). */
export const BOOKING_WINDOW_DAYS = 30;

const SCHEDULE_ID_RE = /^SCH-[A-Z0-9]{1,8}-\d{8}-\d{2}$/;
const BOOKING_ID_RE = /^BK-\d{8}-\d{3,}$/;

/** UC-03: permintaan booking 1 slot (userId diambil dari sesi, bukan dari klien). */
export const bookingRequestSchema = z.object({
  scheduleId: z
    .string({ error: "Slot tidak valid." })
    .trim()
    .regex(SCHEDULE_ID_RE, "Slot tidak valid. Muat ulang halaman lalu pilih slot kembali."),
});

/** UC-06: pembatalan mandiri oleh pemilik booking. */
export const cancelBookingSchema = z.object({
  bookingId: z
    .string({ error: "Kode booking tidak valid." })
    .trim()
    .regex(BOOKING_ID_RE, "Kode booking tidak valid."),
});

export type BookingRequestInput = z.infer<typeof bookingRequestSchema>;
export type CancelBookingInput = z.infer<typeof cancelBookingSchema>;

// ---------------------------------------------------------------------------
// Tahap 3 — Portal Admin & Facility Manager (UC-08 s.d. UC-11)
// ---------------------------------------------------------------------------
/** Batas jam operasional Sports and Multipurpose Hall (06:00–19:00 WIB); jam bulat agar slot tepat 1 jam. */
export const OPERATING_HOUR_OPTIONS = Array.from(
  { length: 14 },
  (_, index) => `${String(6 + index).padStart(2, "0")}:00`,
) as [string, ...string[]];

const FACILITY_ID_RE = /^FAC-\d{2,}$/;
const REASON_REQUIRED = "Reason is required — alasan wajib diisi (FR-10).";

const operatingHourSchema = z.enum(OPERATING_HOUR_OPTIONS, {
  error: "Pilih jam bulat antara 06:00 dan 19:00.",
});

/** UC-08 addFacility / updateFacility + setOperatingSchedule. */
export const facilityFormSchema = z
  .object({
    facilityName: z
      .string({ error: "Nama fasilitas wajib diisi." })
      .trim()
      .min(3, "Nama fasilitas minimal 3 karakter.")
      .max(100, "Nama fasilitas maksimal 100 karakter."),
    operatingStartTime: operatingHourSchema,
    operatingEndTime: operatingHourSchema,
  })
  .refine((value) => value.operatingStartTime < value.operatingEndTime, {
    error: "Jam tutup harus setelah jam buka (minimal 1 slot 1 jam).",
    path: ["operatingEndTime"],
  });

export const facilityIdSchema = z
  .string({ error: "Fasilitas tidak valid." })
  .trim()
  .regex(FACILITY_ID_RE, "Fasilitas tidak valid.");

/** UC-08 setStatus (State Machine 9.3b). */
export const facilityStatusSchema = z.object({
  facilityId: facilityIdSchema,
  status: z.enum(["Active", "Maintenance", "Cleaning", "Inactive"], { error: "Status fasilitas tidak dikenal." }),
});

/** FR-10: actionReason wajib, tidak boleh kosong setelah trim. */
export const actionReasonSchema = z
  .string({ error: REASON_REQUIRED })
  .trim()
  .min(1, REASON_REQUIRED)
  .max(500, "Alasan maksimal 500 karakter.");

/** UC-09 modifyByAdmin. */
export const adminModifyBookingSchema = z.object({
  bookingId: cancelBookingSchema.shape.bookingId,
  newScheduleId: bookingRequestSchema.shape.scheduleId,
  actionReason: actionReasonSchema,
});

/** UC-10 cancelByAdmin. */
export const adminCancelBookingSchema = z.object({
  bookingId: cancelBookingSchema.shape.bookingId,
  actionReason: actionReasonSchema,
});

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

/** UC-11 permintaan laporan (generate / simpan / export). */
export const reportRequestSchema = z.discriminatedUnion("reportType", [
  z.object({
    reportType: z.literal("DailyReservation"),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal laporan tidak valid."),
  }),
  z.object({
    reportType: z.literal("MonthlyUtilization"),
    month: z.string().regex(MONTH_RE, "Bulan laporan tidak valid."),
  }),
]);

export type FacilityFormInput = z.infer<typeof facilityFormSchema>;
export type FacilityStatusInput = z.infer<typeof facilityStatusSchema>;
export type AdminModifyBookingInput = z.infer<typeof adminModifyBookingSchema>;
export type AdminCancelBookingInput = z.infer<typeof adminCancelBookingSchema>;
export type ReportRequestInput = z.infer<typeof reportRequestSchema>;
