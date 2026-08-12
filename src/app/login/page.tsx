import { LoginForm } from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <h1 className="text-xl font-semibold text-zinc-900">Controle Financeiro</h1>
          <p className="mt-1 text-sm text-zinc-500">Entre com o seu e-mail para continuar</p>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
