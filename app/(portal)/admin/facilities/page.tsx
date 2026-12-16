import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFallback, PagePlaceholder } from "@/components/layout/PagePlaceholder";
import { ROUTE_ACCESS, requireSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Fasilitas & Jadwal" };

async function AdminFacilitiesContent() {
  const session = await requireSession(ROUTE_ACCESS.admin);
  return (
    <PagePlaceholder
      title="Fasilitas & Jadwal"
      description="Kelola data lapangan, jam operasional, dan status fasilitas langsung dari web."
      stage="Tahap 3 (UC-08)"
      session={session}
    />
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageFallback />}>
      <AdminFacilitiesContent />
    </Suspense>
  );
}
