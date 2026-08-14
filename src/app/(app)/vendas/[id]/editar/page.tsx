import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { SaleForm } from "@/components/sales/SaleForm";

export default async function EditarVendaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();

  const sale = await prisma.sale.findFirst({
    where: { id, userId: user.id },
    include: { items: true, fiadoDebt: { include: { installments: { orderBy: { number: "asc" } } } } },
  });

  if (!sale) {
    notFound();
  }

  const locked = sale.fiadoDebt?.installments.some((i) => i.status !== "PENDENTE") ?? false;

  if (locked) {
    return (
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-6 text-lg font-semibold text-zinc-900">Editar venda</h1>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
          Esta venda já tem pagamento(s) registrados no fiado, então não pode mais ser editada nem excluída.
          Reverta os pagamentos em <span className="font-medium">/fiado</span> antes, se necessário.
        </div>
      </div>
    );
  }

  // O estoque desta venda ainda não foi devolvido, então somamos de volta a quantidade
  // já reservada por ela para permitir manter (ou reduzir) as quantidades originais.
  const oldQtyByProduct = new Map(sale.items.map((i) => [i.productId, i.qty]));
  const products = await prisma.product.findMany({
    where: { userId: user.id, active: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, salePrice: true, stockQty: true },
  });
  const effectiveProducts = products.map((p) => ({
    ...p,
    stockQty: p.stockQty + (oldQtyByProduct.get(p.id) ?? 0),
  }));

  const installments = sale.fiadoDebt?.installments ?? [];
  const firstDueDate = installments[0]?.dueDate;
  const intervalDays =
    installments.length > 1
      ? Math.round((installments[1].dueDate.getTime() - installments[0].dueDate.getTime()) / 86_400_000)
      : 30;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-lg font-semibold text-zinc-900">Editar venda</h1>
      <SaleForm
        products={effectiveProducts}
        saleId={sale.id}
        initial={{
          items: sale.items.map((i) => ({
            productId: i.productId,
            name: i.productName,
            unitSalePrice: i.unitSalePrice,
            qty: i.qty,
            maxStock: i.qty + (products.find((p) => p.id === i.productId)?.stockQty ?? 0),
          })),
          paymentMethod: sale.paymentMethod,
          customerName: sale.customerName ?? sale.fiadoDebt?.customerName,
          customerPhone: sale.fiadoDebt?.customerPhone,
          installmentsCount: sale.fiadoDebt?.installmentsCount,
          interestPercent: sale.fiadoDebt?.interestPercent,
          firstDueDate: firstDueDate ? firstDueDate.toISOString().slice(0, 10) : undefined,
          intervalDays,
        }}
      />
    </div>
  );
}
