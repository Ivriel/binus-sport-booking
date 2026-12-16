"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { quickDemoLoginAction, type FormErrorState } from "@/app/login/actions";
import { cn } from "@/lib/utils";
import { QUICK_DEMO_ACCOUNTS } from "@/lib/validators";
import { FormError } from "./FormError";
import { useLoginBusy } from "./LoginBusyProvider";

const initialState: FormErrorState = { status: "idle" };

const SHORT_ROLE: Record<(typeof QUICK_DEMO_ACCOUNTS)[number]["role"], string> = {
  Student: "Student",
  Admin: "Admin",
  "Facility Manager": "Manager",
};

function AccountButton({
  userId,
  role,
  name,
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
      title={`${role} — ${name}`}
      className={cn(
        "flex min-h-14 min-w-0 flex-col items-start justify-center gap-0.5 rounded-lg border border-input bg-white px-2.5 py-2 text-left transition-colors duration-150 hover:border-brand/40 hover:bg-slate-50 disabled:cursor-not-allowed disabled:hover:border-input disabled:hover:bg-white",
        isThis ? "border-brand/50 disabled:hover:border-brand/50" : "disabled:opacity-60",
      )}
    >
      <span className="flex w-full items-center justify-between gap-1 text-xs font-semibold text-ink">
        <span className="truncate">
          <span className="sm:hidden">{SHORT_ROLE[role]}</span>
          <span className="hidden sm:inline">{role}</span>
        </span>
        {isThis ? <Loader2 className="size-3.5 shrink-0 animate-spin text-ink-muted" strokeWidth={1.75} aria-hidden /> : null}
      </span>
      <span className="w-full truncate text-[11px] text-ink-muted" aria-live="polite">
        {isThis ? "Memproses…" : name}
      </span>
    </button>
  );
}

/** Akses Cepat Demo: 1 klik berpindah peran saat presentasi (PRD bagian 3), grid 3 kolom ringkas. */
export function QuickRoleButtons() {
  const [state, formAction, pending] = useActionState(quickDemoLoginAction, initialState);
  const { locked, onSubmit } = useLoginBusy("quick-demo", pending);
  return (
    <div className="space-y-2">
      {state.status === "error" ? <FormError message={state.message} /> : null}
      <form action={formAction} onSubmit={onSubmit} className="grid grid-cols-3 gap-2">
        {QUICK_DEMO_ACCOUNTS.map((account) => (
          <AccountButton key={account.userId} {...account} locked={locked} />
        ))}
      </form>
    </div>
  );
}
