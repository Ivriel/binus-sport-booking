import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFallback, PagePlaceholder } from "@/components/layout/PagePlaceholder";
import { ROUTE_ACCESS, requireSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Riwayat Saya" };

async function HistoryContent() {
  const session = await requireSession(ROUTE_ACCESS.history);
  return (
    <PagePlaceholder
      title="Riwayat Saya"
      description="Daftar pemesanan Akan Datang dan Riwayat Lalu, termasuk pembatalan mandiri."
      stage="Tahap 2 (UC-06 & UC-07)"
      session={session}
    />
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageFallback />}>
      <HistoryContent />
    </Suspense>
  );
}
