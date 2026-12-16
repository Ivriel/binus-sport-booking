"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

type Props = {
  statuses: { value: string; label: string; count: number }[];
  facilities: { facilityId: string; facilityName: string }[];
  current: { status: string; facility: string; q: string };
};

/** Filter status / lapangan / pencarian — disimpan di URL agar bertahan saat hard refresh. */
export function AdminBookingFilters({ statuses, facilities, current }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState(current.q);
  const [pending, startTransition] = useTransition();

  function navigate(next: Partial<Props["current"]>) {
    const merged = { ...current, q: query, ...next };
    const params = new URLSearchParams();
    if (merged.status && merged.status !== "All") params.set("status", merged.status);
    if (merged.facility && merged.facility !== "all") params.set("facility", merged.facility);
    if (merged.q.trim()) params.set("q", merged.q.trim());
    const search = params.toString();
    startTransition(() => router.push(search ? `${pathname}?${search}` : pathname));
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
          className="flex flex-1 gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            navigate({});
          }}
        >
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama pemesan, BINUS ID, atau kode booking"
            aria-label="Cari booking"
            maxLength={80}
          />
          <Button type="submit" variant="outline" disabled={pending} aria-label="Cari">
            {pending ? <Loader2 className="animate-spin" strokeWidth={1.75} aria-hidden /> : <Search strokeWidth={1.75} aria-hidden />}
            <span className="hidden sm:inline">Cari</span>
          </Button>
        </form>
      </div>
    </div>
  );
}
