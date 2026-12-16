import Link from "next/link";
import { CircleCheck, TriangleAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type Notice = {
  tone: "success" | "warning";
  title: string;
  lines: string[];
  link?: { href: string; label: string };
};

/** Ringkasan hasil aksi admin yang tetap tampil (peringatan booking terdampak, slot dihapus, dll.). */
export function ActionNotice({ notice, onDismiss }: { notice: Notice; onDismiss: () => void }) {
  const warning = notice.tone === "warning";
  const Icon = warning ? TriangleAlert : CircleCheck;
  return (
    <div
      role="status"
      className={cn(
        "flex items-start gap-3 rounded-lg border px-4 py-3 text-sm",
        warning ? "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]" : "border-[#BBF7D0] bg-[#ECFDF5] text-[#166534]",
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-medium">{notice.title}</p>
        {notice.lines.length > 0 ? (
          <ul className="space-y-0.5">
            {notice.lines.map((line) => (
              <li key={line} className="break-words">
                {line}
              </li>
            ))}
          </ul>
        ) : null}
        {notice.link ? (
          <Link href={notice.link.href} className="inline-block font-medium underline underline-offset-2">
            {notice.link.label}
          </Link>
        ) : null}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="rounded-md p-0.5 transition-colors duration-150 hover:bg-black/5"
        aria-label="Tutup pemberitahuan"
      >
        <X className="size-4" strokeWidth={1.75} aria-hidden />
      </button>
    </div>
  );
}
