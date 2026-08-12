"use client";

import { useActionState, useState, useTransition } from "react";
import {
  markInstallmentPaidAction,
  markInstallmentPendingAction,
  registerPartialPaymentAction,
} from "@/lib/actions/fiado";

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function InstallmentActions({
  installmentId,
  status,
  remaining,
}: {
  installmentId: string;
  status: "PENDENTE" | "PARCIAL" | "PAGO";
  remaining: number;
}) {
  const [showForm, setShowForm] = useState(false);
  const [pending, startTransition] = useTransition();
  const partialAction = registerPartialPaymentAction.bind(null, installmentId);
  const [state, formAction, formPending] = useActionState(partialAction, undefined);

  if (status === "PAGO") {
    return (
      <button
        onClick={() =>
          startTransition(() => {
            void markInstallmentPendingAction(installmentId);
          })
        }
        disabled={pending}
        className="text-xs font-medium text-zinc-400 hover:text-zinc-600 disabled:opacity-60"
      >
        Desfazer
      </button>
    );
  }

  if (showForm) {
    return (
      <form action={formAction} className="flex flex-col items-end gap-1">
        <div className="flex items-center gap-1">
          <input
            name="amount"
            type="number"
            step="0.01"
            min="0.01"
            max={remaining}
            placeholder={remaining.toFixed(2)}
            autoFocus
            required
            className="w-20 rounded border border-zinc-300 px-1.5 py-1 text-xs focus:border-indigo-500 focus:outline-none"
          />
          <input
            name="paidAt"
            type="date"
            defaultValue={todayISO()}
            className="rounded border border-zinc-300 px-1.5 py-1 text-xs focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={formPending}
            className="rounded bg-emerald-600 px-2 py-1 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
          >
            OK
          </button>
          <button
            type="button"
            onClick={() => setShowForm(false)}
            className="px-1 text-xs text-zinc-400 hover:text-zinc-600"
          >
            ×
          </button>
        </div>
        {state?.error && <p className="text-xs text-red-600">{state.error}</p>}
      </form>
    );
  }

  return (
    <div className="flex items-center justify-end gap-2">
      {status === "PARCIAL" && (
        <button
          onClick={() =>
            startTransition(() => {
              void markInstallmentPendingAction(installmentId);
            })
          }
          disabled={pending}
          className="text-xs font-medium text-zinc-400 hover:text-zinc-600 disabled:opacity-60"
        >
          Desfazer
        </button>
      )}
      <button
        type="button"
        onClick={() => setShowForm(true)}
        className="rounded-md border border-zinc-300 px-2 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-50"
      >
        Pagamento parcial
      </button>
      <button
        onClick={() =>
          startTransition(() => {
            void markInstallmentPaidAction(installmentId);
          })
        }
        disabled={pending}
        className="rounded-md bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
      >
        {pending ? "..." : "Marcar como pago"}
      </button>
    </div>
  );
}
