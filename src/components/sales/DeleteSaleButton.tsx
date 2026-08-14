"use client";

import { useTransition } from "react";
import { deleteSaleAction } from "@/lib/actions/sales";

export function DeleteSaleButton({ saleId }: { saleId: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      onClick={() => {
        if (!confirm("Excluir esta venda? O estoque dos produtos será devolvido.")) return;
        startTransition(async () => {
          const result = await deleteSaleAction(saleId);
          if (result?.error) alert(result.error);
        });
      }}
      disabled={pending}
      className="text-xs font-medium text-red-600 hover:text-red-500 disabled:opacity-60"
    >
      Excluir
    </button>
  );
}
