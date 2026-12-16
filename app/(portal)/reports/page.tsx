import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFallback, PagePlaceholder } from "@/components/layout/PagePlaceholder";
import { ROUTE_ACCESS, requireSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Laporan" };

async function ReportsContent() {
  const session = await requireSession(ROUTE_ACCESS.reports);
  return (
    <PagePlaceholder
      title="Laporan"
      description="Laporan reservasi harian dan utilisasi bulanan seluruh lapangan."
      stage="Tahap 3 (UC-11)"
      session={session}
    />
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageFallback />}>
      <ReportsContent />
    </Suspense>
  );
}
