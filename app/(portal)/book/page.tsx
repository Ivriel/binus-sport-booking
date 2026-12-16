import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingWorkspace, type DateOption } from "@/components/booking/BookingWorkspace";
import { BookPageSkeleton } from "@/components/layout/PageSkeletons";
import { REGISTERED_USER_ROLES, ROUTE_ACCESS, requireSession } from "@/lib/auth";
import { getAvailableSlots } from "@/lib/services/facility.service";
import { APP_TIME_ZONE, addDays, formatDateId, formatDateShortId, isValidDateString, jakartaDateTime, todayInJakarta } from "@/lib/time";
import { BOOKING_WINDOW_DAYS } from "@/lib/validators";

export const metadata: Metadata = { title: "Pesan Lapangan" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const weekdayFormatter = new Intl.DateTimeFormat("id-ID", { timeZone: APP_TIME_ZONE, weekday: "short" });

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function buildDateOptions(today: string): DateOption[] {
  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(today, index);
    const label =
      index === 0 ? "Hari ini" : index === 1 ? "Besok" : weekdayFormatter.format(jakartaDateTime(date, "12:00"));
    return { date, label, sub: formatDateShortId(date) };
  });
}

/** UC-02 Check Facility Availability + UC-03/04/05 Book Facility (FR-02, FR-03, FR-04, FR-05, FR-07, FR-12). */
async function BookContent({ searchParams }: { searchParams: SearchParams }) {
  const session = await requireSession(ROUTE_ACCESS.book);
  const params = await searchParams;

  // Tanggal: default hari ini WIB; hanya hari ini s.d. +BOOKING_WINDOW_DAYS.
  const today = todayInJakarta();
  const maxDate = addDays(today, BOOKING_WINDOW_DAYS);
  const requestedDate = firstParam(params.date);
  const date =
    requestedDate && isValidDateString(requestedDate) && requestedDate >= today && requestedDate <= maxDate
      ? requestedDate
      : today;

  const availability = await getAvailableSlots(date);
  if (availability.length === 0) {
    return (
      <div className="space-y-2">
        <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">Pesan Lapangan</h1>
        <p className="text-sm text-ink-muted">Belum ada lapangan yang dapat ditampilkan.</p>
      </div>
    );
  }

  const requestedFacility = firstParam(params.facility);
  const selected =
    availability.find((item) => item.facility.facilityId === requestedFacility) ??
    availability.find((item) => item.facility.status === "Active") ??
    availability[0];

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">Pesan Lapangan</h1>
        <p className="text-sm text-ink-muted">
          Sports and Multipurpose Hall BINUS @Malang · slot tepat 1 jam, 06:00–19:00 WIB.
        </p>
      </div>

      <BookingWorkspace
        key={`${selected.facility.facilityId}:${date}`}
        facilities={availability.map(({ facility, availableCount }) => ({
          facilityId: facility.facilityId,
          facilityName: facility.facilityName,
          operatingStartTime: facility.operatingStartTime,
          operatingEndTime: facility.operatingEndTime,
          status: facility.status,
          availableCount,
        }))}
        selectedFacilityId={selected.facility.facilityId}
        date={date}
        dateLabel={formatDateId(date)}
        minDate={today}
        maxDate={maxDate}
        dateOptions={buildDateOptions(today)}
        slots={selected.slots}
        canBook={REGISTERED_USER_ROLES.includes(session.user.role)}
      />
    </div>
  );
}

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<BookPageSkeleton />}>
      <BookContent searchParams={searchParams} />
    </Suspense>
  );
}
