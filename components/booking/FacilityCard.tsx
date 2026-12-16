import Link from "next/link";
import { Clock, Loader2 } from "lucide-react";
import type { FacilityStatus } from "@/db/schema";
import { cn } from "@/lib/utils";
import { BookingStatusBadge } from "./BookingStatusBadge";

export type FacilityOption = {
  facilityId: string;
  facilityName: string;
  operatingStartTime: string;
  operatingEndTime: string;
  status: FacilityStatus;
  availableCount: number;
};

type Props = {
  facility: FacilityOption;
  href: string;
  selected: boolean;
  /** Kartu ini sedang dimuat (navigasi ke lapangan ini berjalan). */
  pending?: boolean;
  /** Navigasi SPA (Link onNavigate) — dipakai BookingWorkspace untuk useTransition. */
  onNavigate?: (event: { preventDefault: () => void }) => void;
};

/** Kartu pilihan lapangan (Langkah 1). Pilihan disimpan di URL agar bertahan saat refresh. */
export function FacilityCard({ facility, href, selected, pending = false, onNavigate }: Props) {
  const active = facility.status === "Active";
  return (
    <Link
      href={href}
      scroll={false}
      onNavigate={onNavigate}
      aria-current={selected ? "true" : undefined}
      aria-busy={pending || undefined}
      className={cn(
        "flex min-w-0 flex-col gap-2 rounded-lg border bg-white p-3 text-left transition-colors duration-150 sm:p-4",
        selected || pending
          ? "border-brand ring-1 ring-brand"
          : "border-line hover:border-slate-300 hover:bg-slate-50",
      )}
    >
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-1.5">
        <span className={cn("min-w-0 text-sm leading-snug font-semibold [overflow-wrap:anywhere]", selected || pending ? "text-brand" : "text-ink")}>
          {facility.facilityName}
        </span>
        {pending ? (
          <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin text-brand" strokeWidth={1.75} aria-label="Memuat" />
        ) : (
          <BookingStatusBadge status={facility.status} className="shrink-0" />
        )}
      </div>
      <span className="flex items-center gap-1.5 text-xs text-ink-muted tabular-nums">
        <Clock className="size-3.5" strokeWidth={1.75} aria-hidden />
        {facility.operatingStartTime}–{facility.operatingEndTime}
      </span>
      <span className="text-xs text-ink-muted">
        {active ? (
          <>
            <span className="font-semibold text-ink tabular-nums">{facility.availableCount}</span> slot kosong
          </>
        ) : (
          "Tidak dapat dipesan"
        )}
      </span>
    </Link>
  );
}
