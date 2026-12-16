import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/**
 * Skeleton halaman portal (fallback `loading.tsx` & `<Suspense>`): meniru tata letak asli
 * tiap halaman agar transisi ke konten nyata tidak melompat. Tanpa "use client" sehingga
 * bisa dipakai di Server maupun Client Component.
 */

/** Balok skeleton; di atas kanvas abu-abu pakai `tone="canvas"` agar tetap terlihat. */
function Bone({ className, tone = "card" }: { className?: string; tone?: "card" | "canvas" }) {
  return (
    <Skeleton
      className={cn("motion-reduce:animate-none", tone === "canvas" ? "bg-slate-200/70" : "bg-slate-100", className)}
    />
  );
}

function SkeletonRoot({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-6" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

function PageHeaderSkeleton({ titleWidth = "w-44" }: { titleWidth?: string }) {
  return (
    <div className="space-y-2">
      <Bone tone="canvas" className={cn("h-7 sm:h-8", titleWidth)} />
      <Bone tone="canvas" className="h-4 w-full max-w-md" />
    </div>
  );
}

function KpiStripSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="rounded-lg border border-line bg-white p-4">
          <Bone className="h-3 w-24" />
          <Bone className="mt-2.5 h-7 w-14" />
          <Bone className="mt-2 h-3 w-20" />
        </div>
      ))}
    </div>
  );
}

