"use client";

import { useActionState, useState } from "react";
import { ArrowLeft, Fingerprint, ShieldCheck } from "lucide-react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { verifySecondFactorAction, type FormErrorState } from "@/app/login/actions";
import { PendingLabel } from "@/components/layout/PendingLabel";
import { FormError } from "./FormError";
import { useLoginBusy } from "./LoginBusyProvider";

type Props = {
  displayName: string;
  email: string;
  isNewAccount: boolean;
  demoOtp: string;
  onBack: () => void;
};

const initialState: FormErrorState = { status: "idle" };

function SubmitButton({
  method,
  disabled,
  idle,
  busy,
  icon,
  variant,
}: {
  method: "otp" | "passkey";
  disabled?: boolean;
  idle: string;
  busy: string;
  icon?: React.ReactNode;
  variant?: "default" | "outline";
}) {
  const { pending, data } = useFormStatus();
  const isThis = pending && data?.get("method") === method;
  return (
    <Button
      type="submit"
      name="method"
      value={method}
      variant={variant}
      size="lg"
      className={variant === "outline" ? "h-11 w-full text-base" : "h-11 w-full bg-brand text-base text-white hover:bg-brand-hover"}
      disabled={pending || disabled}
    >
      <PendingLabel pending={isThis} idle={idle} busy={busy} icon={icon} />
    </Button>
  );
}

/** Langkah verifikasi 2FA (OTP 6 digit) atau Passkey — keduanya simulasi (UC-01). */
export function TwoFactorStep({ displayName, email, isNewAccount, demoOtp, onBack }: Props) {
  const [state, formAction, pending] = useActionState(verifySecondFactorAction, initialState);
  const [code, setCode] = useState("");
  const { locked, onSubmit } = useLoginBusy("second-factor", pending);

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-sm font-medium text-ink">
          <ShieldCheck className="size-4 text-brand" strokeWidth={1.75} aria-hidden />
          Verifikasi dua langkah
        </div>
        <p className="text-sm text-ink-muted">
          Masuk sebagai <span className="font-medium text-ink">{displayName}</span>
          <span className="block [overflow-wrap:anywhere]">{email}</span>
        </p>
        {isNewAccount ? (
          <p className="text-xs text-ink-muted">
            Akun ini belum terdaftar. Setelah verifikasi berhasil, akun dibuat otomatis dengan peran Student dan
            BINUS ID baru (format BN00xxxxxxx) yang dapat dipakai untuk login berikutnya.
          </p>
        ) : null}
      </div>

      {state.status === "error" ? <FormError message={state.message} /> : null}

      <form action={formAction} onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="code">Kode verifikasi 6 digit</Label>
          <Input
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="••••••"
            className="h-11 bg-white text-center font-mono text-lg tracking-[0.4em] tabular-nums md:text-lg"
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            aria-invalid={state.status === "error" || undefined}
            readOnly={locked}
            autoFocus
          />
          <p className="text-xs text-ink-muted">
            Mode demo: gunakan kode simulasi <span className="font-mono font-medium text-ink">{demoOtp}</span>.
          </p>
        </div>

        <SubmitButton method="otp" disabled={locked} idle="Verifikasi Kode" busy="Memverifikasi…" />

        <div className="flex items-center gap-3 text-xs text-ink-muted">
          <span className="h-px flex-1 bg-line" />
          atau
          <span className="h-px flex-1 bg-line" />
        </div>

        <SubmitButton
          method="passkey"
          variant="outline"
          disabled={locked}
          idle="Verifikasi dengan Passkey (Simulasi)"
          busy="Memverifikasi Passkey…"
          icon={<Fingerprint strokeWidth={1.75} aria-hidden />}
        />
      </form>

      <button
        type="button"
        onClick={onBack}
        disabled={locked}
        className="inline-flex items-center gap-1.5 text-sm text-brand-secondary transition-colors duration-150 hover:text-brand disabled:cursor-not-allowed disabled:opacity-50"
      >
        <ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden />
        Gunakan akun lain
      </button>
    </div>
  );
}
