"use client";

import { useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { newCaptchaAction } from "@/app/login/actions";
import type { CaptchaChallenge } from "@/lib/services/auth.service";

type Props = {
  /** Ganti nilai ini untuk memaksa soal CAPTCHA baru (mis. setelah percobaan gagal). */
  refreshKey: unknown;
  invalid?: boolean;
  disabled?: boolean;
};

type Loaded = { refreshKey: unknown; manual: number; challenge: CaptchaChallenge | null };

/**
 * CAPTCHA matematika sederhana. Soal & token bertanda tangan dibuat di server;
 * jawaban dicek ulang di server (startSsoAction) — klien tidak pernah tahu jawabannya.
 * Selama soal baru dimuat, soal lama disembunyikan agar jawaban tidak tertukar.
 */
export function CaptchaWidget({ refreshKey, invalid, disabled }: Props) {
  const [manual, setManual] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  // Jawaban terikat ke token soal; soal baru otomatis mengosongkan jawaban.
  const [answer, setAnswer] = useState({ token: "", value: "" });
  // Kunci sinkron anti spam klik "Ganti soal": dilepas setelah soal baru (atau error) diterima.
  const refreshingRef = useRef(true);

  useEffect(() => {
    let active = true;
    refreshingRef.current = true;
    newCaptchaAction()
      .then((challenge) => {
        if (active) setLoaded({ refreshKey, manual, challenge });
      })
      .catch(() => {
        // challenge null = gagal memuat; tombol ganti soal kembali aktif agar bisa dicoba lagi.
        if (active) setLoaded({ refreshKey, manual, challenge: null });
      })
      .finally(() => {
        if (active) refreshingRef.current = false;
      });
    return () => {
      active = false;
    };
  }, [refreshKey, manual]);

  const current = loaded && loaded.refreshKey === refreshKey && loaded.manual === manual ? loaded : null;
  const challenge = current?.challenge ?? null;
  const refreshing = current === null;

  function requestNewChallenge() {
    if (refreshingRef.current) return;
    refreshingRef.current = true;
    setManual((n) => n + 1);
  }
  const value = challenge && answer.token === challenge.token ? answer.value : "";

  return (
    <div className="space-y-1.5">
      <Label htmlFor="captchaAnswer">Verifikasi CAPTCHA</Label>
      <div className="flex items-center gap-2">
        <div
          className="flex h-9 min-w-28 items-center justify-center rounded-lg border border-input bg-slate-50 px-3 font-mono text-sm tabular-nums text-ink select-none"
          aria-live="polite"
          data-ready={challenge ? "true" : "false"}
        >
          {challenge ? `${challenge.question} = ?` : refreshing ? "Memuat…" : "Gagal memuat"}
        </div>
        <Input
          id="captchaAnswer"
          name="captchaAnswer"
          inputMode="numeric"
          autoComplete="off"
          placeholder="Jawaban"
          className="h-9 w-28 bg-white tabular-nums"
          value={value}
          onChange={(event) =>
            challenge &&
            setAnswer({ token: challenge.token, value: event.target.value.replace(/[^\d-]/g, "").slice(0, 4) })
          }
          aria-invalid={invalid || undefined}
          disabled={disabled || !challenge}
        />
        <button
          type="button"
          onClick={requestNewChallenge}
          className="inline-flex size-9 items-center justify-center rounded-lg border border-input bg-white text-ink-muted transition-colors duration-150 hover:bg-canvas hover:text-ink disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-white"
          aria-label={refreshing ? "Memuat soal CAPTCHA baru" : "Ganti soal CAPTCHA"}
          aria-busy={refreshing || undefined}
          disabled={disabled || refreshing}
        >
          <RefreshCw className={cn("size-4", refreshing && "animate-spin")} strokeWidth={1.75} aria-hidden />
        </button>
      </div>
      <input type="hidden" name="captchaToken" value={challenge?.token ?? ""} />
    </div>
  );
}
