const STYLES: Record<string, string> = {
  PIX: "bg-emerald-50 text-emerald-700",
  DINHEIRO: "bg-amber-50 text-amber-700",
  CARTAO: "bg-blue-50 text-blue-700",
  FIADO: "bg-violet-50 text-violet-700",
};

const LABELS: Record<string, string> = {
  PIX: "PIX",
  DINHEIRO: "Dinheiro",
  CARTAO: "Cartão",
  FIADO: "Fiado",
};

export function PaymentBadge({ method }: { method: string }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STYLES[method] ?? "bg-zinc-100 text-zinc-700"}`}>
      {LABELS[method] ?? method}
    </span>
  );
}
