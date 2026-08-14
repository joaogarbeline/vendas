"use client";

import { useActionState, useMemo, useState } from "react";
import { createSaleAction, updateSaleAction, type SaleActionResult } from "@/lib/actions/sales";
import { formatBRL } from "@/lib/format";

type Product = {
  id: string;
  name: string;
  salePrice: number;
  stockQty: number;
};

type CartItem = {
  productId: string;
  name: string;
  unitSalePrice: number;
  qty: number;
  maxStock: number;
};

type InitialSale = {
  items: CartItem[];
  paymentMethod: (typeof PAYMENT_METHODS)[number]["value"];
  customerName?: string;
  customerPhone?: string;
  installmentsCount?: number;
  interestPercent?: number;
  firstDueDate?: string;
  intervalDays?: number;
};

const PAYMENT_METHODS = [
  { value: "PIX", label: "PIX" },
  { value: "DINHEIRO", label: "Dinheiro" },
  { value: "CARTAO", label: "Cartão" },
  { value: "FIADO", label: "Fiado" },
] as const;

const INTERVAL_OPTIONS = [
  { value: "7", label: "Semanal" },
  { value: "15", label: "Quinzenal" },
  { value: "30", label: "Mensal" },
];

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function SaleForm({
  products,
  saleId,
  submitLabel,
  pendingLabel,
  initial,
}: {
  products: Product[];
  /** Presente em modo de edição: liga a submissão a updateSaleAction(saleId, ...). */
  saleId?: string;
  submitLabel?: string;
  pendingLabel?: string;
  initial?: InitialSale;
}) {
  const action = saleId
    ? (updateSaleAction.bind(null, saleId) as (
        prev: SaleActionResult,
        formData: FormData
      ) => Promise<SaleActionResult>)
    : createSaleAction;

  const [state, formAction, pending] = useActionState<SaleActionResult, FormData>(action, undefined);

  const [cart, setCart] = useState<CartItem[]>(initial?.items ?? []);
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id ?? "");
  const [qty, setQty] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<(typeof PAYMENT_METHODS)[number]["value"]>(
    initial?.paymentMethod ?? "PIX"
  );

  const total = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitSalePrice * item.qty, 0),
    [cart]
  );

  function addToCart() {
    const product = products.find((p) => p.id === selectedProductId);
    if (!product || qty <= 0) return;

    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id ? { ...i, qty: Math.min(i.qty + qty, product.stockQty) } : i
        );
      }
      return [
        ...prev,
        { productId: product.id, name: product.name, unitSalePrice: product.salePrice, qty: Math.min(qty, product.stockQty), maxStock: product.stockQty },
      ];
    });
    setQty(1);
  }

  function removeFromCart(productId: string) {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  }

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <input type="hidden" name="items" value={JSON.stringify(cart.map(({ productId, qty }) => ({ productId, qty })))} />

      <section className="rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="mb-4 text-sm font-semibold text-zinc-900">Itens da venda</h2>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="block text-xs font-medium text-zinc-600">Produto</label>
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id} disabled={p.stockQty <= 0}>
                  {p.name} — {formatBRL(p.salePrice)} ({p.stockQty} em estoque)
                </option>
              ))}
            </select>
          </div>
          <div className="w-24">
            <label className="block text-xs font-medium text-zinc-600">Qtd.</label>
            <input
              type="number"
              min={1}
              value={qty}
              onChange={(e) => setQty(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <button
            type="button"
            onClick={addToCart}
            disabled={!selectedProductId}
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-700 disabled:opacity-60"
          >
            Adicionar
          </button>
        </div>

        {cart.length > 0 && (
          <div className="mt-4 divide-y divide-zinc-100 border-t border-zinc-100">
            {cart.map((item) => (
              <div key={item.productId} className="flex items-center justify-between py-2 text-sm">
                <div>
                  <span className="font-medium text-zinc-800">{item.name}</span>
                  <span className="ml-2 text-zinc-400">
                    {item.qty} × {formatBRL(item.unitSalePrice)}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-medium text-zinc-900">{formatBRL(item.unitSalePrice * item.qty)}</span>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.productId)}
                    className="text-xs font-medium text-red-600 hover:text-red-500"
                  >
                    Remover
                  </button>
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between pt-3 text-sm font-semibold text-zinc-900">
              <span>Total</span>
              <span>{formatBRL(total)}</span>
            </div>
          </div>
        )}
        {products.length === 0 && (
          <p className="mt-3 text-sm text-zinc-400">Cadastre produtos antes de registrar uma venda.</p>
        )}
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="mb-4 text-sm font-semibold text-zinc-900">Forma de pagamento</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PAYMENT_METHODS.map((pm) => (
            <label
              key={pm.value}
              className={`cursor-pointer rounded-lg border px-3 py-2 text-center text-sm font-medium ${
                paymentMethod === pm.value
                  ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                  : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                value={pm.value}
                checked={paymentMethod === pm.value}
                onChange={() => setPaymentMethod(pm.value)}
                className="sr-only"
              />
              {pm.label}
            </label>
          ))}
        </div>

        {paymentMethod === "FIADO" && (
          <div className="mt-5 flex flex-col gap-4 border-t border-zinc-100 pt-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-zinc-600">Nome do cliente</label>
                <input
                  name="customerName"
                  defaultValue={initial?.customerName}
                  required={paymentMethod === "FIADO"}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600">Telefone (para cobrança)</label>
                <input
                  name="customerPhone"
                  defaultValue={initial?.customerPhone}
                  required={paymentMethod === "FIADO"}
                  placeholder="(11) 99999-9999"
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <label className="block text-xs font-medium text-zinc-600">Parcelas</label>
                <input
                  type="number"
                  name="installmentsCount"
                  min={1}
                  max={36}
                  defaultValue={initial?.installmentsCount ?? 1}
                  required={paymentMethod === "FIADO"}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600">Juros (%)</label>
                <input
                  type="number"
                  name="interestPercent"
                  min={0}
                  step="0.1"
                  defaultValue={initial?.interestPercent ?? 0}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600">1º vencimento</label>
                <input
                  type="date"
                  name="firstDueDate"
                  defaultValue={initial?.firstDueDate ?? todayISO()}
                  required={paymentMethod === "FIADO"}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600">Intervalo</label>
                <select
                  name="intervalDays"
                  defaultValue={String(initial?.intervalDays ?? 30)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  {INTERVAL_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <p className="text-xs text-zinc-400">
              O juros informado é aplicado uma vez sobre o total da venda e dividido igualmente entre as parcelas.
            </p>
          </div>
        )}
      </section>

      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}

      <button
        type="submit"
        disabled={pending || cart.length === 0}
        className="rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-60"
      >
        {pending
          ? pendingLabel ?? (saleId ? "Salvando..." : "Registrando venda...")
          : `${submitLabel ?? (saleId ? "Salvar alterações" : "Finalizar venda")}${cart.length > 0 ? " — " + formatBRL(total) : ""}`}
      </button>
    </form>
  );
}
