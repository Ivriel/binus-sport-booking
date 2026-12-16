import { connection, type NextRequest } from "next/server";
import { getSession, ROUTE_ACCESS } from "@/lib/auth";
import { syncCompletedBookings } from "@/lib/services/booking.service";
import { exportSummary, generateReport } from "@/lib/services/report.service";
import { isValidDateString } from "@/lib/time";
import { reportRequestSchema } from "@/lib/validators";

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * GET /api/reports/export?reportType=DailyReservation&date=YYYY-MM-DD
 * GET /api/reports/export?reportType=MonthlyUtilization&month=YYYY-MM
 * exportSummary() (Sequence 9.1c 2.8) — CSV untuk Admin & Facility Manager (UC-11, read-only).
 */
export async function GET(request: NextRequest) {
  await connection();
  const session = await getSession();
  if (!session) {
    return Response.json({ error: "Sesi tidak valid. Silakan masuk kembali." }, { status: 401, headers: NO_STORE });
  }
  if (!(ROUTE_ACCESS.reports as readonly string[]).includes(session.user.role)) {
    return Response.json({ error: "Peran Anda tidak memiliki akses ke laporan." }, { status: 403, headers: NO_STORE });
  }

  const params = request.nextUrl.searchParams;
  const parsed = reportRequestSchema.safeParse({
    reportType: params.get("reportType"),
    date: params.get("date") ?? undefined,
    month: params.get("month") ?? undefined,
  });
  if (!parsed.success || (parsed.data.reportType === "DailyReservation" && !isValidDateString(parsed.data.date))) {
    return Response.json({ error: "Parameter laporan tidak valid." }, { status: 400, headers: NO_STORE });
  }

  try {
    // State Machine 9.3a: Confirmed/Modified → Completed sebelum laporan dihitung.
    await syncCompletedBookings();
    const report = await generateReport(parsed.data);
    const csv = exportSummary(report);
    const periodKey = parsed.data.reportType === "DailyReservation" ? parsed.data.date : parsed.data.month;
    const filename = `${parsed.data.reportType}-${periodKey}.csv`;
    return new Response(csv, {
      headers: {
        ...NO_STORE,
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("[report:export]", error);
    return Response.json({ error: "Gagal membuat file laporan." }, { status: 500, headers: NO_STORE });
  }
}
