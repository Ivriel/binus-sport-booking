/**
 * Helper tanggal & jam WIB (Asia/Jakarta, UTC+07:00, tanpa DST).
 * Tanggal disimpan sebagai string `YYYY-MM-DD` dan jam sebagai `HH:MM`
 * agar bebas bug pergeseran timezone antara server (UTC di Vercel) dan klien.
 */

export const APP_TIME_ZONE = "Asia/Jakarta";
const WIB_OFFSET = "+07:00";
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

const partsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Tanggal (`YYYY-MM-DD`) dan jam (`HH:MM`) saat ini dalam WIB. */
export function nowInJakarta(now: Date = new Date()): { date: string; time: string } {
  const parts = Object.fromEntries(
    partsFormatter.formatToParts(now).map((p) => [p.type, p.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}`,
  };
}

export function todayInJakarta(now: Date = new Date()): string {
  return nowInJakarta(now).date;
}

export function isValidDateString(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function isValidTimeString(value: string): boolean {
  return TIME_RE.test(value);
}

/** Tambah/kurangi hari pada tanggal kalender `YYYY-MM-DD`. */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** `2026-12-16` -> `20261216` (dipakai pada format ID). */
export function compactDate(date: string): string {
  return date.replaceAll("-", "");
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export type HourlySlot = { startTime: string; endTime: string };

/**
 * Generate slot tepat 1 jam di dalam jam operasional.
 * `06:00`–`19:00` -> 13 slot (`06:00–07:00` ... `18:00–19:00`).
 */
export function generateHourlySlots(operatingStart: string, operatingEnd: string): HourlySlot[] {
  const slots: HourlySlot[] = [];
  const end = timeToMinutes(operatingEnd);
  for (let start = timeToMinutes(operatingStart); start + 60 <= end; start += 60) {
    slots.push({ startTime: minutesToTime(start), endTime: minutesToTime(start + 60) });
  }
  return slots;
}

/** Instant absolut (Date) untuk tanggal + jam WIB. */
export function jakartaDateTime(date: string, time: string): Date {
  return new Date(`${date}T${time}:00${WIB_OFFSET}`);
}

/** Tanggal panjang Bahasa Indonesia, mis. `Rabu, 16 Desember 2026`. */
export function formatDateId(date: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: APP_TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(jakartaDateTime(date, "12:00"));
}

/** Tanggal ringkas Bahasa Indonesia, mis. `16 Des`. */
export function formatDateShortId(date: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: APP_TIME_ZONE,
    day: "numeric",
    month: "short",
  }).format(jakartaDateTime(date, "12:00"));
}

/** Tanggal + jam WIB dari Date, mis. `16 Des 2026 15.30 WIB`. */
export function formatDateTimeId(value: Date): string {
  const text = new Intl.DateTimeFormat("id-ID", {
    timeZone: APP_TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(value);
  return `${text} WIB`;
}

/**
 * Bandingkan instant (tanggal + jam WIB) dengan waktu sekarang di WIB.
 * Format `YYYY-MM-DD` dan `HH:MM` aman dibandingkan secara leksikografis.
 * Dipakai untuk FR-06 (`currentTime < startTime`), slot "Waktu lewat",
 * dan sinkronisasi `Completed` (`currentTime >= endTime`).
 */
export function hasReachedJakarta(date: string, time: string, now: Date = new Date()): boolean {
  const current = nowInJakarta(now);
  return current.date > date || (current.date === date && current.time >= time);
}
