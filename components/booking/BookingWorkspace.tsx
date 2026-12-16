"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CircleCheck, Eye, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { confirmBookingAction, previewBookingAction } from "@/app/(portal)/book/actions";
import { FormError } from "@/components/auth/FormError";
import { DatePicker } from "@/components/ui/date-picker";
import { Label } from "@/components/ui/label";
import { SlotGridSkeleton } from "@/components/layout/PageSkeletons";
import type { BookingSummary } from "@/lib/services/booking.service";
import type { SlotView } from "@/lib/services/facility.service";
import { cn } from "@/lib/utils";
import { useGuardedTransition } from "@/lib/use-guarded-transition";
import { BookingStepBar } from "./BookingStepBar";
import { ConfirmModal } from "./ConfirmModal";
import { FacilityCard, type FacilityOption } from "./FacilityCard";
import { SlotGrid } from "./SlotGrid";

export type DateOption = { date: string; label: string; sub: string };

type Props = {
  facilities: FacilityOption[];
  selectedFacilityId: string;
  date: string;
  dateLabel: string;
  minDate: string;
  maxDate: string;
  dateOptions: DateOption[];
  slots: SlotView[];
  canBook: boolean;
};

type Notice = { kind: "error"; message: string } | { kind: "success"; bookingId: string; summary: BookingSummary };

type Target = { facilityId: string; date: string };

function bookHref(facilityId: string, date: string): string {
  return `/book?${new URLSearchParams({ facility: facilityId, date }).toString()}`;
}

/**
 * Alur booking <= 5 langkah (NFR Usability, Activity Diagram 7.3a):
 * 1 pilih lapangan → 2 pilih tanggal → 3 klik slot → 4 tinjau modal FR-12 → 5 Konfirmasi Pemesanan.
 */
