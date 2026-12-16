import { Separator } from "@/components/ui/separator";
import { requireSession } from "@/lib/auth";
import { formatDateId, formatDateShortId, todayInJakarta } from "@/lib/time";
import { SidebarBrand } from "./BrandMark";
import { FirstLoginNotice } from "./FirstLoginNotice";
import { PortalTopBar, PortalTopBarFallback } from "./PortalTopBar";
import { SidebarContent } from "./SidebarContent";

const ASIDE_CLASS =
  "fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white md:flex print:hidden";

/**
 * Bingkai portal yang bergantung pada sesi (request-time): sidebar kiri desktop (fixed)
 * + top utility bar. Dibungkus <Suspense> di layout agar konten halaman tidak tertahan.
 */
export async function PortalChrome() {
  const session = await requireSession();
  const user = {
    userId: session.user.userId,
    binusId: session.user.binusId,
    name: session.user.name,
    email: session.user.email,
    role: session.user.role,
  };
  const expiresAtMs = session.expiresAt.getTime();
  const today = todayInJakarta();

  return (
    <>
      <aside className={ASIDE_CLASS}>
        <SidebarContent user={user} expiresAtMs={expiresAtMs} />
      </aside>
      <PortalTopBar
        user={user}
        expiresAtMs={expiresAtMs}
        todayLabel={formatDateId(today)}
        todayShort={formatDateShortId(today)}
      />
      <FirstLoginNotice userId={user.userId} binusId={user.binusId} />
    </>
  );
}

export function PortalChromeFallback() {
  return (
    <>
      <aside className={ASIDE_CLASS} aria-busy="true">
        <div className="flex h-14 shrink-0 items-center px-5">
          <SidebarBrand />
        </div>
        <Separator />
      </aside>
      <PortalTopBarFallback />
    </>
  );
}
