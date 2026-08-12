"use client";

import { useTransition } from "react";
import { deleteProductAction } from "@/lib/actions/products";

export function DeleteProductButton({ productId, productName }: { productId: string; productName: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      onClick={() => {
        if (confirm(`Excluir "${productName}"? Se já houve vendas, o produto será apenas inativado.`)) {
          startTransition(() => deleteProductAction(productId));
        }
      }}
      disabled={pending}
      className="text-xs font-medium text-red-600 hover:text-red-500 disabled:opacity-60"
    >
      Excluir
    </button>
  );
}
