import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ProductForm } from "@/components/products/ProductForm";

export default async function EditarProdutoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const product = await prisma.product.findFirst({ where: { id, userId: user.id } });

  if (!product) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-6 text-lg font-semibold text-zinc-900">Editar produto</h1>
      <div className="rounded-xl border border-zinc-200 bg-white p-6">
        <ProductForm product={product} />
      </div>
    </div>
  );
}
