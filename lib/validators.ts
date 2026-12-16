/**
 * Skema Zod untuk seluruh input dari klien (divalidasi ulang di server).
 * Tahap 1: UC-01 Authenticate User. Skema booking/admin ditambahkan di Tahap 2–3.
 */
import { z } from "zod";

export const BINUS_EMAIL_DOMAIN = "@binus.ac.id";

/** Akun Akses Cepat Demo (PRD bagian 3) — hanya 3 akun ini yang boleh lewat jalur cepat. */
export const QUICK_DEMO_ACCOUNTS = [
  { userId: "USR-001", role: "Student", name: "Jason Duncan Happy" },
  { userId: "USR-ADM01", role: "Admin", name: "Sports Facility Admin" },
  { userId: "USR-FM01", role: "Facility Manager", name: "BINUS Facility Manager" },
] as const;

type QuickDemoUserId = (typeof QUICK_DEMO_ACCOUNTS)[number]["userId"];
const QUICK_DEMO_USER_IDS = QUICK_DEMO_ACCOUNTS.map((a) => a.userId) as [
  QuickDemoUserId,
  ...QuickDemoUserId[],
];

const BINUS_ID_RE = /^[A-Za-z0-9]{4,20}$/;
const EMAIL_RE = /^[a-z0-9._%+-]+@binus\.ac\.id$/;

/** BINUS ID (NIM / kode staf, mis. `3002783704`, `D1001`) atau email `@binus.ac.id`. */
export const identifierSchema = z
  .string({ error: "BINUS ID atau email wajib diisi." })
  .trim()
  .min(1, "BINUS ID atau email wajib diisi.")
  .max(160, "Input terlalu panjang.")
  .transform((value) => (value.includes("@") ? value.toLowerCase() : value.toUpperCase()))
  .refine((value) => (value.includes("@") ? EMAIL_RE.test(value) : BINUS_ID_RE.test(value)), {
    error: `Gunakan BINUS ID atau email Microsoft kampus berakhiran ${BINUS_EMAIL_DOMAIN}.`,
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
