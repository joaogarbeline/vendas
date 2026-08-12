"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CHART_COLORS } from "@/lib/colors";
import { formatBRL } from "@/lib/format";

type Point = { date: string; total: number };

function formatDayLabel(iso: string) {
  const d = new Date(`${iso}T12:00:00`);
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" }).format(d);
}

function TrendTooltip({ active, payload }: { active?: boolean; payload?: { value: number; payload: Point }[] }) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-zinc-900">{formatDayLabel(point.date)}</p>
      <p className="mt-0.5 text-zinc-600">{formatBRL(point.total)}</p>
    </div>
  );
}

export function SalesTrendChart({ data }: { data: Point[] }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={CHART_COLORS.gridline} />
          <XAxis
            dataKey="date"
            tickFormatter={formatDayLabel}
            tickLine={false}
            axisLine={{ stroke: CHART_COLORS.baseline }}
            tick={{ fill: CHART_COLORS.muted, fontSize: 11 }}
            interval="preserveStartEnd"
          />
          <YAxis
            tickFormatter={(v: number) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v))}
            tickLine={false}
            axisLine={false}
            tick={{ fill: CHART_COLORS.muted, fontSize: 11 }}
            width={40}
          />
          <Tooltip content={<TrendTooltip />} cursor={{ fill: CHART_COLORS.gridline, opacity: 0.5 }} />
          <Bar dataKey="total" fill={CHART_COLORS.categorical.blue} radius={[4, 4, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
