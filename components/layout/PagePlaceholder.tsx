import { formatDateTimeId } from "@/lib/time";
import type { Session } from "@/lib/auth";

type Props = {
  title: string;
  description: string;
  stage: string;
  session: Session;
};

/**
 * Kerangka halaman sementara Tahap 1: memastikan routing, role guard, dan sesi 24 jam
 * berfungsi. Isi fungsional dibangun pada tahap yang disebutkan.
 */
export function PagePlaceholder({ title, description, stage, session }: Props) {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">{title}</h1>
        <p className="text-sm text-ink-muted">{description}</p>
      </div>

      <section className="rounded-lg border border-line bg-white p-4 sm:p-5">
        <h2 className="text-base font-semibold text-ink">Sesi aktif</h2>
        <dl className="mt-3 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-ink-muted">Nama</dt>
            <dd className="font-medium text-ink">{session.user.name}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">Peran</dt>
            <dd className="font-medium text-ink">{session.user.role}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">BINUS ID / Email</dt>
            <dd className="break-all text-ink">
              <span className="font-mono text-[13px] tabular-nums">{session.user.binusId}</span> · {session.user.email}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">Sesi berlaku hingga</dt>
            <dd className="text-ink tabular-nums">{formatDateTimeId(session.expiresAt)}</dd>
          </div>
        </dl>
      </section>

      <p className="text-sm text-ink-muted">Modul halaman ini dibangun pada {stage}.</p>
    </div>
  );
}

export function PageFallback() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-7 w-48 rounded-md bg-line/70" />
      <div className="h-36 rounded-lg border border-line bg-white" />
    </div>
  );
}
