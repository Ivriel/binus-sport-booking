import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/** `short` dipakai di mobile (< sm) agar label tetap utuh tanpa terpotong. */
const STEPS = [
  { label: "Pilih Lapangan & Tanggal", short: "Lapangan" },
  { label: "Pilih Slot 1 Jam", short: "Slot 1 Jam" },
  { label: "Konfirmasi", short: "Konfirmasi" },
] as const;

/**
 * Step bar ringkas 3 fase (STYLE.md 5.3). `current` = nomor fase aktif (1–3).
 * Mobile: grid 3 kolom, nomor di atas + label ringkas di bawah. Desktop (sm:): horizontal lengkap.
 */
export function BookingStepBar({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol className="grid grid-cols-3 gap-2 text-xs sm:flex sm:items-center sm:gap-3 sm:text-sm" aria-label="Tahapan pemesanan">
      {STEPS.map(({ label, short }, index) => {
        const number = index + 1;
        const done = number < current;
        const active = number === current;
        return (
          <li
            key={label}
            className="flex min-w-0 flex-col items-center gap-1 text-center sm:flex-1 sm:flex-row sm:gap-3 sm:text-left"
            aria-current={active ? "step" : undefined}
          >
            <span
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold tabular-nums",
                done && "border-brand bg-brand text-white",
                active && "border-brand-secondary bg-white text-brand-secondary",
                !done && !active && "border-line bg-white text-ink-muted",
              )}
            >
              {done ? <Check className="size-3.5" strokeWidth={2} aria-hidden /> : number}
            </span>
            <span className={cn("min-w-0 leading-tight", active ? "font-medium text-ink" : "text-ink-muted")}>
              <span className="sm:hidden">{short}</span>
              <span className="hidden truncate sm:block" title={label}>
                {label}
              </span>
            </span>
            {number < STEPS.length ? <span className="hidden h-px min-w-3 flex-1 bg-line sm:block" aria-hidden /> : null}
          </li>
        );
      })}
    </ol>
  );
}
