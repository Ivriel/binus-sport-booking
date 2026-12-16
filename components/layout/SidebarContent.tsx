"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Building2,
  CalendarPlus,
  Clock,
  ClipboardList,
  History,
  MonitorCheck,
  type LucideIcon,
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { SidebarBrand } from "./BrandMark";
import { LogoutDialog } from "./LogoutDialog";
import { RoleBadge } from "./RoleBadge";
import { SessionRemaining } from "./SessionRemaining";
import {
  isNavItemActive,
  navGroupsForRole,
  type NavItemKey,
} from "./nav-items";
import type { PortalUser } from "./portal-user";

const ICONS: Record<NavItemKey, LucideIcon> = {
  book: CalendarPlus,
  history: History,
  adminBookings: ClipboardList,
  adminFacilities: Building2,
  monitorSlots: MonitorCheck,
  reports: BarChart3,
};

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return (
    (parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")
  ).toUpperCase();
}

type Props = {
  user: PortalUser;
  expiresAtMs: number;
  /** Dipanggil saat tautan diklik (menutup drawer di mobile). */
  onNavigate?: () => void;
};

/** Isi sidebar portal: identitas, navigasi terkelompok per peran, dan profil + Keluar. */
export function SidebarContent({ user, expiresAtMs, onNavigate }: Props) {
  const pathname = usePathname();

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-14 shrink-0 items-center px-5">
        <SidebarBrand />
      </div>
      <Separator />

      <nav
        aria-label="Navigasi utama"
        className="flex-1 space-y-6 overflow-y-auto px-3 py-5"
      >
        {navGroupsForRole(user.role).map((group) => (
          <div key={group.label} className="space-y-1">
            <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              {group.label}
            </p>
            {group.items.map((item) => {
              const Icon = ICONS[item.key];
              const active = isNavItemActive(pathname, item.href);
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm transition-colors duration-150",
                    active
                      ? "bg-brand/10 font-medium text-brand before:absolute before:top-1/2 before:left-0 before:h-5 before:w-[3px] before:-translate-y-1/2 before:rounded-full before:bg-brand"
                      : "text-ink-muted hover:bg-slate-100 hover:text-ink",
                  )}
                >
                  <Icon
                    className="size-[18px] shrink-0"
                    strokeWidth={1.75}
                    aria-hidden
                  />
                  {item.label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <Separator />
      <div className="shrink-0 space-y-3 p-4">
        <div className="flex items-center gap-3">
          <span
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand/10 text-sm font-semibold text-brand"
            aria-hidden
          >
            {initials(user.name)}
          </span>
          <div className="min-w-0 space-y-1">
            <p
              className="truncate text-sm font-medium text-ink"
              title={user.name}
            >
              {user.name}
            </p>
            <p
              className="font-mono text-xs text-ink-muted tabular-nums"
              title="BINUS ID"
            >
              {user.email}
            </p>
            <p
              className="font-mono text-xs text-ink-muted tabular-nums"
              title="BINUS ID"
            >
              {user.binusId}
            </p>
            <RoleBadge role={user.role} />
          </div>
        </div>
        <p className="flex items-center gap-1.5 text-xs text-ink-muted tabular-nums">
          <Clock className="size-3.5" strokeWidth={1.75} aria-hidden />
          <SessionRemaining expiresAt={expiresAtMs} />
        </p>
        <LogoutDialog />
      </div>
    </div>
  );
}
