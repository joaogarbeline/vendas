"use client";

import { useActionState, useRef, useEffect } from "react";
import { createUserAction } from "@/lib/actions/users";

export function NewUserForm() {
  const [state, formAction, pending] = useActionState(createUserAction, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state && !state.error) {
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex-1">
        <label htmlFor="email" className="block text-xs font-medium text-zinc-600">
          E-mail do novo usuário
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          placeholder="funcionario@email.com"
          className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
      </div>
      <div className="w-40">
        <label htmlFor="role" className="block text-xs font-medium text-zinc-600">
          Papel
        </label>
        <select
          id="role"
          name="role"
          defaultValue="USER"
          className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        >
          <option value="USER">Usuário</option>
          <option value="ADMIN">Admin</option>
        </select>
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-60"
      >
        {pending ? "Adicionando..." : "Adicionar usuário"}
      </button>
      {state?.error && <p className="text-sm text-red-600 sm:ml-2">{state.error}</p>}
    </form>
  );
}
