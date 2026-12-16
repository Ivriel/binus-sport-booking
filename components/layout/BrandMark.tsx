import Image from "next/image";
import { cn } from "@/lib/utils";

/** Logo BINUS (615×369, proporsi dijaga dengan tinggi tetap + lebar otomatis). */
export function BinusLogo({ className, priority }: { className?: string; priority?: boolean }) {
  return (
    <Image
      src="/binus-logo.png"
      alt="BINUS University"
      width={615}
      height={369}
      priority={priority}
      className={cn("h-8 w-auto", className)}
    />
  );
}

/** Identitas sidebar: logo + nama layanan. */
export function SidebarBrand() {
  return (
    <div className="flex items-center gap-3">
      <BinusLogo className="h-9" priority />
      <span className="h-8 w-px bg-line" aria-hidden />
      <span className="leading-tight">
        <span className="block text-sm font-semibold tracking-tight text-brand">BINUS Sports</span>
        <span className="block text-xs text-ink-muted">@Malang</span>
      </span>
    </div>
  );
}
