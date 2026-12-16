"use client";

import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { BinusLogo } from "@/components/layout/BrandMark";
import { formatWibDate, formatWibTime } from "@/components/layout/wib-format";

type Props = {
  reportTitle: string;
  periodLabel: string;
  printedBy: string;
  /** Timestamp render server (WIB) — dipakai sampai dialog cetak dibuka. */
  initialPrintedAt: string;
};

function nowWib(): string {
  const ms = Date.now();
  return `${formatWibDate(ms)}, ${formatWibTime(ms)} WIB`;
}

/** Kop laporan khusus cetak / PDF (UC-11): logo BINUS, judul sistem, jenis & periode laporan, waktu cetak WIB. */
export function ReportPrintHeader({ reportTitle, periodLabel, printedBy, initialPrintedAt }: Props) {
  const [printedAt, setPrintedAt] = useState<string | null>(null);

  useEffect(() => {
    // flushSync: timestamp harus sudah ter-render sebelum browser mengambil snapshot halaman untuk dicetak.
    const onBeforePrint = () => flushSync(() => setPrintedAt(nowWib()));
    window.addEventListener("beforeprint", onBeforePrint);
    return () => window.removeEventListener("beforeprint", onBeforePrint);
  }, []);

  return (
    <header className="hidden items-center justify-between gap-6 border-b-2 border-ink pb-3 print:flex">
      <BinusLogo className="h-14 shrink-0" priority />
      <div className="min-w-0 space-y-0.5 text-right">
        <p className="text-sm font-semibold text-ink">BINUS Sports Facility Booking System — BINUS @Malang</p>
        <p className="text-lg font-semibold tracking-tight text-ink">{reportTitle}</p>
        <p className="text-sm text-ink">Periode: {periodLabel}</p>
        <p className="text-xs text-ink-muted tabular-nums">
          Dicetak {printedAt ?? initialPrintedAt} oleh {printedBy}
        </p>
      </div>
    </header>
  );
}
