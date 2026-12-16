"use client";

import { useState } from "react";
import {
  addFacilityAction,
  updateFacilityAction,
  type FacilityFormValues,
} from "@/app/(portal)/admin/facilities/actions";
import type { FacilitySavedResult } from "@/lib/services/facility.service";
import { OPERATING_HOUR_OPTIONS } from "@/lib/validators";
import { FormError } from "@/components/auth/FormError";
import { Button } from "@/components/ui/button";
import { PendingLabel } from "@/components/layout/PendingLabel";
import { useGuardedTransition } from "@/lib/use-guarded-transition";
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

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** null = tambah fasilitas baru (addFacility). */
  facility: ({ facilityId: string } & FacilityFormValues) | null;
  onSaved: (result: FacilitySavedResult, mode: "add" | "edit") => void;
};

const DEFAULT_VALUES: FacilityFormValues = { facilityName: "", operatingStartTime: "06:00", operatingEndTime: "19:00" };

/** UC-08: form tambah/edit fasilitas + jam operasional (addFacility / updateFacility + setOperatingSchedule). */
export function FacilityFormDialog({ open, onOpenChange, facility, onSaved }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? (
        <FacilityFormBody
          key={facility?.facilityId ?? "new"}
          facility={facility}
          onClose={() => onOpenChange(false)}
          onSaved={onSaved}
        />
      ) : null}
    </Dialog>
  );
}

function FacilityFormBody({
  facility,
  onClose,
  onSaved,
}: {
  facility: Props["facility"];
  onClose: () => void;
  onSaved: Props["onSaved"];
}) {
  const [values, setValues] = useState<FacilityFormValues>(
    facility
      ? {
          facilityName: facility.facilityName,
          operatingStartTime: facility.operatingStartTime,
          operatingEndTime: facility.operatingEndTime,
        }
      : DEFAULT_VALUES,
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, runGuarded] = useGuardedTransition();
  const isEdit = facility !== null;

  const shortened =
    isEdit &&
    (values.operatingStartTime > facility.operatingStartTime || values.operatingEndTime < facility.operatingEndTime);
  const slotCount = Math.max(
    0,
    Number(values.operatingEndTime.slice(0, 2)) - Number(values.operatingStartTime.slice(0, 2)),
  );

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    runGuarded(async () => {
      try {
        const result = isEdit
          ? await updateFacilityAction(facility.facilityId, values)
          : await addFacilityAction(values);
        if (!result.ok) {
          setError(result.message);
          return;
        }
        onSaved(result.result, isEdit ? "edit" : "add");
        onClose();
      } catch {
        setError("Koneksi terputus. Periksa jaringan lalu coba lagi.");
      }
    });
  }

  return (
    <DialogContent
      className="sm:max-w-md"
      showCloseButton={!pending}
      onEscapeKeyDown={(event) => pending && event.preventDefault()}
      onInteractOutside={(event) => pending && event.preventDefault()}
    >
      <form onSubmit={submit} className="grid gap-4">
        <DialogHeader>
          <DialogTitle>{isEdit ? `Ubah ${facility.facilityId}` : "Tambah Fasilitas"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Perubahan nama dan jam operasional langsung berlaku untuk slot hari ini dan ke depan."
              : "Fasilitas baru berstatus Active dan slot 1 jam dibuat otomatis untuk 7 hari ke depan."}
          </DialogDescription>
        </DialogHeader>

        {error ? <FormError message={error} /> : null}

        <div className="grid gap-1.5">
          <Label htmlFor="facilityName">Nama fasilitas</Label>
          <Input
            id="facilityName"
            value={values.facilityName}
            onChange={(e) => setValues((v) => ({ ...v, facilityName: e.target.value }))}
            placeholder="mis. Tennis Court"
            maxLength={100}
            required
            disabled={pending}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <HourSelect
            id="operatingStartTime"
            label="Jam buka"
            value={values.operatingStartTime}
            options={OPERATING_HOUR_OPTIONS.slice(0, -1)}
            disabled={pending}
            onChange={(value) => setValues((v) => ({ ...v, operatingStartTime: value }))}
          />
          <HourSelect
            id="operatingEndTime"
            label="Jam tutup"
            value={values.operatingEndTime}
            options={OPERATING_HOUR_OPTIONS.slice(1)}
            disabled={pending}
            onChange={(value) => setValues((v) => ({ ...v, operatingEndTime: value }))}
          />
        </div>
        <p className="text-xs text-ink-muted tabular-nums">
          {slotCount > 0 ? `${slotCount} slot @ 1 jam per hari` : "Jam tutup harus setelah jam buka."} · batas hall
          06:00–19:00 WIB
        </p>

        {shortened ? (
          <p className="rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs text-[#92400E]">
            Jam operasional diperpendek: slot Available di luar jam baru akan dihapus permanen. Slot yang sudah Booked
            tetap dipertahankan dan perlu ditangani di Kelola Booking.
          </p>
        ) : null}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
            Batal
          </Button>
          <Button
            type="submit"
            className="bg-brand text-white hover:bg-brand-hover"
            disabled={pending || values.facilityName.trim().length < 3 || slotCount <= 0}
          >
            <PendingLabel
              pending={pending}
              idle={isEdit ? "Simpan Perubahan" : "Tambah Fasilitas"}
              busy={isEdit ? "Menyimpan…" : "Menambahkan…"}
            />
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

function HourSelect({
  id,
  label,
  value,
  options,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: string[];
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger id={id} className="w-full tabular-nums">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option} value={option} className="tabular-nums">
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
