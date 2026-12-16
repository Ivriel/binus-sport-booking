"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  cancelBookingByAdminAction,
  getReplacementSlotsAction,
  modifyBookingAction,
  type ReplacementSlot,
} from "@/app/(portal)/admin/bookings/actions";
import { FormError } from "@/components/auth/FormError";
import { Button } from "@/components/ui/button";
import { PendingLabel } from "@/components/layout/PendingLabel";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useGuardedTransition } from "@/lib/use-guarded-transition";

export type ManagedBooking = {
  bookingId: string;
  userName: string;
  facilityId: string;
  facilityName: string;
  date: string;
  dateLabel: string;
  startTime: string;
  endTime: string;
};

export type BookingAction = { mode: "modify" | "cancel"; booking: ManagedBooking };

type Props = {
  action: BookingAction | null;
  facilities: { facilityId: string; facilityName: string }[];
  minDate: string;
  maxDate: string;
  onOpenChange: (open: boolean) => void;
  onError: (message: string) => void;
};

/**
 * UC-09 Modify & UC-10 Cancel Booking (FR-10). Tombol simpan nonaktif selama alasan kosong;
 * server tetap memvalidasi ulang (Zod + service) — Activity 7.3c "Show Mandatory Reason Error".
 */
export function AdminBookingActionDialog({ action, facilities, minDate, maxDate, onOpenChange, onError }: Props) {
  return (
    <Dialog open={action !== null} onOpenChange={onOpenChange}>
      {action ? (
        <ActionBody
          key={`${action.mode}:${action.booking.bookingId}`}
          action={action}
          facilities={facilities}
          minDate={minDate}
          maxDate={maxDate}
          onClose={() => onOpenChange(false)}
          onError={onError}
        />
      ) : null}
    </Dialog>
  );
}

