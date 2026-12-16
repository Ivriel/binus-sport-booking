import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingHistoryList, type HistoryRow } from "@/components/booking/BookingHistoryList";
import { HistoryPageSkeleton } from "@/components/layout/PageSkeletons";
import { ROUTE_ACCESS, requireSession } from "@/lib/auth";
import {
  getBookingHistory,
  syncCompletedBookings,
  type BookingHistoryItem,
} from "@/lib/services/booking.service";
import { formatDateId, formatDateTimeId } from "@/lib/time";

export const metadata: Metadata = { title: "Riwayat Saya" };

function toRow(item: BookingHistoryItem): HistoryRow {
  return {
    bookingId: item.bookingId,
    facilityName: item.facilityName,
    dateLabel: formatDateId(item.date),
    startTime: item.startTime,
    endTime: item.endTime,
    bookingStatus: item.bookingStatus,
    createdLabel: formatDateTimeId(item.createdAt),
    actionReason: item.actionReason,
    modifiedByName: item.modifiedByName,
    modifiedByRole: item.modifiedByRole,
    hasStarted: item.hasStarted,
    canCancel: item.canCancel,
  };
}

/** UC-07 View Booking History (FR-08) + UC-06 Cancel Booking (FR-06, FR-07). */
async function HistoryContent() {
  const session = await requireSession(ROUTE_ACCESS.history);
  // State Machine 9.3a: Confirmed/Modified → Completed saat currentTime >= endTime (WIB).
  await syncCompletedBookings();
  const { upcoming, past } = await getBookingHistory(session.user.userId);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">Riwayat Saya</h1>
        <p className="text-sm text-ink-muted">
          Pemesanan dapat dibatalkan sendiri selama waktu bermain belum dimulai.
        </p>
      </div>
      <BookingHistoryList upcoming={upcoming.map(toRow)} past={past.map(toRow)} />
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<HistoryPageSkeleton />}>
      <HistoryContent />
    </Suspense>
  );
}
