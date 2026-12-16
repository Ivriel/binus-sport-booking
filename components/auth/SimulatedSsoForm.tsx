"use client";

import { useActionState, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cancelSsoAction, startSsoAction, type IdentityState } from "@/app/login/actions";
import { CaptchaWidget } from "./CaptchaWidget";
import { FormError } from "./FormError";
import { TwoFactorStep } from "./TwoFactorStep";

const initialState: IdentityState = { status: "idle" };

/**
 * Simulated Microsoft SSO (UC-01):
 * langkah 1 = BINUS ID / email + CAPTCHA, langkah 2 = 2FA / Passkey.
 */
export function SimulatedSsoForm({ demoOtp }: { demoOtp: string }) {
  const [state, formAction, pending] = useActionState(startSsoAction, initialState);
  const [identifier, setIdentifier] = useState("");
  const [dismissed, setDismissed] = useState<IdentityState | null>(null);

  if (state.status === "challenge" && state !== dismissed) {
    return (
      <TwoFactorStep
        displayName={state.displayName}
        email={state.email}
        isNewAccount={state.isNewAccount}
        demoOtp={demoOtp}
        onBack={() => {
          setDismissed(state);
          void cancelSsoAction();
        }}
      />
    );
  }

  const error = state.status === "error" ? state : null;

  return (
    <form action={formAction} className="space-y-4">
      {error ? <FormError message={error.message} /> : null}

      <div className="space-y-1.5">
        <Label htmlFor="identifier">BINUS ID atau email Microsoft kampus</Label>
        <Input
          id="identifier"
          name="identifier"
          autoComplete="username"
          placeholder="3002783704 atau nama@binus.ac.id"
          className="h-10 bg-white"
          value={identifier}
          onChange={(event) => setIdentifier(event.target.value)}
          aria-invalid={error?.field === "identifier" || undefined}
          disabled={pending}
        />
      </div>

      {/* Soal baru setiap kali percobaan gagal atau pengguna kembali dari langkah 2FA. */}
      <CaptchaWidget refreshKey={dismissed ?? state} invalid={error?.field === "captchaAnswer"} disabled={pending} />

      <Button type="submit" size="lg" className="h-10 w-full bg-brand text-white hover:bg-brand-hover" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" strokeWidth={1.75} aria-hidden /> : null}
        Masuk dengan Akun Microsoft
      </Button>
    </form>
  );
}
