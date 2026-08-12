import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { NewSaleForm } from "@/components/sales/NewSaleForm";

export default async function NovaVendaPage() {
  const user = await requireUser();
  const products = await prisma.product.findMany({
    where: { userId: user.id, active: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, salePrice: true, stockQty: true },
  });

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-lg font-semibold text-zinc-900">Nova venda</h1>
      <NewSaleForm products={products} />
    </div>
  );
}
