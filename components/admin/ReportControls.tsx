"use client";

import { useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Download, Loader2, Printer, Save } from "lucide-react";
import { toast } from "sonner";
import { saveReportAction } from "@/app/(portal)/reports/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type Props = {
  mode: "daily" | "monthly";
  date: string;
  month: string;
  maxDate: string;
  maxMonth: string;
  canSave: boolean;
  exportHref: string;
};

/** Kontrol UC-11: mode laporan, periode, Generate & Simpan (Admin), Unduh CSV, Cetak. Disembunyikan saat print. */
export function ReportControls({ mode, date, month, maxDate, maxMonth, canSave, exportHref }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [navigating, startNavigation] = useTransition();
  const [saving, startSaving] = useTransition();

  function go(next: { mode?: Props["mode"]; date?: string; month?: string }) {
    const m = next.mode ?? mode;
    const params = new URLSearchParams({ mode: m });
    if (m === "daily") params.set("date", next.date ?? date);
    else params.set("month", next.month ?? month);
    startNavigation(() => router.push(`${pathname}?${params.toString()}`));
  }

  function save() {
    startSaving(async () => {
      try {
        const result = await saveReportAction(
          mode === "daily" ? { reportType: "DailyReservation", date } : { reportType: "MonthlyUtilization", month },
        );
        if (result.ok) {
          toast.success(`Laporan ${result.reportId} tersimpan`, {
            description: `${result.totalBookings} pemesanan · utilisasi ${result.utilizationRate.toFixed(1)}%`,
          });
        } else {
          toast.error(result.message);
        }
      } catch {
        toast.error("Koneksi terputus. Periksa jaringan lalu coba lagi.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-line bg-white p-4 print:hidden lg:flex-row lg:items-end lg:justify-between">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="grid gap-1.5">
          <span className="text-sm font-medium text-ink">Jenis laporan</span>
          <div className="inline-flex rounded-md border border-line p-0.5" role="tablist" aria-label="Jenis laporan">
            {(
              [
                ["daily", "Harian"],
                ["monthly", "Utilisasi Bulanan"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={mode === value}
                onClick={() => mode !== value && go({ mode: value })}
                className={cn(
                  "h-8 flex-1 rounded px-3 text-sm whitespace-nowrap transition-colors duration-150",
                  mode === value ? "bg-brand text-white" : "text-ink hover:bg-slate-50",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="report-period">{mode === "daily" ? "Tanggal" : "Bulan"}</Label>
          <div className="flex items-center gap-2">
            {mode === "daily" ? (
              <Input
                id="report-period"
                type="date"
                value={date}
                max={maxDate}
                onChange={(e) => e.target.value && go({ date: e.target.value })}
                className="w-full sm:w-44"
              />
            ) : (
              <Input
                id="report-period"
                type="month"
                value={month}
                max={maxMonth}
                onChange={(e) => e.target.value && go({ month: e.target.value })}
                className="w-full sm:w-44"
              />
            )}
            {navigating ? <Loader2 className="size-4 animate-spin text-ink-muted" strokeWidth={1.75} aria-label="Memuat" /> : null}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {canSave ? (
          <Button className="col-span-2 bg-brand text-white hover:bg-brand-hover sm:col-span-1" onClick={save} disabled={saving}>
            {saving ? <Loader2 className="animate-spin" strokeWidth={1.75} aria-hidden /> : <Save strokeWidth={1.75} aria-hidden />}
            Generate &amp; Simpan Laporan
          </Button>
        ) : null}
        <Button variant="outline" asChild>
          <a href={exportHref} download>
            <Download strokeWidth={1.75} aria-hidden />
            Unduh CSV
          </a>
        </Button>
        <Button variant="outline" onClick={() => window.print()}>
          <Printer strokeWidth={1.75} aria-hidden />
          Cetak / PDF
        </Button>
      </div>
    </div>
  );
}
