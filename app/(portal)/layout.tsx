import { Suspense } from "react";
import { PortalChrome, PortalChromeFallback } from "@/components/layout/PortalChrome";

/**
 * Shell portal (STYLE.md 5.1): Left Sidebar w-64 (desktop, fixed) + Top Utility Bar h-14,
 * drawer Sheet di mobile. Pembacaan sesi (cookies + DB) terjadi saat request sehingga
 * dibungkus <Suspense> (Cache Components). Setiap halaman tetap memanggil requireSession()
 * sendiri karena layout & page dirender paralel.
 */
export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-slate-50/80 md:pl-64 print:bg-white print:pl-0">
      <Suspense fallback={<PortalChromeFallback />}>
        <PortalChrome />
      </Suspense>
      <main className="mx-auto w-full max-w-6xl flex-1 2xl:max-w-7xl px-4 py-6 sm:px-6 md:px-8 md:py-8 print:max-w-none print:p-0">{children}</main>
    </div>
  );
}
