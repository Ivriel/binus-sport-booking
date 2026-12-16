import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Clock3, LayoutGrid, ShieldCheck, type LucideIcon } from "lucide-react";
import { LoginBusyProvider } from "@/components/auth/LoginBusyProvider";
import { QuickRoleButtons } from "@/components/auth/QuickRoleButtons";
import { SimulatedSsoForm } from "@/components/auth/SimulatedSsoForm";
import { BinusLogo } from "@/components/layout/BrandMark";
import { getSession, roleHomePath } from "@/lib/auth";
import { DEMO_OTP_CODE, MAX_ACTIVE_SESSIONS, countActiveSessions } from "@/lib/services/auth.service";

export const metadata: Metadata = { title: "Masuk" };

const FACTS: { icon: LucideIcon; title: string; detail: string }[] = [
  {
    icon: LayoutGrid,
    title: "4 lapangan olahraga",
    detail: "Basketball, Futsal, Volleyball, dan Badminton Court",
  },
  {
    icon: Clock3,
    title: "06:00–19:00 WIB",
    detail: "Reservasi per slot tepat 1 jam, status real-time",
  },
  {
    icon: ShieldCheck,
    title: "Microsoft SSO + 2FA / Passkey",
    detail: "Sesi login aman berlaku 24 jam",
  },
];

/** Pengguna yang sesinya masih sah langsung diarahkan ke dashboard perannya. */
async function SignedInRedirect(): Promise<null> {
  const session = await getSession();
  if (session) redirect(roleHomePath(session.user.role));
  return null;
}

async function LoginNotice({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { reason } = await searchParams;
  if (reason === "expired") {
    return (
      <p role="status" className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2.5 text-sm text-[#92400E]">
        Sesi login 24 jam Anda telah berakhir. Silakan masuk kembali.
      </p>
    );
  }
  if (reason === "logout") {
    return (
      <p role="status" className="rounded-lg border border-line bg-slate-50 px-3 py-2.5 text-sm text-ink-muted">
        Anda telah keluar dari BINUS Sports.
      </p>
    );
  }
  return null;
}

/** Indikator kapasitas sesi aktif (NFR Performance: < 300 pengguna aktif). */
async function ActiveSessions() {
  await connection(); // selalu dihitung saat request, tidak pernah dibekukan di static shell
  const active = await countActiveSessions();
  return (
    <>
      {active} / {MAX_ACTIVE_SESSIONS}
    </>
  );
}

function ActiveSessionsLine({ tone }: { tone: "light" | "dark" }) {
  return (
    <span className={tone === "light" ? "text-white/70" : "text-ink-muted"}>
      Sesi aktif:{" "}
      <span className={`font-medium tabular-nums ${tone === "light" ? "text-white" : "text-ink"}`}>
        <Suspense fallback={<>– / {MAX_ACTIVE_SESSIONS}</>}>
          <ActiveSessions />
        </Suspense>
      </span>
    </span>
  );
}

/** Pola garis grid geometris sangat halus di atas navy solid (bukan gradien warna). */
const GRID_PATTERN =
  "[background-image:linear-gradient(to_right,rgb(255_255_255/0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.06)_1px,transparent_1px)] [background-size:44px_44px]";

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="grid min-h-dvh flex-1 lg:grid-cols-2">
      <Suspense fallback={null}>
        <SignedInRedirect />
      </Suspense>

      {/* Panel kiri institusional (desktop) */}
      <aside className="relative hidden overflow-hidden bg-brand text-white lg:flex lg:justify-center lg:px-10 lg:py-8 xl:px-16 xl:py-10">
        <div aria-hidden className={`pointer-events-none absolute inset-0 ${GRID_PATTERN}`} />

        {/* Konten terpusat max-w-lg: seimbang di proyektor 1280–1366px maupun monitor 1920px. */}
        <div className="relative flex w-full max-w-lg flex-col justify-between gap-8">
          <div className="relative">
            <div className="inline-flex rounded-xl bg-white px-4 py-3">
              <BinusLogo className="h-14" priority />
            </div>
          </div>

          <div className="relative space-y-6 xl:space-y-7">
            <div className="space-y-2">
              <p className="text-3xl leading-tight font-semibold tracking-tight xl:text-[34px]">
                BINUS Sports Facility Booking System
              </p>
              <p className="text-base text-white/70">Sports and Multipurpose Hall — BINUS @Malang</p>
            </div>
            <div className="h-px bg-white/15" />
            <ul className="space-y-5">
              {FACTS.map(({ icon: Icon, title, detail }) => (
                <li key={title} className="flex items-start gap-3.5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5">
                    <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden />
                  </span>
                  <span>
                    <span className="block text-sm font-medium">{title}</span>
                    <span className="block text-sm text-white/65">{detail}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative flex items-center justify-between gap-4 border-t border-white/15 pt-5 text-sm">
            <ActiveSessionsLine tone="light" />
            <span className="text-white/55">Prototipe: SSO, 2FA &amp; Passkey disimulasikan</span>
          </div>
        </div>
      </aside>

      {/* Panel kanan: form */}
      <section className="flex min-h-dvh flex-col bg-white lg:min-h-0">
        <div className="flex items-center gap-3 border-b border-line px-5 py-3 lg:hidden">
          <BinusLogo className="h-8" priority />
          <span className="h-8 w-px bg-line" aria-hidden />
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-semibold text-brand">BINUS Sports Facility Booking</span>
            <span className="block truncate text-xs text-ink-muted">Sports and Multipurpose Hall — @Malang</span>
          </span>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 py-6 sm:px-8">
          <div className="w-full max-w-[440px] space-y-5">
            <Suspense fallback={null}>
              <LoginNotice searchParams={searchParams} />
            </Suspense>

            <div className="space-y-1">
              <h1 className="text-2xl font-semibold tracking-tight text-ink">Masuk ke portal</h1>
              <p className="text-sm text-ink-muted">Gunakan akun Microsoft BINUS Anda untuk melanjutkan.</p>
            </div>

            {/* Kunci bersama: SSO/2FA dan 3 akun demo tidak bisa diproses bersamaan. */}
            <LoginBusyProvider>
              <SimulatedSsoForm demoOtp={DEMO_OTP_CODE} />

              <div className="space-y-3">
                <div className="flex items-center gap-3 text-xs text-ink-muted">
                  <span className="h-px flex-1 bg-line" />
                  Akses cepat demo
                  <span className="h-px flex-1 bg-line" />
                </div>
                <QuickRoleButtons />
              </div>
            </LoginBusyProvider>
          </div>
        </div>

        <div className="flex flex-col items-center gap-1 border-t border-line px-5 py-3 text-xs lg:hidden">
          <ActiveSessionsLine tone="dark" />
          <span className="text-ink-muted">Prototipe: SSO, 2FA &amp; Passkey disimulasikan</span>
        </div>
      </section>
    </main>
  );
}
