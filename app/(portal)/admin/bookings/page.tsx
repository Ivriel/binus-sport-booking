import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFallback, PagePlaceholder } from "@/components/layout/PagePlaceholder";
import { ROUTE_ACCESS, requireSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Kelola Booking" };

async function AdminBookingsContent() {
  const session = await requireSession(ROUTE_ACCESS.admin);
  return (
    <PagePlaceholder
      title="Kelola Booking"
      description="Kelola seluruh catatan pemesanan dengan alasan wajib untuk setiap perubahan atau pembatalan."
      stage="Tahap 3 (UC-09 & UC-10)"
      session={session}
    />
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageFallback />}>
      <AdminBookingsContent />
    </Suspense>
  );
}
