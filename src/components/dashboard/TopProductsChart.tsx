"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CHART_COLORS } from "@/lib/colors";
import { formatBRL } from "@/lib/format";

type Row = { name: string; qty: number; revenue: number };

function TopProductsTooltip({ active, payload }: { active?: boolean; payload?: { payload: Row }[] }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-zinc-900">{row.name}</p>
      <p className="mt-0.5 text-zinc-600">
        {formatBRL(row.revenue)} · {row.qty} un.
      </p>
    </div>
  );
}

export function TopProductsChart({ data }: { data: Row[] }) {
  if (data.length === 0) {
    return <p className="py-10 text-center text-sm text-zinc-400">Sem vendas no período.</p>;
  }

  const height = Math.max(160, data.length * 44);

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 24, left: 8, bottom: 4 }}
          barCategoryGap={12}
        >
          <CartesianGrid horizontal={false} stroke={CHART_COLORS.gridline} />
          <XAxis
            type="number"
            tickFormatter={(v: number) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v))}
            tickLine={false}
            axisLine={{ stroke: CHART_COLORS.baseline }}
            tick={{ fill: CHART_COLORS.muted, fontSize: 11 }}
          />
          <YAxis
            type="category"
            dataKey="name"
            tickLine={false}
            axisLine={false}
            width={140}
            tick={{ fill: CHART_COLORS.textSecondary, fontSize: 12 }}
          />
          <Tooltip content={<TopProductsTooltip />} cursor={{ fill: CHART_COLORS.gridline, opacity: 0.5 }} />
          <Bar dataKey="revenue" fill={CHART_COLORS.categorical.blue} radius={[0, 4, 4, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