/** Tabel desktop (md+) + kartu tumpuk mobile, sesuai pola FacilityTable/AdminBookingTable. */
function TableSkeleton({ columns, rows }: { columns: string[]; rows: number }) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-lg border border-line bg-white md:block">
        <div className="grid gap-4 border-b border-line bg-canvas px-4 py-3.5" style={{ gridTemplateColumns: columns.join(" ") }}>
          {columns.map((_, index) => (
            <Bone key={index} tone="canvas" className="h-3 w-16" />
          ))}
        </div>
        <div className="divide-y divide-line">
          {Array.from({ length: rows }, (_, row) => (
            <div key={row} className="grid items-start gap-4 px-4 py-3.5" style={{ gridTemplateColumns: columns.join(" ") }}>
              {columns.map((_, col) => (
                <div key={col} className="space-y-1.5">
                  <Bone className={cn("h-4", col === columns.length - 1 ? "ml-auto w-28" : col % 2 ? "w-20" : "w-28")} />
                  {col < columns.length - 1 && col !== 2 ? <Bone className="h-3 w-16" /> : null}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      <ul className="space-y-3 md:hidden">
        {Array.from({ length: Math.min(rows, 3) }, (_, index) => (
          <li key={index} className="space-y-3 rounded-lg border border-line bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1.5">
                <Bone className="h-4 w-32" />
                <Bone className="h-3 w-16" />
              </div>
              <Bone className="h-5 w-16 rounded-full" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Bone className="h-8" />
              <Bone className="h-8" />
            </div>
            <div className="flex gap-2">
              <Bone className="h-8 flex-1" />
              <Bone className="h-8 flex-1" />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Grid 13 slot 1 jam (06:00–19:00) — dipakai juga saat ganti lapangan/tanggal di /book. */
export function SlotGridSkeleton({ count = 13 }: { count?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4" aria-hidden>
      {Array.from({ length: count }, (_, index) => (
        <li
          key={index}
          className="flex min-h-16 flex-col justify-between gap-1.5 rounded-lg border border-line bg-white px-3 py-2.5"
        >
          <Bone className="h-4 w-24" />
          <Bone className="h-5 w-16 rounded-full" />
        </li>
      ))}
    </ul>
  );
}

/** /book — judul + stepper 3 langkah + 4 kartu lapangan + date strip 7 hari + grid slot. */
export function BookPageSkeleton() {
  return (
    <SkeletonRoot label="Memuat jadwal lapangan…">
      <PageHeaderSkeleton titleWidth="w-48" />

      <div className="flex items-center gap-2 sm:gap-3">
        {[0, 1, 2].map((index) => (
          <div key={index} className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <Bone tone="canvas" className="size-6 shrink-0 rounded-full" />
            <Bone tone="canvas" className={cn("h-3.5 w-28", index > 0 && "hidden sm:block")} />
            {index < 2 ? <span className="h-px min-w-3 flex-1 bg-line" aria-hidden /> : null}
          </div>
        ))}
      </div>

      <section className="space-y-4 rounded-lg border border-line bg-white p-4 sm:p-5">
        <Bone className="h-5 w-44" />
        <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="flex flex-col gap-2 rounded-lg border border-line p-3 sm:p-4">
              <div className="flex items-start justify-between gap-2">
                <Bone className="h-4 w-24" />
                <Bone className="h-5 w-12 shrink-0 rounded-full" />
              </div>
              <Bone className="h-3 w-20" />
              <Bone className="h-3 w-24" />
            </div>
          ))}
        </div>
        <div className="border-t border-line pt-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div className="-mx-1 flex gap-2 overflow-hidden px-1 pb-1">
              {Array.from({ length: 7 }, (_, index) => (
                <div
                  key={index}
                  className="flex min-w-[4.75rem] shrink-0 flex-col items-center gap-1 rounded-lg border border-line px-2.5 py-2"
                >
                  <Bone className="h-3 w-12" />
                  <Bone className="h-2.5 w-10" />
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Bone className="h-4 w-24 shrink-0" />
              <Bone className="h-9 w-full lg:w-44" />
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="space-y-2">
            <Bone tone="canvas" className="h-5 w-56" />
            <Bone tone="canvas" className="h-4 w-64" />
          </div>
          <Bone tone="canvas" className="h-3.5 w-56" />
        </div>
        <SlotGridSkeleton />
      </section>
    </SkeletonRoot>
  );
}

/** /history — judul + 2 tab + 3 kartu riwayat pemesanan. */
export function HistoryPageSkeleton() {
  return (
    <SkeletonRoot label="Memuat riwayat pemesanan…">
      <PageHeaderSkeleton titleWidth="w-40" />
      <div className="space-y-4">
        <div className="flex h-8 w-full gap-1 rounded-lg bg-slate-200/50 p-[3px] sm:w-fit">
          <Bone className="h-full flex-1 bg-white sm:w-32 sm:flex-none" />
          <Bone tone="canvas" className="h-full flex-1 sm:w-32 sm:flex-none" />
        </div>
        <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-white">
          {[0, 1, 2].map((index) => (
            <li key={index} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
              <div className="min-w-0 flex-1 space-y-2.5">
                <div className="flex items-center gap-2">
                  <Bone className="h-3.5 w-28" />
                  <Bone className="h-5 w-20 rounded-full" />
                </div>
                <Bone className="h-4 w-36" />
                <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                  <Bone className="h-4 w-40" />
                  <Bone className="h-4 w-28" />
                </div>
                <Bone className="h-3 w-36" />
              </div>
              <Bone className="h-8 w-36 shrink-0" />
            </li>
          ))}
        </ul>
      </div>
    </SkeletonRoot>
  );
}

/** /admin/facilities — judul + KPI + header daftar dengan tombol tambah + tabel fasilitas. */
export function AdminFacilitiesSkeleton() {
  return (
    <SkeletonRoot label="Memuat daftar fasilitas…">
      <PageHeaderSkeleton titleWidth="w-52" />
      <KpiStripSkeleton />
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Bone tone="canvas" className="h-5 w-36" />
          <Bone tone="canvas" className="h-9 w-40" />
        </div>
        <TableSkeleton columns={["1.4fr", "1.1fr", "0.8fr", "1.6fr", "0.7fr", "1.3fr"]} rows={4} />
      </section>
    </SkeletonRoot>
  );
}

/** /admin/bookings — judul + KPI + bar filter/pencarian + baris tabel booking. */
export function AdminBookingsSkeleton() {
  return (
    <SkeletonRoot label="Memuat data booking…">
      <PageHeaderSkeleton titleWidth="w-44" />
      <KpiStripSkeleton />
      <div className="space-y-3">
        <div className="-mx-1 flex gap-1.5 overflow-hidden px-1 pb-1">
          {["w-20", "w-24", "w-24", "w-24", "w-24", "w-24"].map((width, index) => (
            <Bone key={index} tone="canvas" className={cn("h-8 shrink-0", width)} />
          ))}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Bone tone="canvas" className="h-9 w-full sm:w-56" />
          <div className="flex flex-1 gap-2">
            <Bone tone="canvas" className="h-9 flex-1" />
            <Bone tone="canvas" className="h-9 w-10 sm:w-20" />
          </div>
        </div>
      </div>
      <Bone tone="canvas" className="h-3 w-48" />
      <TableSkeleton columns={["1.2fr", "1.2fr", "1.5fr", "0.9fr", "1.2fr"]} rows={6} />
    </SkeletonRoot>
  );
}

/** /reports — judul + kontrol & mode tabs + KPI + rincian status + chart utilisasi + tabel. */
export function ReportsSkeleton() {
  return (
    <SkeletonRoot label="Memuat laporan…">
      <PageHeaderSkeleton titleWidth="w-32" />

      <div className="flex flex-col gap-4 rounded-lg border border-line bg-white p-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <Bone className="h-4 w-24" />
            <Bone className="h-9 w-full sm:w-60" />
          </div>
          <div className="space-y-2">
            <Bone className="h-4 w-16" />
            <Bone className="h-9 w-full sm:w-44" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Bone className="col-span-2 h-9 sm:col-span-1 sm:w-52" />
          <Bone className="h-9 sm:w-32" />
          <Bone className="h-9 sm:w-32" />
        </div>
      </div>

      <KpiStripSkeleton />

      <section className="space-y-3 rounded-lg border border-line bg-white p-4 sm:p-5">
        <Bone className="h-5 w-32" />
        <div className="flex flex-wrap gap-2">
          {[0, 1, 2, 3, 4].map((index) => (
            <Bone key={index} className="h-6 w-24 rounded-full" />
          ))}
        </div>
      </section>

      <section className="space-y-4 rounded-lg border border-line bg-white p-4 sm:p-5">
        <div className="space-y-2">
          <Bone className="h-5 w-48" />
          <Bone className="h-3 w-full max-w-sm" />
        </div>
        <div className="space-y-4">
          {["w-3/5", "w-2/5", "w-4/5", "w-1/4"].map((width, index) => (
            <div key={index} className="space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <Bone className="h-4 w-32" />
                <Bone className="h-4 w-24" />
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <Bone className={cn("h-full rounded-full bg-slate-200", width)} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <Bone tone="canvas" className="h-5 w-36" />
        <TableSkeleton columns={["0.9fr", "1.2fr", "1.2fr", "0.9fr", "1.6fr"]} rows={4} />
      </section>
    </SkeletonRoot>
  );
}
