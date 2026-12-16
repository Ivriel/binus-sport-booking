"use server";

/** Server Action UC-11 "Generate & Simpan Laporan" — mutasi laporan khusus Admin (Facility Manager read-only). */
import { refresh } from "next/cache";
import { ROUTE_ACCESS, requireSession } from "@/lib/auth";
import { syncCompletedBookings } from "@/lib/services/booking.service";
import { saveReportSnapshot } from "@/lib/services/report.service";
import { isValidDateString } from "@/lib/time";
import { reportRequestSchema } from "@/lib/validators";

export type SaveReportResult =
  | { ok: true; reportId: string; totalBookings: number; utilizationRate: number }
  | { ok: false; message: string };

export async function saveReportAction(input: unknown): Promise<SaveReportResult> {
  const session = await requireSession(ROUTE_ACCESS.admin);
  const parsed = reportRequestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Periode laporan tidak valid." };
  if (parsed.data.reportType === "DailyReservation" && !isValidDateString(parsed.data.date)) {
    return { ok: false, message: "Tanggal laporan tidak valid." };
  }
  try {
    await syncCompletedBookings();
    const saved = await saveReportSnapshot(session.user, parsed.data);
    refresh();
    return { ok: true, reportId: saved.reportId, totalBookings: saved.totalBookings, utilizationRate: saved.utilizationRate };
  } catch (error) {
    console.error("[report:save]", error);
    return { ok: false, message: "Terjadi gangguan saat menyimpan laporan. Silakan coba lagi." };
  }
}