function ActionBody({
  action,
  facilities,
  minDate,
  maxDate,
  onClose,
  onError,
}: Omit<Props, "action" | "onOpenChange"> & { action: BookingAction; onClose: () => void }) {
  const { mode, booking } = action;
  const isModify = mode === "modify";
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, runGuarded] = useGuardedTransition();

  // State pilih slot pengganti (Modify).
  const initialFacility = facilities.some((f) => f.facilityId === booking.facilityId)
    ? booking.facilityId
    : (facilities[0]?.facilityId ?? "");
  const [facilityId, setFacilityId] = useState(initialFacility);
  const [date, setDate] = useState(booking.date < minDate ? minDate : booking.date);
  const [slots, setSlots] = useState<ReplacementSlot[] | null>(null);
  const [slotError, setSlotError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    if (!isModify || !facilityId || !date) return;
    let cancelled = false;
    getReplacementSlotsAction(facilityId, date)
      .then((result) => {
        if (cancelled) return;
        if (result.ok) {
          setSlots(result.slots);
          setSlotError(null);
        } else {
          setSlots([]);
          setSlotError(result.message);
        }
      })
      .catch(() => {
        if (!cancelled) setSlotError("Gagal memuat slot. Periksa koneksi lalu coba lagi.");
      });
    return () => {
      cancelled = true;
    };
  }, [isModify, facilityId, date]);

  const reasonValid = reason.trim().length > 0;
  const canSubmit = reasonValid && !pending && (!isModify || selected !== null);

  function changeTarget(next: { facilityId?: string; date?: string }) {
    setSelected(null);
    setSlots(null);
    if (next.facilityId !== undefined) setFacilityId(next.facilityId);
    if (next.date !== undefined) setDate(next.date);
  }

  function submit() {
    if (!canSubmit) return;
    setError(null);
    runGuarded(async () => {
      try {
        const result = isModify
          ? await modifyBookingAction({ bookingId: booking.bookingId, newScheduleId: selected ?? "", actionReason: reason })
          : await cancelBookingByAdminAction({ bookingId: booking.bookingId, actionReason: reason });
        if (!result.ok) {
          setError(result.message);
          return;
        }
        toast.success(isModify ? `Booking ${result.bookingId} dipindahkan (Modified)` : `Booking ${result.bookingId} dibatalkan`, {
          description: result.summary,
        });
        onClose();
      } catch {
        onClose();
        onError("Koneksi terputus. Periksa jaringan lalu coba lagi.");
      }
    });
  }

  return (
    <DialogContent
      className="max-h-[90dvh] overflow-y-auto sm:max-w-lg"
      showCloseButton={!pending}
      onEscapeKeyDown={(event) => pending && event.preventDefault()}
      onInteractOutside={(event) => pending && event.preventDefault()}
    >
      <DialogHeader>
        <DialogTitle>{isModify ? "Ubah Jadwal Booking" : "Batalkan Booking"}</DialogTitle>
        <DialogDescription>
          <span className="font-mono">{booking.bookingId}</span> · {booking.userName} · {booking.facilityName},{" "}
          {booking.dateLabel} <span className="tabular-nums">{booking.startTime}–{booking.endTime}</span> WIB
        </DialogDescription>
      </DialogHeader>

      {error ? <FormError message={error} /> : null}

      {isModify ? (
        <div className="grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="modify-facility">Lapangan pengganti</Label>
              <Select value={facilityId} onValueChange={(value) => changeTarget({ facilityId: value })} disabled={pending}>
                <SelectTrigger id="modify-facility" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {facilities.map((f) => (
                    <SelectItem key={f.facilityId} value={f.facilityId}>
                      {f.facilityName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="modify-date">Tanggal</Label>
              <Input
                id="modify-date"
                type="date"
                value={date}
                min={minDate}
                max={maxDate}
                onChange={(e) => e.target.value && changeTarget({ date: e.target.value })}
                disabled={pending}
              />
            </div>
          </div>

          <fieldset className="grid gap-1.5">
            <legend className="mb-1.5 text-sm font-medium text-ink">Slot pengganti (Available)</legend>
            {slotError ? <FormError message={slotError} /> : null}
            {slots === null && !slotError ? (
              <p className="flex items-center gap-2 text-sm text-ink-muted">
                <Loader2 className="size-4 animate-spin" strokeWidth={1.75} aria-hidden /> Memuat slot…
              </p>
            ) : null}
            {slots && slots.length > 0 ? (
              <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                {slots.map((slot) => {
                  const isCurrent =
                    facilityId === booking.facilityId && date === booking.date && slot.startTime === booking.startTime;
                  const disabled = !slot.bookable || pending;
                  return (
                    <button
                      key={slot.scheduleId}
                      type="button"
                      disabled={disabled}
                      aria-pressed={selected === slot.scheduleId}
                      onClick={() => setSelected(slot.scheduleId)}
                      title={slot.bookable ? "Available" : isCurrent ? "Slot saat ini" : slot.display}
                      className={cn(
                        "rounded-md border px-2 py-1.5 text-xs tabular-nums transition-colors duration-150",
                        selected === slot.scheduleId
                          ? "border-brand bg-brand text-white"
                          : slot.bookable
                            ? "border-[#BBF7D0] bg-[#ECFDF5] text-[#166534] hover:border-[#166534]"
                            : "cursor-not-allowed border-line bg-[#F1F5F9] text-slate-400",
                      )}
                    >
                      {slot.startTime}
                      <span className="block text-[10px] opacity-80">{slotCaption(slot, isCurrent)}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}
            {slots && slots.length === 0 && !slotError ? (
              <p className="text-sm text-ink-muted">Tidak ada slot pada tanggal ini.</p>
            ) : null}
          </fieldset>
        </div>
      ) : (
        <p className="text-sm text-ink-muted">
          Status berubah menjadi Cancelled. Slot dikembalikan Available, atau tetap Blocked bila lapangan sedang
          Maintenance/Cleaning/Inactive. Pemesan melihat alasan ini di Riwayat.
        </p>
      )}

      <div className="grid gap-1.5">
        <Label htmlFor="action-reason">{isModify ? "Alasan Perubahan" : "Alasan Pembatalan"} *</Label>
        <Textarea
          id="action-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={3}
          maxLength={500}
          placeholder={isModify ? "mis. Lapangan dipakai turnamen internal" : "mis. Perawatan lantai lapangan mendadak"}
          aria-invalid={reason.length > 0 && !reasonValid}
          disabled={pending}
        />
        <p className="text-xs text-ink-muted">Wajib diisi untuk transparansi pengguna dan catatan audit (FR-10).</p>
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={pending}>
          Kembali
        </Button>
        <Button
          onClick={submit}
          disabled={!canSubmit}
          className={isModify ? "bg-brand text-white hover:bg-brand-hover" : "bg-[#B91C1C] text-white hover:bg-[#991B1B]"}
        >
          <PendingLabel
            pending={pending}
            idle={isModify ? "Simpan Perubahan" : "Batalkan Booking"}
            busy={isModify ? "Menyimpan…" : "Membatalkan…"}
          />
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

function slotCaption(slot: ReplacementSlot, isCurrent: boolean): string {
  if (isCurrent) return "Saat ini";
  if (slot.bookable) return "Available";
  return slot.display === "Past" ? "Lewat" : slot.display;
}
