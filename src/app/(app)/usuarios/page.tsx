import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { NewUserForm } from "@/components/users/NewUserForm";
import { ToggleUserActiveButton } from "@/components/users/ToggleUserActiveButton";
import { ResetPasswordButton } from "@/components/users/ResetPasswordButton";

export default async function UsuariosPage() {
  const currentUser = await requireUser();
  if (currentUser.role !== "ADMIN") {
    redirect("/dashboard");
  }

  const users = await prisma.user.findMany({ orderBy: { createdAt: "asc" } });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-lg font-semibold text-zinc-900">Usuários</h1>
        <p className="text-sm text-zinc-500">
          Cada usuário tem seu próprio catálogo de produtos, vendas e fiado, separado dos demais.
        </p>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold text-zinc-900">Adicionar usuário</h2>
        <NewUserForm />
        <p className="mt-3 text-xs text-zinc-400">
          O usuário define a própria senha no primeiro login, usando o e-mail cadastrado aqui.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-4 py-3">E-mail</th>
              <th className="px-4 py-3">Papel</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Desde</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-zinc-50">
                <td className="px-4 py-3 font-medium text-zinc-900">
                  {u.email}
                  {u.id === currentUser.id && <span className="ml-2 text-xs text-zinc-400">(você)</span>}
                </td>
                <td className="px-4 py-3 text-zinc-600">{u.role === "ADMIN" ? "Admin" : "Usuário"}</td>
                <td className="px-4 py-3">
                  {u.active ? (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                      Ativo
                    </span>
                  ) : (
                    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-500">
                      Inativo
                    </span>
                  )}
                  {u.active && !u.passwordHash && (
                    <span className="ml-2 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                      Aguardando 1º login
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-zinc-600">{formatDate(u.createdAt)}</td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-3">
                    {u.passwordHash && <ResetPasswordButton userId={u.id} email={u.email} />}
                    {u.id !== currentUser.id && <ToggleUserActiveButton userId={u.id} active={u.active} />}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
