"use client";

import { useState } from "react";
import { CalendarIcon } from "lucide-react";
import { id as localeId } from "react-day-picker/locale";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * "YYYY-MM-DD" → Date pada tengah malam waktu lokal peramban. Kalender bekerja dengan tanggal kalender
 * lokal, sehingga string tanggal WIB tidak pernah melewati konversi UTC (tidak ada geser hari).
 */
export function parseDateString(value: string | undefined): Date | undefined {
  const match = value ? DATE_RE.exec(value) : null;
  if (!match) return undefined;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

/** Date (lokal) → "YYYY-MM-DD" tanpa toISOString() (yang memakai UTC). */
export function toDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** "2026-12-16" → "16 Des 2026" langsung dari string (bebas zona waktu). */
export function formatDateShort(value: string): string {
  const match = DATE_RE.exec(value);
  if (!match) return value;
  return `${Number(match[3])} ${MONTHS_SHORT[Number(match[2]) - 1]} ${match[1]}`;
}

type Props = {
  id?: string;
  /** Tanggal terpilih, format "YYYY-MM-DD". */
  value: string;
  onChange: (value: string) => void;
  /** Batas bawah/atas inklusif, format "YYYY-MM-DD". */
  min?: string;
  max?: string;
  disabled?: boolean;
  className?: string;
  placeholder?: string;
  "aria-label"?: string;
  /** Dropdown bulan/tahun untuk rentang panjang (mis. laporan sejak 2020). */
  captionLayout?: "label" | "dropdown";
};

/** Pemilih tanggal Shadcn (Popover + Calendar) pengganti <input type="date">; popover menutup saat tanggal dipilih. */
export function DatePicker({
  id,
  value,
  onChange,
  min,
  max,
  disabled,
  className,
  placeholder = "Pilih tanggal",
  "aria-label": ariaLabel,
  captionLayout = "label",
}: Props) {
  const [open, setOpen] = useState(false);
  const selected = parseDateString(value);
  const minDate = parseDateString(min);
  const maxDate = parseDateString(max);

  const disabledMatchers = [
    ...(minDate ? [{ before: minDate }] : []),
    ...(maxDate ? [{ after: maxDate }] : []),
  ];

  return (
    <Popover open={open} onOpenChange={(next) => !disabled && setOpen(next)}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          aria-label={ariaLabel ? `${ariaLabel}: ${value ? formatDateShort(value) : placeholder}` : undefined}
          className={cn(
            "h-9 w-full justify-start gap-2 bg-white px-3 font-normal text-ink tabular-nums",
            !value && "text-ink-muted",
            className,
          )}
        >
          <CalendarIcon className="size-4 text-ink-muted" strokeWidth={1.75} aria-hidden />
          {value ? formatDateShort(value) : placeholder}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          locale={localeId}
          selected={selected}
          defaultMonth={selected ?? maxDate}
          startMonth={minDate}
          endMonth={maxDate}
          captionLayout={captionLayout}
          disabled={disabledMatchers}
          onSelect={(date) => {
            // Klik ulang tanggal terpilih mengirim undefined: cukup tutup tanpa mengosongkan nilai.
            if (date) onChange(toDateString(date));
            setOpen(false);
          }}
          autoFocus
        />
      </PopoverContent>
    </Popover>
  );
}
