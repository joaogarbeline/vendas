"use client";

import { useTransition } from "react";
import { markInstallmentPaidAction, markInstallmentPendingAction } from "@/lib/actions/fiado";

export function InstallmentActions({ installmentId, paid }: { installmentId: string; paid: boolean }) {
  const [pending, startTransition] = useTransition();

  if (paid) {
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

  return (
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
  );
}
