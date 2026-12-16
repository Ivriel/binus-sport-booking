import { cn } from "@/lib/utils";

export type KpiItem = { label: string; value: string | number; hint?: string };

/** KPI strip datar (STYLE.md 5.4): angka besar tabular, label muted, tanpa ikon/aksen warna. */
export function KpiStrip({ items, className }: { items: KpiItem[]; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-2 gap-3 lg:grid-cols-4", className)}>
      {items.map((item) => (
        <div key={item.label} className="rounded-lg border border-line bg-white p-4">
          <dt className="text-xs font-medium text-ink-muted">{item.label}</dt>
          <dd className="mt-1 text-2xl font-semibold tracking-tight text-ink tabular-nums">{item.value}</dd>
          {item.hint ? <p className="mt-0.5 text-xs text-ink-muted">{item.hint}</p> : null}
        </div>
      ))}
    </dl>
  );
}
