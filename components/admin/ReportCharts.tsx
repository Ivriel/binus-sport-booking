import type { FacilityUtilization } from "@/lib/services/report.service";
import { BookingStatusBadge } from "@/components/booking/BookingStatusBadge";

/**
 * Visualisasi utilisasi per lapangan — bar horizontal CSS murni (tanpa library chart berat).
 * Satu warna (Medium Blue #1F6FB2, STYLE.md), nilai tertulis langsung di setiap baris.
 */
export function UtilizationBars({ facilities }: { facilities: FacilityUtilization[] }) {
  if (facilities.length === 0) {
    return <p className="text-sm text-ink-muted">Belum ada fasilitas.</p>;
  }
  return (
    <ul className="space-y-4">
      {facilities.map((f) => {
        const width = Math.min(100, Math.max(0, f.utilizationRate));
        return (
          <li key={f.facilityId} className="space-y-1.5 break-inside-avoid">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                <span className="truncate font-medium text-ink">{f.facilityName}</span>
                {f.facilityStatus !== "Active" ? <BookingStatusBadge status={f.facilityStatus} /> : null}
              </span>
              <span className="text-ink-muted tabular-nums">
                <span className="font-semibold text-ink">{f.utilizationRate.toFixed(1)}%</span> · {f.usedBookings}/
                {f.capacity} slot
              </span>
            </div>
            <div
              className="h-2.5 overflow-hidden rounded-full bg-slate-100 print:border print:border-slate-300"
              role="meter"
              aria-label={`Utilisasi ${f.facilityName}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={f.utilizationRate}
            >
              <div
                className="h-full rounded-full bg-brand-secondary print:[print-color-adjust:exact]"
                style={{ width: `${width}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
