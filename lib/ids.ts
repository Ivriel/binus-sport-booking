/**
 * Format ID konsisten dengan Object Diagram 8.3a/8.3b & DATABASE_SETUP.md.
 */
import { compactDate } from "./time";

/** `FAC-04` -> `04` (dipakai di scheduleId). */
export function facilityNumber(facilityId: string): string {
  return facilityId.replace(/^FAC-/, "");
}

/** `SCH-<FACNUM>-YYYYMMDD-HH`, mis. `SCH-04-20261216-16`. */
export function buildScheduleId(facilityId: string, date: string, startTime: string): string {
  return `SCH-${facilityNumber(facilityId)}-${compactDate(date)}-${startTime.slice(0, 2)}`;
}

/** `BK-YYYYMMDD-XXX` berdasarkan tanggal slot yang dipesan. */
export function buildBookingId(slotDate: string, sequence: number): string {
  return `BK-${compactDate(slotDate)}-${String(sequence).padStart(3, "0")}`;
}

/** `REP-YYYYMMDD-XXX` (harian) atau `REP-YYYYMM-XXX` (bulanan). */
export function buildReportId(periodKey: string, sequence: number): string {
  return `REP-${periodKey.replaceAll("-", "")}-${String(sequence).padStart(3, "0")}`;
}
