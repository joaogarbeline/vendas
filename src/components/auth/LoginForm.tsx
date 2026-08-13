"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { checkEmailAction, loginAction, requestPasswordResetAction } from "@/lib/actions/auth";

export function LoginForm() {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "password">("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleForgotPassword() {
    setError(null);
    startTransition(async () => {
      await requestPasswordResetAction(email);
      setResetSent(true);
    });
  }

  function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await checkEmailAction(email);
      if (result.status === "invalid") {
        setError("Digite um e-mail válido.");
      } else if (result.status === "not_found") {
        setError("Usuário não encontrado. Fale com o administrador.");
      } else if (result.status === "needs_password") {
        router.push(`/set-password?email=${encodeURIComponent(email.trim().toLowerCase())}`);
      } else {
        setStep("password");
      }
    });
  }

  function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await loginAction(email, password);
      if (result?.error) {
        setError(result.error);
      }
    });
  }

  if (step === "password") {
    return (
      <form onSubmit={handlePasswordSubmit} className="flex flex-col gap-4">
        <div>
          <label className="block text-sm font-medium text-zinc-700">E-mail</label>
          <div className="mt-1 flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-600">
            <span>{email}</span>
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setPassword("");
                setError(null);
              }}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-500"
            >
              trocar
            </button>
          </div>
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-zinc-700">
            Senha
          </label>
          <input
            id="password"
            type="password"
            autoFocus
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-60"
        >
          {pending ? "Entrando..." : "Entrar"}
        </button>
        {resetSent ? (
          <p className="text-center text-xs text-emerald-600">
            Se {email} tiver uma conta, enviamos um link para redefinir a senha. Confira sua caixa de entrada.
          </p>
        ) : (
          <button
            type="button"
            onClick={handleForgotPassword}
            disabled={pending}
            className="text-center text-xs font-medium text-indigo-600 hover:text-indigo-500 disabled:opacity-60"
          >
            Esqueci minha senha
          </button>
        )}
      </form>
    );
  }

  return (
    <form onSubmit={handleEmailSubmit} className="flex flex-col gap-4">
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-zinc-700">
          E-mail
        </label>
        <input
          id="email"
          type="email"
          autoFocus
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          placeholder="voce@email.com"
        />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-60"
      >
        {pending ? "Verificando..." : "Continuar"}
      </button>
    </form>
  );
}
