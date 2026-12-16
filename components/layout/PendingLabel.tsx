import { Loader2 } from "lucide-react";

type Props = {
  pending: boolean;
  /** Teks normal tombol, mis. "Konfirmasi Pemesanan". */
  idle: React.ReactNode;
  /** Teks saat aksi berjalan, mis. "Mengonfirmasi…". */
  busy: React.ReactNode;
  /** Ikon opsional saat idle; diganti spinner Loader2 saat pending. */
  icon?: React.ReactNode;
};

/** Isi tombol aksi server: spinner `Loader2` + teks natural selama proses (anti-spam UX). */
export function PendingLabel({ pending, idle, busy, icon }: Props) {
  return (
    <>
      {pending ? <Loader2 className="animate-spin" strokeWidth={1.75} aria-hidden /> : (icon ?? null)}
      <span aria-live="polite">{pending ? busy : idle}</span>
    </>
  );
}
