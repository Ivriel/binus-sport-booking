import { CircleAlert } from "lucide-react";

/** Banner error bersih (STYLE.md: #FEF2F2 / #991B1B / #FECACA). */
export function FormError({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-sm text-[#991B1B]"
    >
      <CircleAlert className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden />
      <p>{message}</p>
    </div>
  );
}
