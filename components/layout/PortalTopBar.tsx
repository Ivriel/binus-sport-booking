"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { CalendarDays, ChevronRight, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { findActiveNav } from "./nav-items";
import type { PortalUser } from "./portal-user";
import { SidebarContent } from "./SidebarContent";

type Props = { user: PortalUser; expiresAtMs: number; todayLabel: string; todayShort: string };

/** Top utility bar (h-14): tombol drawer (mobile), breadcrumb halaman aktif, tanggal hari ini WIB. */
export function PortalTopBar({ user, expiresAtMs, todayLabel, todayShort }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const active = findActiveNav(user.role, pathname);

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-4 sm:px-6 md:px-8 print:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="-ml-2 size-10 md:hidden" aria-label="Buka menu navigasi">
            <Menu className="size-5" strokeWidth={1.75} aria-hidden />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-72 max-w-[85vw] gap-0 p-0">
          <SheetTitle className="sr-only">Menu navigasi</SheetTitle>
          <SheetDescription className="sr-only">Navigasi portal sesuai peran Anda.</SheetDescription>
          <SidebarContent user={user} expiresAtMs={expiresAtMs} onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>

      <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
        <ol className="flex min-w-0 items-center gap-1.5 text-sm">
          {active ? (
            <>
              <li className="hidden shrink-0 text-ink-muted sm:block">{active.group.label}</li>
              <li className="hidden shrink-0 text-slate-300 sm:block" aria-hidden>
                <ChevronRight className="size-4" strokeWidth={1.75} />
              </li>
              <li className="truncate font-medium text-ink" aria-current="page">
                {active.item.label}
              </li>
            </>
          ) : (
            <li className="truncate font-medium text-ink">Portal</li>
          )}
        </ol>
      </nav>

      <p className="flex shrink-0 items-center gap-1.5 text-xs text-ink-muted sm:text-sm">
        <CalendarDays className="size-4" strokeWidth={1.75} aria-hidden />
        <span className="hidden sm:inline">{todayLabel}</span>
        <span className="sm:hidden">{todayShort}</span>
        <span className="text-slate-400">WIB</span>
      </p>
    </header>
  );
}

export function PortalTopBarFallback() {
  return <div className="sticky top-0 z-20 h-14 shrink-0 border-b border-slate-200 bg-white print:hidden" />;
}
