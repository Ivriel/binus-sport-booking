import type { UserRole } from "@/db/schema";
import { cn } from "@/lib/utils";

/** Badge peran pengguna — netral, tanpa warna mencolok (STYLE.md). */
export function RoleBadge({ role, className }: { role: UserRole; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border border-line bg-canvas px-2 py-0.5 text-xs font-medium whitespace-nowrap text-ink-muted",
        className,
      )}
    >
      {role}
    </span>
  );
}
