"use client";

import { useSyncExternalStore } from "react";
import { CalendarDays } from "lucide-react";
import { formatWibDate, formatWibDateShort, formatWibTime } from "./wib-format";

/** Detik saat ini (epoch, dibulatkan) — stabil dalam 1 detik agar snapshot tidak memicu render berulang. */
function getSecond(): number {
  return Math.floor(Date.now() / 1000) * 1000;
}

function subscribe(onTick: () => void): () => void {
  const id = window.setInterval(onTick, 1000);
  return () => window.clearInterval(id);
}

/** Snapshot server/hidrasi: null → render tanggal dari server dulu, jam baru muncul setelah hidrasi (tanpa mismatch). */
function getServerSecond(): number | null {
  return null;
}

type Props = { todayLabel: string; todayShort: string };

/** Jam live WIB di top bar: "Rabu, 16 Desember 2026 · 15:30:45 WIB", diperbarui tiap detik. */
export function LiveClock({ todayLabel, todayShort }: Props) {
  const now = useSyncExternalStore<number | null>(subscribe, getSecond, getServerSecond);

  const dateLabel = now === null ? todayLabel : formatWibDate(now);
  const dateShort = now === null ? todayShort : formatWibDateShort(now);
  const time = now === null ? "--:--:--" : formatWibTime(now);

  return (
    <p className="flex shrink-0 items-center gap-1.5 text-xs text-ink-muted sm:text-sm">
      <CalendarDays className="hidden size-4 sm:block" strokeWidth={1.75} aria-hidden />
      <span className="hidden sm:inline">{dateLabel}</span>
      <span className="sm:hidden">{dateShort}</span>
      <span className="text-slate-300" aria-hidden>
        ·
      </span>
      <time className="font-medium text-ink tabular-nums">{time}</time>
      <span className="text-slate-400">WIB</span>
    </p>
  );
}
