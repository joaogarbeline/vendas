import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatBRL, formatDate, formatPhone } from "@/lib/format";
import { InstallmentActions } from "@/components/fiado/InstallmentActions";

type Filter = "pendentes" | "atrasadas" | "pagas" | "todas";

const TABS: { value: Filter; label: string }[] = [
  { value: "pendentes", label: "Pendentes" },
  { value: "atrasadas", label: "Atrasadas" },
  { value: "pagas", label: "Pagas" },
  { value: "todas", label: "Todas" },
];

export default async function FiadoPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const { filter: rawFilter } = await searchParams;
  const filter: Filter = (["pendentes", "atrasadas", "pagas", "todas"] as const).includes(
    rawFilter as Filter
  )
    ? (rawFilter as Filter)
    : "pendentes";

  const user = await requireUser();

  const installments = await prisma.fiadoInstallment.findMany({
    where: { fiadoDebt: { sale: { userId: user.id } } },
    include: { fiadoDebt: true },
    orderBy: { dueDate: "asc" },
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const enriched = installments.map((i) => {
    const paid = i.paidAmount ?? 0;
    const remaining = Math.round((i.amount - paid) * 100) / 100;
    return {
      ...i,
      paid,
      remaining,
      overdue: i.status !== "PAGO" && i.dueDate < today,
    };
  });

  const naoPagas = enriched.filter((i) => i.status !== "PAGO");
  const totalPendente = naoPagas.reduce((s, i) => s + i.remaining, 0);
  const totalAtrasado = naoPagas.filter((i) => i.overdue).reduce((s, i) => s + i.remaining, 0);
  const totalRecebido = enriched.reduce((s, i) => s + i.paid, 0);

  const filtered = enriched.filter((i) => {
    if (filter === "pendentes") return i.status !== "PAGO";
    if (filter === "atrasadas") return i.overdue;
    if (filter === "pagas") return i.status === "PAGO";
    return true;
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-zinc-900">Fiado</h1>
          <p className="text-sm text-zinc-500">Controle de parcelas e cobrança</p>
        </div>
        <Link
          href="/vendas/nova"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500"
        >
          + Nova venda fiado
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="text-xs font-medium uppercase text-zinc-500">A receber</p>
          <p className="mt-1 text-xl font-semibold text-zinc-900">{formatBRL(totalPendente)}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="text-xs font-medium uppercase text-zinc-500">Atrasado</p>
          <p className="mt-1 text-xl font-semibold text-red-600">{formatBRL(totalAtrasado)}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="text-xs font-medium uppercase text-zinc-500">Recebido</p>
          <p className="mt-1 text-xl font-semibold text-emerald-600">{formatBRL(totalRecebido)}</p>
        </div>
      </div>

      <div className="flex gap-1 border-b border-zinc-200">
        {TABS.map((tab) => (
          <Link
            key={tab.value}
            href={`/fiado?filter=${tab.value}`}
            className={`rounded-t-md px-3 py-2 text-sm font-medium ${
              filter === tab.value
                ? "border-b-2 border-indigo-600 text-indigo-600"
                : "text-zinc-500 hover:text-zinc-700"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-4 py-3">Telefone</th>
              <th className="px-4 py-3">Parcela</th>
              <th className="px-4 py-3">Vencimento</th>
              <th className="px-4 py-3 text-right">Falta pagar</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {filtered.map((i) => (
              <tr key={i.id} className="hover:bg-zinc-50">
                <td className="px-4 py-3 font-medium text-zinc-900">{i.fiadoDebt.customerName}</td>
                <td className="px-4 py-3">
                  <a
                    href={`tel:${i.fiadoDebt.customerPhone.replace(/\D/g, "")}`}
                    className="text-indigo-600 hover:text-indigo-500"
                  >
                    {formatPhone(i.fiadoDebt.customerPhone)}
                  </a>
                </td>
                <td className="px-4 py-3 text-zinc-600">
                  {i.number}/{i.fiadoDebt.installmentsCount}
                </td>
                <td className="px-4 py-3 text-zinc-600">{formatDate(i.dueDate)}</td>
                <td className="px-4 py-3 text-right">
                  <div className="font-medium text-zinc-900">{formatBRL(i.remaining)}</div>
                  {i.paid > 0 && i.status !== "PAGO" && (
                    <div className="text-xs text-zinc-400">
                      {formatBRL(i.paid)} pago de {formatBRL(i.amount)}
                    </div>
                  )}
                </td>
                <td className="px-4 py-3">
                  {i.status === "PAGO" ? (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                      Pago
                    </span>
                  ) : i.overdue ? (
                    <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">
                      Atrasado
                    </span>
                  ) : i.status === "PARCIAL" ? (
                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                      Parcial
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                      Pendente
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <InstallmentActions installmentId={i.id} status={i.status} remaining={i.remaining} />
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-sm text-zinc-400">
                  Nenhuma parcela nesta categoria.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
