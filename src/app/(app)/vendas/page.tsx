import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatBRL, formatDateTime } from "@/lib/format";
import { PaymentBadge } from "@/components/sales/PaymentBadge";

export default async function VendasPage() {
  const user = await requireUser();
  const sales = await prisma.sale.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { items: true },
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-zinc-900">Vendas</h1>
          <p className="text-sm text-zinc-500">Últimas {sales.length} vendas</p>
        </div>
        <Link
          href="/vendas/nova"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500"
        >
          + Nova venda
        </Link>
      </div>

      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-4 py-3">Data</th>
              <th className="px-4 py-3">Itens</th>
              <th className="px-4 py-3">Pagamento</th>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-4 py-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {sales.map((sale) => (
              <tr key={sale.id} className="hover:bg-zinc-50">
                <td className="px-4 py-3 text-zinc-600">{formatDateTime(sale.createdAt)}</td>
                <td className="px-4 py-3 text-zinc-600">
                  {sale.items.reduce((s, i) => s + i.qty, 0)} un. ({sale.items.length} produto(s))
                </td>
                <td className="px-4 py-3">
                  <PaymentBadge method={sale.paymentMethod} />
                </td>
                <td className="px-4 py-3 text-zinc-600">{sale.customerName ?? "—"}</td>
                <td className="px-4 py-3 text-right font-medium text-zinc-900">{formatBRL(sale.totalAmount)}</td>
              </tr>
            ))}
            {sales.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-sm text-zinc-400">
                  Nenhuma venda registrada ainda.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
