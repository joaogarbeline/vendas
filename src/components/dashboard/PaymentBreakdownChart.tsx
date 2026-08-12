"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { PAYMENT_COLORS, PAYMENT_LABELS, CHART_COLORS } from "@/lib/colors";
import { formatBRL } from "@/lib/format";

type Slice = { method: string; total: number };

function BreakdownTooltip({ active, payload }: { active?: boolean; payload?: { payload: Slice }[] }) {
  if (!active || !payload?.length) return null;
  const slice = payload[0].payload;
  return (
    <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-zinc-900">{PAYMENT_LABELS[slice.method] ?? slice.method}</p>
      <p className="mt-0.5 text-zinc-600">{formatBRL(slice.total)}</p>
    </div>
  );
}

export function PaymentBreakdownChart({ data }: { data: Slice[] }) {
  const total = data.reduce((s, d) => s + d.total, 0);

  if (total === 0) {
    return <p className="py-10 text-center text-sm text-zinc-400">Sem vendas no período.</p>;
  }

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:justify-center">
      <div className="h-48 w-48 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="total"
              nameKey="method"
              innerRadius={52}
              outerRadius={80}
              stroke={CHART_COLORS.surface}
              strokeWidth={2}
            >
              {data.map((d) => (
                <Cell key={d.method} fill={PAYMENT_COLORS[d.method] ?? CHART_COLORS.muted} />
              ))}
            </Pie>
            <Tooltip content={<BreakdownTooltip />} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="flex w-full flex-col gap-2 text-sm sm:w-auto">
        {data
          .slice()
          .sort((a, b) => b.total - a.total)
          .map((d) => (
            <li key={d.method} className="flex items-center justify-between gap-6">
              <span className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: PAYMENT_COLORS[d.method] ?? CHART_COLORS.muted }}
                />
                <span className="text-zinc-700">{PAYMENT_LABELS[d.method] ?? d.method}</span>
              </span>
              <span className="font-medium tabular-nums text-zinc-900">
                {formatBRL(d.total)}{" "}
                <span className="text-zinc-400">({((d.total / total) * 100).toFixed(0)}%)</span>
              </span>
            </li>
          ))}
      </ul>
    </div>
  );
}
