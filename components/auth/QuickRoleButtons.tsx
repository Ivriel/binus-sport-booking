"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { ChevronRight, Loader2 } from "lucide-react";
import { quickDemoLoginAction, type FormErrorState } from "@/app/login/actions";
import { cn } from "@/lib/utils";
import { QUICK_DEMO_ACCOUNTS } from "@/lib/validators";
import { FormError } from "./FormError";
import { useLoginBusy } from "./LoginBusyProvider";

const initialState: FormErrorState = { status: "idle" };

function AccountButton({
  userId,
  role,
  name,
  binusId,
  locked,
}: (typeof QUICK_DEMO_ACCOUNTS)[number] & { locked: boolean }) {
  const { pending, data } = useFormStatus();
  const isThis = pending && data?.get("userId") === userId;
  return (
    <button
      type="submit"
      name="userId"
      value={userId}
      disabled={pending || locked}
      aria-busy={isThis || undefined}
      aria-label={`Masuk sebagai ${role}: ${name}, BINUS ID ${binusId}`}
      className={cn(
        "group flex w-full items-center gap-3 rounded-lg border border-input bg-white px-3.5 py-2 text-left transition-colors duration-150 hover:border-brand/40 hover:bg-slate-50 disabled:cursor-not-allowed disabled:hover:border-input disabled:hover:bg-white",
        isThis ? "border-brand/50 disabled:hover:border-brand/50" : "disabled:opacity-60",
      )}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold text-brand">{role}</span>
        <span className="block text-sm font-medium [overflow-wrap:anywhere] text-ink" aria-live="polite">
          {isThis ? "Memproses…" : name}
        </span>
      </span>
      <span className="shrink-0 font-mono text-[13px] font-medium text-ink tabular-nums">{binusId}</span>
      {isThis ? (
        <Loader2 className="size-4 shrink-0 animate-spin text-ink-muted" strokeWidth={1.75} aria-hidden />
      ) : (
        <ChevronRight
          className="size-4 shrink-0 text-ink-muted transition-colors duration-150 group-hover:text-brand"
          strokeWidth={1.75}
          aria-hidden
        />
      )}
    </button>
  );
}

/**
 * Akses Cepat Demo: 1 klik berpindah peran saat presentasi (PRD bagian 3).
 * Daftar vertikal 1 kolom: peran, nama lengkap, dan BINUS ID tampil utuh (tanpa elipsis).
 */
export function QuickRoleButtons() {
  const [state, formAction, pending] = useActionState(quickDemoLoginAction, initialState);
  const { locked, onSubmit } = useLoginBusy("quick-demo", pending);
  return (
    <div className="space-y-2">
      {state.status === "error" ? <FormError message={state.message} /> : null}
      <form action={formAction} onSubmit={onSubmit} className="flex flex-col gap-1.5">
        {QUICK_DEMO_ACCOUNTS.map((account) => (
          <AccountButton key={account.userId} {...account} locked={locked} />
        ))}
      </form>
    </div>
  );
}
