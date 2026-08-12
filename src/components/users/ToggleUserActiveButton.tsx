"use client";

import { useTransition } from "react";
import { setUserActiveAction } from "@/lib/actions/users";

export function ToggleUserActiveButton({ userId, active }: { userId: string; active: boolean }) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      onClick={() =>
        startTransition(() => {
          void setUserActiveAction(userId, !active);
        })
      }
      disabled={pending}
      className={`text-xs font-medium disabled:opacity-60 ${
        active ? "text-red-600 hover:text-red-500" : "text-emerald-600 hover:text-emerald-500"
      }`}
    >
      {active ? "Desativar" : "Reativar"}
    </button>
  );
}
