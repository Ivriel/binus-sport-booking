"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { LiveClock } from "./LiveClock";
import { findActiveNav } from "./nav-items";
import type { PortalUser } from "./portal-user";
import { SidebarContent } from "./SidebarContent";

type Props = { user: PortalUser; expiresAtMs: number; todayLabel: string; todayShort: string };

/** Top utility bar (h-14): tombol drawer (mobile), judul halaman aktif, jam live WIB. */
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

      <p className="min-w-0 flex-1 truncate text-sm font-medium text-ink" aria-current={active ? "page" : undefined}>
        {active ? active.item.label : "Portal"}
      </p>

      <LiveClock todayLabel={todayLabel} todayShort={todayShort} />
    </header>
  );
}

export function PortalTopBarFallback() {
  return <div className="sticky top-0 z-20 h-14 shrink-0 border-b border-slate-200 bg-white print:hidden" />;
}
