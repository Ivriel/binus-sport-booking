import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFallback, PagePlaceholder } from "@/components/layout/PagePlaceholder";
import { ROUTE_ACCESS, requireSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Pesan Lapangan" };

async function BookContent() {
  const session = await requireSession(ROUTE_ACCESS.book);
  return (
    <PagePlaceholder
      title="Pesan Lapangan"
      description="Cek ketersediaan slot 1 jam dan pesan lapangan dalam 5 langkah."
      stage="Tahap 2 (UC-02 s.d. UC-05)"
      session={session}
    />
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageFallback />}>
      <BookContent />
    </Suspense>
  );
}
