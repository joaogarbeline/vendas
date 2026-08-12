import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getDashboardData } from "@/lib/dashboard";
import { formatBRL } from "@/lib/format";
import { StatTile } from "@/components/dashboard/StatTile";
import { SalesTrendChart } from "@/components/dashboard/SalesTrendChart";
import { PaymentBreakdownChart } from "@/components/dashboard/PaymentBreakdownChart";
import { TopProductsChart } from "@/components/dashboard/TopProductsChart";

const PERIODS = [
  { value: 7, label: "7 dias" },
  { value: 30, label: "30 dias" },
  { value: 90, label: "90 dias" },
];

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ periodo?: string }>;
}) {
  const { periodo } = await searchParams;
  const days = PERIODS.some((p) => String(p.value) === periodo) ? Number(periodo) : 30;

  const user = await requireUser();
  const data = await getDashboardData(user.id, days);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-zinc-900">Dashboard</h1>
          <p className="text-sm text-zinc-500">{data.salesCount} venda(s) no período</p>
        </div>
        <div className="flex gap-1 rounded-lg border border-zinc-200 bg-white p-1">
          {PERIODS.map((p) => (
            <Link
              key={p.value}
              href={`/dashboard?periodo=${p.value}`}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                days === p.value ? "bg-indigo-600 text-white" : "text-zinc-600 hover:bg-zinc-100"
              }`}
            >
              {p.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatTile label="Faturamento" value={formatBRL(data.totalRevenue)} />
        <StatTile label="Custo" value={formatBRL(data.totalCost)} />
        <StatTile label="Lucro" value={formatBRL(data.profit)} tone={data.profit >= 0 ? "good" : "critical"} />
        <StatTile
          label="Estoque (custo)"
          value={formatBRL(data.stockValue)}
          hint={data.lowStockCount > 0 ? `${data.lowStockCount} produto(s) com estoque baixo` : undefined}
        />
        <StatTile label="A receber (fiado)" value={formatBRL(data.totalReceber)} />
        <StatTile
          label="Atrasado"
          value={formatBRL(data.totalAtrasado)}
          tone={data.totalAtrasado > 0 ? "critical" : "default"}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold text-zinc-900">Vendas por dia</h2>
          <SalesTrendChart data={data.dailySeries} />
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold text-zinc-900">Vendas por forma de pagamento</h2>
          <PaymentBreakdownChart data={data.paymentBreakdown} />
        </div>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="mb-4 text-sm font-semibold text-zinc-900">Produtos mais vendidos</h2>
        <TopProductsChart data={data.topProducts} />
      </div>
    </div>
  );
}
