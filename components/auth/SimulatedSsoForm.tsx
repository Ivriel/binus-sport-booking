"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  cancelSsoAction,
  startSsoAction,
  type IdentityState,
} from "@/app/login/actions";
import { PendingLabel } from "@/components/layout/PendingLabel";
import { CaptchaWidget } from "./CaptchaWidget";
import { FormError } from "./FormError";
import { useLoginBusy } from "./LoginBusyProvider";
import { TwoFactorStep } from "./TwoFactorStep";

const initialState: IdentityState = { status: "idle" };

/**
 * Simulated Microsoft SSO (UC-01):
 * langkah 1 = BINUS ID / email + CAPTCHA, langkah 2 = 2FA / Passkey.
 */
export function SimulatedSsoForm({ demoOtp }: { demoOtp: string }) {
  const [state, formAction, pending] = useActionState(
    startSsoAction,
    initialState,
  );
  const [identifier, setIdentifier] = useState("");
  const [dismissed, setDismissed] = useState<IdentityState | null>(null);
  const { locked, onSubmit } = useLoginBusy("sso", pending);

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
    <form action={formAction} onSubmit={onSubmit} className="space-y-4">
      {error ? <FormError message={error.message} /> : null}

      <div className="space-y-1.5">
        <Label htmlFor="identifier" className="text-sm">
          BINUS ID atau email Microsoft kampus
        </Label>
        <Input
          id="identifier"
          name="identifier"
          autoComplete="username"
          placeholder="BN001234567 atau nama@binus.ac.id"
          className="h-11 bg-white text-base md:text-base"
          value={identifier}
          onChange={(event) => setIdentifier(event.target.value)}
          aria-invalid={error?.field === "identifier" || undefined}
          aria-describedby="identifier-hint"
          disabled={locked}
        />
        <p id="identifier-hint" className="text-xs text-ink-muted">
          BINUS ID 11 karakter (BN + 9 digit). Login pertama kali? Gunakan email @binus.ac.id.
        </p>
      </div>

      {/* Soal baru setiap kali percobaan gagal atau pengguna kembali dari langkah 2FA. */}
      <CaptchaWidget
        refreshKey={dismissed ?? state}
        invalid={error?.field === "captchaAnswer"}
        disabled={locked}
      />

      <Button
        type="submit"
        size="lg"
        className="h-11 w-full bg-brand text-base text-white hover:bg-brand-hover"
        disabled={locked}
      >
        <PendingLabel pending={pending} idle="Masuk dengan Akun Microsoft" busy="Memproses…" />
      </Button>
    </form>
  );
}
