import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = ["Pilih Lapangan & Tanggal", "Pilih Slot 1 Jam", "Konfirmasi"] as const;

/** Step bar ringkas 3 fase (STYLE.md 5.3). `current` = nomor fase aktif (1–3). */
export function BookingStepBar({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol className="flex items-center gap-2 text-xs sm:gap-3 sm:text-sm" aria-label="Tahapan pemesanan">
      {STEPS.map((label, index) => {
        const number = index + 1;
        const done = number < current;
        const active = number === current;
        return (
          <li key={label} className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3" aria-current={active ? "step" : undefined}>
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
            <span
              className={cn(
                "truncate",
                active ? "font-medium text-ink" : "text-ink-muted",
                !active && "hidden sm:inline",
              )}
            >
              {label}
            </span>
            {number < STEPS.length ? <span className="h-px min-w-3 flex-1 bg-line" aria-hidden /> : null}
          </li>
        );
      })}
    </ol>
  );
}
