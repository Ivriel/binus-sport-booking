import type { BookingStatus, FacilityStatus, SlotStatus } from "@/db/schema";
import { cn } from "@/lib/utils";

type AnyStatus = BookingStatus | SlotStatus | FacilityStatus;

/** Warna semantik status (STYLE.md bagian 2) — konsisten di seluruh halaman. */
const STATUS_STYLES: Record<AnyStatus, string> = {
  Available: "border-[#BBF7D0] bg-[#ECFDF5] text-[#166534]",
  Active: "border-[#BBF7D0] bg-[#ECFDF5] text-[#166534]",
  Completed: "border-[#BBF7D0] bg-[#ECFDF5] text-[#166534]",
  Confirmed: "border-[#BFDBFE] bg-[#EFF6FF] text-[#1E40AF]",
  Booked: "border-[#CBD5E1] bg-[#F1F5F9] text-[#64748B]",
  Pending: "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]",
  Modified: "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]",
  Maintenance: "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]",
  Cleaning: "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]",
  Blocked: "border-[#CBD5E1] bg-[#F1F5F9] text-[#475569]",
  Inactive: "border-[#CBD5E1] bg-[#F1F5F9] text-[#475569]",
  Cancelled: "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]",
  Rejected: "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]",
};

export function statusBadgeClass(status: AnyStatus): string {
  return STATUS_STYLES[status];
}

/** Badge status domain UML (Booking, Schedule, SportsFacility) — label tetap istilah resmi. */
export function BookingStatusBadge({
  status,
  label,
  className,
}: {
  status: AnyStatus;
  label?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center rounded-md border px-1.5 text-xs font-medium whitespace-nowrap",
        STATUS_STYLES[status],
        className,
      )}
    >
      {label ?? status}
    </span>
  );
}