export function BookingWorkspace({
  facilities,
  selectedFacilityId,
  date,
  dateLabel,
  minDate,
  maxDate,
  dateOptions,
  slots,
  canBook,
}: Props) {
  const router = useRouter();
  const [summary, setSummary] = useState<BookingSummary | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loadingScheduleId, setLoadingScheduleId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [confirming, runConfirm] = useGuardedTransition();
  const [navigating, startNavigate] = useTransition();
  // Lapangan/tanggal yang sedang dimuat dari server (ditampilkan optimistis selama navigasi).
  const [pendingTarget, setPendingTarget] = useState<Target | null>(null);
  // Kunci sinkron klik slot (validasi previewBookingAction) agar kebal double-click.
  const selectingRef = useRef(false);

  const target: Target = navigating && pendingTarget ? pendingTarget : { facilityId: selectedFacilityId, date };
  const selectedFacility = facilities.find((f) => f.facilityId === target.facilityId);
  const step = modalOpen ? 3 : 2;

  async function handleSelect(slot: SlotView) {
    if (selectingRef.current || navigating) return;
    selectingRef.current = true;
    setNotice(null);
    setLoadingScheduleId(slot.scheduleId);
    try {
      const result = await previewBookingAction(slot.scheduleId);
      if (result.ok) {
        setSummary(result.summary);
        setModalOpen(true);
      } else {
        setNotice({ kind: "error", message: result.message });
        router.refresh();
      }
    } catch {
      setNotice({ kind: "error", message: "Koneksi terputus. Periksa jaringan lalu coba lagi." });
    } finally {
      selectingRef.current = false;
      setLoadingScheduleId(null);
    }
  }

  function handleConfirm() {
    if (!summary) return;
    runConfirm(async () => {
      try {
        const result = await confirmBookingAction(summary.scheduleId);
        setModalOpen(false);
        if (result.ok) {
          setNotice({ kind: "success", bookingId: result.bookingId, summary: result.summary });
          toast.success(`Pemesanan ${result.bookingId} dikonfirmasi`, {
            description: `${result.summary.facilityName}, ${result.summary.startTime}–${result.summary.endTime} WIB`,
          });
        } else {
          setNotice({ kind: "error", message: result.message });
        }
      } catch {
        setModalOpen(false);
        setNotice({ kind: "error", message: "Koneksi terputus. Periksa jaringan lalu coba lagi." });
      }
    });
  }

  /** Ganti lapangan/tanggal: navigasi URL dalam transition agar UI lama tetap tampil + indikator loading. */
  function navigateTo(next: Target) {
    if (next.facilityId === target.facilityId && next.date === target.date) return;
    setNotice(null);
    setPendingTarget(next);
    startNavigate(() => router.push(bookHref(next.facilityId, next.date), { scroll: false }));
  }

  /** Link onNavigate: hanya klik navigasi SPA (Ctrl/Cmd+klik & tab baru tetap normal). */
  function linkNavigate(next: Target) {
    return (event: { preventDefault: () => void }) => {
      event.preventDefault();
      navigateTo(next);
    };
  }

  function goToDate(next: string) {
    if (!next || next < minDate || next > maxDate) return;
    navigateTo({ facilityId: target.facilityId, date: next });
  }

  return (
    <div className="space-y-6">
      <BookingStepBar current={step} />

      {!canBook ? (
        <div className="flex items-start gap-2 rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink-muted">
          <Eye className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden />
          <p>Mode pantau: Admin dapat melihat ketersediaan slot, tetapi pemesanan hanya dilakukan oleh Student, Lecturer, atau Staff.</p>
        </div>
      ) : null}

      {/* Langkah 1 & 2: lapangan + tanggal */}
      <section className="space-y-4 rounded-lg border border-line bg-white p-4 sm:p-5" aria-labelledby="step-1-title">
        <h2 id="step-1-title" className="text-base font-semibold text-ink">
          Pilih lapangan & tanggal
        </h2>

        <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
          {facilities.map((facility) => (
            <FacilityCard
              key={facility.facilityId}
              facility={facility}
              href={bookHref(facility.facilityId, target.date)}
              selected={facility.facilityId === target.facilityId}
              pending={navigating && facility.facilityId === target.facilityId && facility.facilityId !== selectedFacilityId}
              onNavigate={linkNavigate({ facilityId: facility.facilityId, date: target.date })}
            />
          ))}
        </div>

        <div className="border-t border-line pt-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div className="-mx-1 flex min-w-0 gap-2 overflow-x-auto px-1 pb-1 lg:flex-1" role="list" aria-label="Pilih tanggal cepat">
              {dateOptions.map((option) => {
                const selected = option.date === target.date;
                return (
                  <Link
                    key={option.date}
                    role="listitem"
                    href={bookHref(target.facilityId, option.date)}
                    scroll={false}
                    onNavigate={linkNavigate({ facilityId: target.facilityId, date: option.date })}
                    aria-current={selected ? "date" : undefined}
                    aria-busy={(navigating && selected && option.date !== date) || undefined}
                    className={cn(
                      "flex min-w-[4.75rem] shrink-0 flex-col items-center rounded-lg border px-2.5 py-1.5 text-center transition-colors duration-150",
                      selected
                        ? "border-brand bg-brand text-white"
                        : "border-line bg-white text-ink hover:bg-slate-50",
                    )}
                  >
                    <span className="text-xs font-semibold whitespace-nowrap">{option.label}</span>
                    <span className={cn("text-[11px] whitespace-nowrap tabular-nums", selected ? "text-white/80" : "text-ink-muted")}>
                      {option.sub}
                    </span>
                  </Link>
                );
              })}
            </div>
            {/* Mobile: label di atas, tombol DatePicker selebar kontainer (tidak meluber ke tepi kanan). */}
            <div className="flex w-full min-w-0 flex-col gap-2 sm:flex-row sm:items-center lg:w-auto lg:shrink-0">
              <Label htmlFor="book-date" className="shrink-0 text-ink-muted">
                Tanggal lain
              </Label>
              <DatePicker
                id="book-date"
                className="w-full min-w-0 sm:w-44"
                value={target.date}
                min={minDate}
                max={maxDate}
                onChange={goToDate}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Langkah 3: slot */}
      <section className="space-y-4" aria-labelledby="step-2-title" aria-busy={navigating || undefined}>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="step-2-title" className="text-base font-semibold text-ink sm:text-lg">
              Slot 1 jam — {selectedFacility?.facilityName}
            </h2>
            {navigating ? (
              <p className="flex items-center gap-1.5 text-sm text-ink-muted" role="status">
                <Loader2 className="size-4 animate-spin text-brand" strokeWidth={1.75} aria-hidden />
                Memuat jadwal terbaru dari server…
              </p>
            ) : (
              <p className="text-sm text-ink-muted">
                {dateLabel} · jam operasional{" "}
                <span className="tabular-nums">
                  {selectedFacility?.operatingStartTime}–{selectedFacility?.operatingEndTime}
                </span>{" "}
                WIB
              </p>
            )}
          </div>
          <SlotLegend />
        </div>

        {notice?.kind === "error" ? <FormError message={notice.message} /> : null}
        {notice?.kind === "success" ? (
          <div
            role="status"
            className="flex items-start gap-2 rounded-lg border border-[#BBF7D0] bg-[#ECFDF5] px-3 py-2.5 text-sm text-[#166534]"
          >
            <CircleCheck className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden />
            <p>
              Pemesanan <span className="font-mono font-semibold">{notice.bookingId}</span> berstatus Confirmed:{" "}
              {notice.summary.facilityName}, {notice.summary.dateLabel},{" "}
              <span className="tabular-nums">
                {notice.summary.startTime}–{notice.summary.endTime}
              </span>{" "}
              WIB.{" "}
              <Link href="/history" className="font-medium underline underline-offset-2">
                Lihat di Riwayat Saya
              </Link>
            </p>
          </div>
        ) : null}

        {navigating ? (
          <SlotGridSkeleton count={slots.length || 13} />
        ) : (
          <SlotGrid slots={slots} interactive={canBook} loadingScheduleId={loadingScheduleId} onSelect={handleSelect} />
        )}
      </section>

      <ConfirmModal
        summary={summary}
        open={modalOpen}
        pending={confirming}
        onOpenChange={setModalOpen}
        onConfirm={handleConfirm}
      />
    </div>
  );
}

function SlotLegend() {
  return (
    <ul className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted" aria-label="Keterangan status slot">
      <li className="flex items-center gap-1.5">
        <span className="size-2.5 rounded-sm border border-[#BBF7D0] bg-[#ECFDF5]" aria-hidden /> Available
      </li>
      <li className="flex items-center gap-1.5">
        <span className="size-2.5 rounded-sm border border-[#CBD5E1] bg-[#F1F5F9]" aria-hidden /> Booked / Blocked
      </li>
      <li className="flex items-center gap-1.5">
        <span className="h-px w-2.5 bg-slate-400" aria-hidden /> Waktu lewat
      </li>
    </ul>
  );
}
