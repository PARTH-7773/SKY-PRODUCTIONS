"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatINR, formatAxisINR, formatPercent } from "@/lib/currency";
import { cn } from "@/lib/utils";

const AXIS = "#64748B";
const GRID = "#E2E8F0";
const REVENUE = "#2563EB";
const EXPENSE = "#334155";

interface TooltipItem {
  name?: string | number;
  value?: number | string;
  color?: string;
  dataKey?: string | number;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: TooltipItem[];
  label?: string | number;
}

function ChartTooltip({ active, payload, label }: ChartTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded border border-border bg-surface px-3 py-2 shadow-md">
      {label != null ? <p className="mb-1 font-label text-label-md text-on-surface-muted">{label}</p> : null}
      {payload.map((item, index) => (
        <div key={`${item.dataKey ?? index}`} className="flex items-center justify-between gap-4 text-body-sm">
          <span className="flex items-center gap-1.5 text-on-surface-muted">
            <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: item.color }} aria-hidden="true" />
            {item.name}
          </span>
          <span className="font-title text-title-sm tabular-nums text-on-surface">
            {formatINR(Number(item.value ?? 0))}
          </span>
        </div>
      ))}
    </div>
  );
}

export function RevenueExpenseChart({
  data,
  height = 260,
  showGrid = true,
}: {
  data: { month: string; revenue: number; expenses: number }[];
  height?: number;
  showGrid?: boolean;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }} barGap={4}>
          {showGrid ? <CartesianGrid stroke={GRID} vertical={false} /> : null}
          <XAxis dataKey="month" tick={{ fontSize: 11, fill: AXIS }} tickLine={false} axisLine={{ stroke: GRID }} />
          <YAxis
            tickFormatter={(value: number) => formatAxisINR(value)}
            tick={{ fontSize: 11, fill: AXIS }}
            tickLine={false}
            axisLine={false}
            width={56}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "#F8FAFC" }} />
          <Bar dataKey="revenue" name="Revenue" fill={REVENUE} radius={[3, 3, 0, 0]} maxBarSize={22} />
          <Bar dataKey="expenses" name="Expenses" fill={EXPENSE} radius={[3, 3, 0, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MonthlyTournamentsChart({
  data,
  height = 220,
}: {
  data: { month: string; cricket: number; boxCricket: number; pickleball: number }[];
  height?: number;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 11, fill: AXIS }} tickLine={false} axisLine={{ stroke: GRID }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: AXIS }} tickLine={false} axisLine={false} width={40} />
          <Tooltip
            cursor={{ fill: "#F8FAFC" }}
            content={({ active, payload, label }) =>
              active && payload?.length ? (
                <div className="rounded border border-border bg-surface px-3 py-2 shadow-md">
                  <p className="mb-1 font-label text-label-md text-on-surface-muted">{label}</p>
                  {payload.map((item) => (
                    <div key={String(item.dataKey)} className="flex items-center justify-between gap-4 text-body-sm">
                      <span className="flex items-center gap-1.5 text-on-surface-muted">
                        <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: item.color }} aria-hidden="true" />
                        {item.name}
                      </span>
                      <span className="font-title text-title-sm tabular-nums text-on-surface">{item.value}</span>
                    </div>
                  ))}
                </div>
              ) : null
            }
          />
          <Bar dataKey="cricket" name="Cricket" stackId="a" fill={REVENUE} maxBarSize={20} />
          <Bar dataKey="boxCricket" name="Box Cricket" stackId="a" fill="#60A5FA" maxBarSize={20} />
          <Bar dataKey="pickleball" name="Pickleball" stackId="a" fill="#94A3B8" radius={[3, 3, 0, 0]} maxBarSize={20} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const PROFIT_COLORS = ["#2563EB", "#60A5FA", "#334155", "#94A3B8"];

export function ProfitByTournamentChart({
  data,
  height = 280,
}: {
  data: { name: string; revenue: number; expenses: number; profit: number }[];
  height?: number;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 48, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={GRID} horizontal={false} />
          <XAxis
            type="number"
            tickFormatter={(value: number) => formatAxisINR(value)}
            tick={{ fontSize: 11, fill: AXIS }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fontSize: 11, fill: AXIS }}
            tickLine={false}
            axisLine={false}
            width={170}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "#F8FAFC" }} />
          <Bar dataKey="revenue" name="Recognized revenue" fill={REVENUE} radius={[0, 3, 3, 0]} maxBarSize={14} />
          <Bar dataKey="expenses" name="Actual expenses" fill={EXPENSE} radius={[0, 3, 3, 0]} maxBarSize={14} />
          <Bar dataKey="profit" name="Actual profit" fill="#12883E" radius={[0, 3, 3, 0]} maxBarSize={14}>
            <LabelList
              dataKey="profit"
              position="right"
              formatter={(value: unknown) => formatAxisINR(Number(value ?? 0))}
              style={{ fontSize: 11, fill: "#166534", fontWeight: 600 }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryDonut({
  data,
  centerLabel,
  centerValue,
  height = 220,
}: {
  data: { name: string; value: number }[];
  centerLabel: string;
  centerValue: string;
  height?: number;
}) {
  return (
    <div className="relative w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="88%" paddingAngle={2} strokeWidth={0}>
            {data.map((entry, index) => (
              <Cell key={entry.name} fill={PROFIT_COLORS[index % PROFIT_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip content={<ChartTooltip />} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-headline text-headline-md tabular-nums text-on-surface">{centerValue}</span>
        <span className="text-body-sm text-on-surface-subtle">{centerLabel}</span>
      </div>
    </div>
  );
}

export function ChartLegend({
  items,
  className,
}: {
  items: { label: string; color: string; value?: string }[];
  className?: string;
}) {
  return (
    <ul className={cn("flex flex-wrap items-center gap-x-4 gap-y-1.5", className)}>
      {items.map((item) => (
        <li key={item.label} className="inline-flex items-center gap-1.5 font-label text-label-md text-on-surface-muted">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: item.color }} aria-hidden="true" />
          {item.label}
          {item.value ? <span className="tabular-nums text-on-surface-subtle">({item.value})</span> : null}
        </li>
      ))}
    </ul>
  );
}

export function StackedCollectionBar({
  segments,
  className,
}: {
  segments: { label: string; percent: number; className: string }[];
  className?: string;
}) {
  return (
    <div className={cn("flex h-2.5 w-full overflow-hidden rounded-full bg-surface-muted", className)} role="img" aria-label={segments.map((s) => `${s.label} ${formatPercent(s.percent)}`).join(", ")}>
      {segments.map((segment) => (
        <div key={segment.label} className={cn("h-full", segment.className)} style={{ width: `${segment.percent}%` }} />
      ))}
    </div>
  );
}
