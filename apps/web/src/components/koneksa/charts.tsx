"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const tooltipStyle = {
  background: "var(--card)",
  border: "1px solid var(--border)",
  borderRadius: 12,
  color: "var(--foreground)",
  fontSize: 13,
  boxShadow: "var(--shadow-raised)",
};

export interface Slice {
  key: string;
  label: string;
  value: number;
  color: string;
}

/** Donut ala MaterialM "Product Sales" dengan total di tengah. */
export function DonutChart({
  data,
  centerLabel,
  height = 220,
}: {
  data: Slice[];
  centerLabel: string;
  height?: number;
}) {
  const total = data.reduce((a, d) => a + d.value, 0);
  const visible = data.filter((d) => d.value > 0);
  return (
    <div className="relative" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={
              visible.length
                ? visible
                : [{ key: "none", label: "Belum ada", value: 1, color: "var(--muted)" }]
            }
            dataKey="value"
            nameKey="label"
            innerRadius="68%"
            outerRadius="92%"
            paddingAngle={visible.length > 1 ? 3 : 0}
            cornerRadius={6}
            stroke="none"
            isAnimationActive
          >
            {(visible.length ? visible : [{ color: "var(--muted)" }]).map((d, i) => (
              <Cell key={i} fill={d.color} />
            ))}
          </Pie>
          {visible.length ? (
            <Tooltip contentStyle={tooltipStyle} formatter={(v) => [String(v), ""]} />
          ) : null}
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold text-ink tabular-nums">{total}</span>
        <span className="text-xs text-ink-muted">{centerLabel}</span>
      </div>
    </div>
  );
}

export function Legend({ data }: { data: Slice[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5">
      {data.map((d) => (
        <li key={d.key} className="flex items-center gap-2 text-sm">
          <span
            className="size-2.5 shrink-0 rounded-full"
            style={{ background: d.color }}
            aria-hidden="true"
          />
          <span className="truncate text-ink-muted">{d.label}</span>
          <span className="ml-auto font-semibold text-ink tabular-nums">{d.value}</span>
        </li>
      ))}
    </ul>
  );
}

export function TrendChart({
  data,
  height = 260,
}: {
  data: { label: string; value: number }[];
  height?: number;
}) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.28} />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--subtle)", fontSize: 12 }}
          />
          <YAxis
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--subtle)", fontSize: 12 }}
          />
          <Tooltip contentStyle={tooltipStyle} formatter={(v) => [String(v), "Kemitraan baru"]} />
          <Area
            type="monotone"
            dataKey="value"
            stroke="var(--primary)"
            strokeWidth={3}
            fill="url(#trendFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function HBarChart({
  data,
  height = 260,
  color = "var(--secondary)",
}: {
  data: { label: string; value: number }[];
  height?: number;
  color?: string;
}) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 4, bottom: 0 }}>
          <CartesianGrid horizontal={false} stroke="var(--border)" strokeDasharray="4 4" />
          <XAxis
            type="number"
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--subtle)", fontSize: 12 }}
          />
          <YAxis
            type="category"
            dataKey="label"
            width={96}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
          />
          <Tooltip
            cursor={{ fill: "var(--muted)" }}
            contentStyle={tooltipStyle}
            formatter={(v) => [String(v), "Jumlah"]}
          />
          <Bar dataKey="value" fill={color} radius={[0, 8, 8, 0]} barSize={16} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
