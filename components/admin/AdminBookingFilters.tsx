"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

type Props = {
  statuses: { value: string; label: string; count: number }[];
  facilities: { facilityId: string; facilityName: string }[];
  current: { status: string; facility: string; q: string };
};

/** Jeda ketik sebelum pencarian dikirim ke URL/server. */
const SEARCH_DEBOUNCE_MS = 350;

function filterHref(pathname: string, filters: Props["current"]): string {
  const params = new URLSearchParams();
  if (filters.status && filters.status !== "All") params.set("status", filters.status);
  if (filters.facility && filters.facility !== "all") params.set("facility", filters.facility);
  if (filters.q.trim()) params.set("q", filters.q.trim());
  const search = params.toString();
  return search ? `${pathname}?${search}` : pathname;
}

/**
 * Filter status / lapangan / pencarian — disimpan di URL agar bertahan saat hard refresh.
 * Pencarian di-debounce 350 ms; tombol X mengosongkan dan me-reset URL seketika.
 */
export function AdminBookingFilters({ statuses, facilities, current }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(current.q);
  // q terakhir yang dikirim komponen ini ke URL (membedakan "gema" navigasi sendiri dari perubahan URL luar).
  const [lastSent, setLastSent] = useState(current.q);
  const [syncedQ, setSyncedQ] = useState(current.q);
  const [pending, startTransition] = useTransition();

  // URL berubah dari luar (Back/Forward, tautan) → samakan isi input tanpa menimpa ketikan yang sedang berjalan.
  if (current.q !== syncedQ) {
    setSyncedQ(current.q);
    if (current.q !== lastSent) {
      setQuery(current.q);
      setLastSent(current.q);
    }
  }

  function navigate(next: Partial<Props["current"]>) {
    const merged = { ...current, q: query, ...next };
    setLastSent(merged.q.trim());
    startTransition(() => router.push(filterHref(pathname, merged)));
  }

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed === current.q || trimmed === lastSent) return;
    const timer = window.setTimeout(() => {
      setLastSent(trimmed);
      startTransition(() => router.push(filterHref(pathname, { ...current, q: trimmed })));
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [query, lastSent, current, pathname, router]);

  function clearSearch() {
    setQuery("");
    navigate({ q: "" });
    inputRef.current?.focus();
  }

  return (
    <div className="space-y-3">
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Filter status booking">
        {statuses.map((status) => {
          const active = current.status === status.value;
          return (
            <button
              key={status.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => navigate({ status: status.value })}
              className={cn(
                "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-3 text-sm transition-colors duration-150",
                active ? "border-brand bg-brand text-white" : "border-line bg-white text-ink hover:bg-slate-50",
              )}
            >
              {status.label}
              <span className={cn("tabular-nums text-xs", active ? "text-white/80" : "text-ink-muted")}>{status.count}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Select value={current.facility} onValueChange={(value) => navigate({ facility: value })}>
          <SelectTrigger className="w-full sm:w-56" aria-label="Filter lapangan">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua lapangan</SelectItem>
            {facilities.map((f) => (
              <SelectItem key={f.facilityId} value={f.facilityId}>
                {f.facilityName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <form
          role="search"
          className="relative flex-1"
          onSubmit={(event) => {
            event.preventDefault();
            if (query.trim() !== current.q) navigate({});
          }}
        >
          {pending ? (
            <Loader2
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 animate-spin text-ink-muted"
              strokeWidth={1.75}
              aria-label="Memuat hasil"
            />
          ) : (
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
              strokeWidth={1.75}
              aria-hidden
            />
          )}
          <Input
            ref={inputRef}
            type="text"
            inputMode="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && query) {
                e.preventDefault();
                clearSearch();
              }
            }}
            placeholder="Cari nama pemesan, BINUS ID, atau kode booking"
            aria-label="Cari booking"
            maxLength={80}
            className={cn("pl-9", query && "pr-9")}
          />
          {query ? (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="Hapus pencarian"
              className="absolute top-1/2 right-1.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-ink-muted transition-colors duration-150 hover:bg-slate-100 hover:text-ink focus-visible:ring-2 focus-visible:ring-brand/30 focus-visible:outline-none"
            >
              <X className="size-4" strokeWidth={1.75} aria-hidden />
            </button>
          ) : null}
        </form>
      </div>
    </div>
  );
}
