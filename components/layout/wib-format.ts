/** Format tanggal/jam WIB (Asia/Jakarta) untuk komponen klien: jam live & timestamp cetak. */

const DATE_FMT = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const DATE_SHORT_FMT = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "numeric",
  month: "short",
});

const TIME_FMT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Jakarta",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

/** "Rabu, 16 Desember 2026" */
export function formatWibDate(ms: number): string {
  return DATE_FMT.format(ms);
}

/** "16 Des" */
export function formatWibDateShort(ms: number): string {
  return DATE_SHORT_FMT.format(ms);
}

/** "15:30:45" (24 jam, pemisah titik dua). */
export function formatWibTime(ms: number): string {
  return TIME_FMT.format(ms);
}
