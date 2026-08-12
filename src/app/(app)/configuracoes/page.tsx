import { requireUser } from "@/lib/auth";
import { ChangePasswordForm } from "@/components/settings/ChangePasswordForm";

export default async function ConfiguracoesPage() {
  const user = await requireUser();

  return (
    <div className="mx-auto flex max-w-lg flex-col gap-6">
      <div>
        <h1 className="text-lg font-semibold text-zinc-900">Configurações</h1>
        <p className="text-sm text-zinc-500">{user.email}</p>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-6">
        <h2 className="mb-4 text-sm font-semibold text-zinc-900">Trocar senha</h2>
        <ChangePasswordForm />
      </div>
    </div>
  );
}
