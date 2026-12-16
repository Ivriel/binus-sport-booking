"use client";

import { Loader2 } from "lucide-react";
import type { SlotView } from "@/lib/services/facility.service";
import { cn } from "@/lib/utils";
import { BookingStatusBadge } from "./BookingStatusBadge";

type Props = {
  slots: SlotView[];
  interactive: boolean;
  loadingScheduleId: string | null;
  onSelect: (slot: SlotView) => void;
};

/** Label visual per status slot (PRD 4.2). */
function slotBadge(slot: SlotView) {
  switch (slot.display) {
    case "Available":
      return <BookingStatusBadge status="Available" />;
    case "Booked":
      return <BookingStatusBadge status="Booked" />;
    case "Blocked":
      return <BookingStatusBadge status="Blocked" />;
    case "Past":
      return <span className="text-xs font-medium text-ink-muted">Waktu lewat</span>;
  }
}

function slotHint(slot: SlotView): string | null {
  if (slot.display === "Blocked") return "Maintenance/Cleaning";
  if (slot.display === "Booked") return "Sudah dipesan";
  return null;
}

/** Grid 13 slot 1 jam (06:00–19:00) — Langkah 3: klik 1 slot Available. */
export function SlotGrid({ slots, interactive, loadingScheduleId, onSelect }: Props) {
  if (slots.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-line bg-white px-4 py-8 text-center text-sm text-ink-muted">
        Belum ada slot untuk tanggal ini.
      </p>
    );
  }

  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4" aria-label="Slot waktu 1 jam">
      {slots.map((slot) => {
        const clickable = interactive && slot.bookable && loadingScheduleId === null;
        const loading = loadingScheduleId === slot.scheduleId;
        const hint = slotHint(slot);
        return (
          <li key={slot.scheduleId}>
            <button
              type="button"
              disabled={!clickable}
              onClick={() => onSelect(slot)}
              aria-label={`${slot.startTime}–${slot.endTime} ${slot.display === "Past" ? "Waktu lewat" : slot.display}`}
              className={cn(
                "flex h-full min-h-16 w-full flex-col items-start justify-between gap-1.5 rounded-lg border px-3 py-2.5 text-left transition-colors duration-150",
                slot.bookable
                  ? "border-line bg-white"
                  : "border-line bg-slate-50 text-ink-muted",
                clickable && "cursor-pointer hover:border-brand hover:bg-[#0B3D6B]/[0.04] focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none",
                !clickable && "cursor-not-allowed",
                loading && "border-brand",
              )}
            >
              <span
                className={cn(
                  "flex w-full items-center justify-between gap-2 text-sm font-semibold tabular-nums",
                  slot.bookable ? "text-ink" : "text-ink-muted",
                  slot.display === "Past" && "line-through decoration-slate-300",
                )}
              >
                {slot.startTime}–{slot.endTime}
                {loading ? <Loader2 className="size-4 animate-spin text-brand" strokeWidth={1.75} aria-hidden /> : null}
              </span>
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {slotBadge(slot)}
                {hint ? <span className="text-[11px] text-ink-muted">{hint}</span> : null}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
