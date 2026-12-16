"use client";

import { useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Download, Loader2, Printer, Save } from "lucide-react";
import { toast } from "sonner";
import { saveReportAction } from "@/app/(portal)/reports/actions";
import { PendingLabel } from "@/components/layout/PendingLabel";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useGuardedTransition } from "@/lib/use-guarded-transition";

type Props = {
  mode: "daily" | "monthly";
  date: string;
  month: string;
  minDate: string;
  maxDate: string;
  maxMonth: string;
  canSave: boolean;
  exportHref: string;
};

/** Kontrol UC-11: mode laporan, periode, Generate & Simpan (Admin), Unduh CSV, Cetak. Disembunyikan saat print. */
export function ReportControls({ mode, date, month, minDate, maxDate, maxMonth, canSave, exportHref }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [navigating, startNavigation] = useTransition();
  const [saving, runSave] = useGuardedTransition();
  const [downloading, runDownload] = useGuardedTransition();

  function go(next: { mode?: Props["mode"]; date?: string; month?: string }) {
    const m = next.mode ?? mode;
    const params = new URLSearchParams({ mode: m });
    if (m === "daily") params.set("date", next.date ?? date);
    else params.set("month", next.month ?? month);
    startNavigation(() => router.push(`${pathname}?${params.toString()}`));
  }

  function save() {
    runSave(async () => {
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

  /** Unduh CSV via fetch agar tombol bisa menampilkan status proses & pesan error (exportSummary). */
  function downloadCsv() {
    runDownload(async () => {
      try {
        const response = await fetch(exportHref, { cache: "no-store" });
        if (response.status === 401) {
          router.replace("/login?reason=expired");
          return;
        }
        if (!response.ok) {
          const body = (await response.json().catch(() => null)) as { error?: string } | null;
          toast.error(body?.error ?? "Gagal mengunduh CSV. Silakan coba lagi.");
          return;
        }
        const blob = await response.blob();
        const disposition = response.headers.get("Content-Disposition") ?? "";
        const filename = /filename="([^"]+)"/.exec(disposition)?.[1] ?? "laporan.csv";
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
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
          <div className="flex w-full min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
            {mode === "daily" ? (
              <DatePicker
                id="report-period"
                value={date}
                min={minDate}
                max={maxDate}
                captionLayout="dropdown"
                onChange={(next) => next !== date && go({ date: next })}
                className="w-full min-w-0 sm:w-44"
              />
            ) : (
              <Input
                id="report-period"
                type="month"
                value={month}
                max={maxMonth}
                onChange={(e) => e.target.value && go({ month: e.target.value })}
                className="w-full min-w-0 sm:w-44"
              />
            )}
            {navigating ? <Loader2 className="size-4 animate-spin text-ink-muted" strokeWidth={1.75} aria-label="Memuat" /> : null}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {canSave ? (
          <Button className="col-span-2 bg-brand text-white hover:bg-brand-hover sm:col-span-1" onClick={save} disabled={saving || navigating}>
            <PendingLabel
              pending={saving}
              idle="Generate & Simpan Laporan"
              busy="Menyimpan laporan…"
              icon={<Save strokeWidth={1.75} aria-hidden />}
            />
          </Button>
        ) : null}
        <Button variant="outline" onClick={downloadCsv} disabled={downloading || navigating}>
          <PendingLabel
            pending={downloading}
            idle="Unduh CSV"
            busy="Mengunduh…"
            icon={<Download strokeWidth={1.75} aria-hidden />}
          />
        </Button>
        <Button variant="outline" onClick={() => window.print()}>
          <Printer strokeWidth={1.75} aria-hidden />
          Cetak / PDF
        </Button>
      </div>
    </div>
  );
}
