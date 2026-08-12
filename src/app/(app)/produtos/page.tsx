import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatBRL } from "@/lib/format";
import { DeleteProductButton } from "@/components/products/DeleteProductButton";

export default async function ProdutosPage() {
  const user = await requireUser();
  const products = await prisma.product.findMany({
    where: { userId: user.id, active: true },
    orderBy: { name: "asc" },
  });

  const stockValue = products.reduce((sum, p) => sum + p.costPrice * p.stockQty, 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-zinc-900">Produtos</h1>
          <p className="text-sm text-zinc-500">
            {products.length} produto(s) · Estoque em custo: {formatBRL(stockValue)}
          </p>
        </div>
        <Link
          href="/produtos/novo"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500"
        >
          + Novo produto
        </Link>
      </div>

      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-4 py-3">Produto</th>
              <th className="px-4 py-3">Custo</th>
              <th className="px-4 py-3">Venda</th>
              <th className="px-4 py-3">Margem</th>
              <th className="px-4 py-3">Estoque</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {products.map((p) => {
              const margin = p.salePrice > 0 ? ((p.salePrice - p.costPrice) / p.salePrice) * 100 : 0;
              const low = p.stockQty <= p.minStock;
              return (
                <tr key={p.id} className="hover:bg-zinc-50">
                  <td className="px-4 py-3">
                    <div className="font-medium text-zinc-900">{p.name}</div>
                    {p.sku && <div className="text-xs text-zinc-400">{p.sku}</div>}
                  </td>
                  <td className="px-4 py-3 text-zinc-600">{formatBRL(p.costPrice)}</td>
                  <td className="px-4 py-3 text-zinc-600">{formatBRL(p.salePrice)}</td>
                  <td className="px-4 py-3 text-zinc-600">{margin.toFixed(0)}%</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        low ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {p.stockQty} un.
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-3">
                      <Link
                        href={`/produtos/${p.id}/editar`}
                        className="text-xs font-medium text-indigo-600 hover:text-indigo-500"
                      >
                        Editar
                      </Link>
                      <DeleteProductButton productId={p.id} productName={p.name} />
                    </div>
                  </td>
                </tr>
              );
            })}
            {products.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-sm text-zinc-400">
                  Nenhum produto cadastrado ainda.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
