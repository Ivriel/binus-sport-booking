"use client";

import { useActionState, useState } from "react";
import { ArrowLeft, Fingerprint, Loader2, ShieldCheck } from "lucide-react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { verifySecondFactorAction, type FormErrorState } from "@/app/login/actions";
import { FormError } from "./FormError";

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
  children,
  variant,
}: {
  method: "otp" | "passkey";
  disabled?: boolean;
  children: React.ReactNode;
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
      className={variant === "outline" ? "h-10 w-full" : "h-10 w-full bg-brand text-white hover:bg-brand-hover"}
      disabled={pending || disabled}
    >
      {isThis ? <Loader2 className="animate-spin" strokeWidth={1.75} aria-hidden /> : null}
      {children}
    </Button>
  );
}

/** Langkah verifikasi 2FA (OTP 6 digit) atau Passkey — keduanya simulasi (UC-01). */
export function TwoFactorStep({ displayName, email, isNewAccount, demoOtp, onBack }: Props) {
  const [state, formAction] = useActionState(verifySecondFactorAction, initialState);
  const [code, setCode] = useState("");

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
            Akun ini belum terdaftar. Setelah verifikasi berhasil, akun dibuat otomatis dengan peran Student.
          </p>
        ) : null}
      </div>

      {state.status === "error" ? <FormError message={state.message} /> : null}

      <form action={formAction} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="code">Kode verifikasi 6 digit</Label>
          <Input
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="••••••"
            className="h-10 bg-white text-center font-mono text-lg tracking-[0.4em] tabular-nums"
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            aria-invalid={state.status === "error" || undefined}
            autoFocus
          />
          <p className="text-xs text-ink-muted">
            Mode demo: gunakan kode simulasi <span className="font-mono font-medium text-ink">{demoOtp}</span>.
          </p>
        </div>

        <SubmitButton method="otp">
          Verifikasi Kode
        </SubmitButton>

        <div className="flex items-center gap-3 text-xs text-ink-muted">
          <span className="h-px flex-1 bg-line" />
          atau
          <span className="h-px flex-1 bg-line" />
        </div>

        <SubmitButton method="passkey" variant="outline">
          <Fingerprint strokeWidth={1.75} aria-hidden />
          Verifikasi dengan Passkey (Simulasi)
        </SubmitButton>
      </form>

      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm text-brand-secondary transition-colors duration-150 hover:text-brand"
      >
        <ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden />
        Gunakan akun lain
      </button>
    </div>
  );
}
