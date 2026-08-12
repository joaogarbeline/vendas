import { ProductForm } from "@/components/products/ProductForm";

export default function NovoProdutoPage() {
  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-6 text-lg font-semibold text-zinc-900">Novo produto</h1>
      <div className="rounded-xl border border-zinc-200 bg-white p-6">
        <ProductForm />
      </div>
    </div>
  );
}
