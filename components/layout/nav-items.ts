import type { UserRole } from "@/db/schema";

export type NavItemKey = "book" | "history" | "adminBookings" | "adminFacilities" | "monitorSlots" | "reports";
export type NavItem = { key: NavItemKey; href: string; label: string };
export type NavGroup = { label: string; items: NavItem[] };

const BOOK: NavItem = { key: "book", href: "/book", label: "Pesan Lapangan" };
const HISTORY: NavItem = { key: "history", href: "/history", label: "Riwayat Saya" };
const ADMIN_BOOKINGS: NavItem = { key: "adminBookings", href: "/admin/bookings", label: "Kelola Booking" };
const ADMIN_FACILITIES: NavItem = { key: "adminFacilities", href: "/admin/facilities", label: "Fasilitas & Jadwal" };
const MONITOR_SLOTS: NavItem = { key: "monitorSlots", href: "/book", label: "Pantau Slot" };
const REPORTS: NavItem = { key: "reports", href: "/reports", label: "Laporan" };

/** Navigasi sidebar terkelompok sesuai peran (STYLE.md 5.1 & matriks RBAC PRD bagian 3). */
export function navGroupsForRole(role: UserRole): NavGroup[] {
  if (role === "Admin") {
    return [
      { label: "Administrasi", items: [ADMIN_BOOKINGS, ADMIN_FACILITIES, MONITOR_SLOTS] },
      { label: "Pelaporan", items: [REPORTS] },
    ];
  }
  if (role === "Facility Manager") {
    return [{ label: "Pelaporan", items: [REPORTS] }];
  }
  return [{ label: "Layanan Pengguna", items: [BOOK, HISTORY] }];
}

export function isNavItemActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Grup + item aktif untuk breadcrumb di top bar. */
export function findActiveNav(role: UserRole, pathname: string): { group: NavGroup; item: NavItem } | null {
  for (const group of navGroupsForRole(role)) {
    const item = group.items.find((i) => isNavItemActive(pathname, i.href));
    if (item) return { group, item };
  }
  return null;
}
