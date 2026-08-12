"use client";

import { useTransition } from "react";
import { resetUserPasswordAction } from "@/lib/actions/users";

export function ResetPasswordButton({ userId, email }: { userId: string; email: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      onClick={() => {
        if (
          confirm(
            `Resetar a senha de ${email}? Na próxima vez que entrar, vai precisar definir uma nova senha (como no 1º acesso).`
          )
        ) {
          startTransition(() => {
            void resetUserPasswordAction(userId);
          });
        }
      }}
      disabled={pending}
      className="text-xs font-medium text-amber-600 hover:text-amber-500 disabled:opacity-60"
    >
      Resetar senha
    </button>
  );
}
