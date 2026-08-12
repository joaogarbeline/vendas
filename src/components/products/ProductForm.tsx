"use client";

import { useActionState } from "react";
import Link from "next/link";
import { createProductAction, updateProductAction, type ProductActionResult } from "@/lib/actions/products";

type Product = {
  id: string;
  name: string;
  sku: string | null;
  costPrice: number;
  salePrice: number;
  stockQty: number;
  minStock: number;
};

export function ProductForm({ product }: { product?: Product }) {
  const action = product
    ? (updateProductAction.bind(null, product.id) as (
        prev: ProductActionResult,
        formData: FormData
      ) => Promise<ProductActionResult>)
    : createProductAction;

  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div>
        <label htmlFor="name" className="block text-sm font-medium text-zinc-700">
          Nome do produto
        </label>
        <input
          id="name"
          name="name"
          required
          defaultValue={product?.name}
          className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          placeholder="Ex: Perfume Importado 100ml"
        />
      </div>

      <div>
        <label htmlFor="sku" className="block text-sm font-medium text-zinc-700">
          Código / SKU (opcional)
        </label>
        <input
          id="sku"
          name="sku"
          defaultValue={product?.sku ?? ""}
          className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="costPrice" className="block text-sm font-medium text-zinc-700">
            Preço de custo (R$)
          </label>
          <input
            id="costPrice"
            name="costPrice"
            type="number"
            step="0.01"
            min="0"
            required
            defaultValue={product?.costPrice}
            className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label htmlFor="salePrice" className="block text-sm font-medium text-zinc-700">
            Preço de venda (R$)
          </label>
          <input
            id="salePrice"
            name="salePrice"
            type="number"
            step="0.01"
            min="0"
            required
            defaultValue={product?.salePrice}
            className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="stockQty" className="block text-sm font-medium text-zinc-700">
            {product ? "Estoque atual" : "Estoque inicial"}
          </label>
          <input
            id="stockQty"
            name="stockQty"
            type="number"
            step="1"
            min="0"
            required
            defaultValue={product?.stockQty ?? 0}
            className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label htmlFor="minStock" className="block text-sm font-medium text-zinc-700">
            Estoque mínimo
          </label>
          <input
            id="minStock"
            name="minStock"
            type="number"
            step="1"
            min="0"
            defaultValue={product?.minStock ?? 0}
            className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
      </div>

      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-60"
        >
          {pending ? "Salvando..." : "Salvar"}
        </button>
        <Link
          href="/produtos"
          className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}
