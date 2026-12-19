"use client";

import React from "react";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatINRCompact, formatMonthShort } from "@/lib/format";
import type { MonthlyHistoryPoint, RevenueForecastPoint } from "@/lib/types";

interface ForecastChartProps {
  forecast: RevenueForecastPoint[];
  history?: MonthlyHistoryPoint[];
  height?: number;
}

export function ForecastChart({
  forecast,
  history = [],
  height = 290,
}: ForecastChartProps) {
  const histPoints = history.slice(-4).map((h) => ({
    label: formatMonthShort(h.month),
    actual: h.revenue,
    predicted: null as number | null,
    range: null as [number, number] | null,
    lower: null as number | null,
    upper: null as number | null,
  }));

  // Connect last actual point seamlessly to first forecast point
  if (histPoints.length > 0 && forecast.length > 0) {
    histPoints[histPoints.length - 1].predicted = histPoints[histPoints.length - 1].actual;
  }

  const fcPoints = forecast.map((f) => ({
    label: formatMonthShort(f.month),
    actual: null as number | null,
    predicted: f.predicted_revenue,
    range: [f.lower, f.upper] as [number, number],
    lower: f.lower,
    upper: f.upper,
  }));

  const data = [...histPoints, ...fcPoints];

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 10, right: 12, left: -4, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
          <XAxis
            dataKey="label"
            stroke="var(--fg-subtle)"
            tick={{ fontSize: 11, fill: "var(--fg-subtle)" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(v) => formatINRCompact(Number(v))}
            stroke="var(--fg-subtle)"
            tick={{ fontSize: 11, fill: "var(--fg-subtle)" }}
            axisLine={false}
            tickLine={false}
            width={64}
          />
          <Tooltip
            formatter={(value: unknown, name: unknown) => {
              if (name === "range" && Array.isArray(value)) {
                return [
                  `${formatINRCompact(Number(value[0]))} – ${formatINRCompact(Number(value[1]))}`,
                  "90% CI Band",
                ];
              }
              const labelMap: Record<string, string> = {
                actual: "Historical Revenue",
                predicted: "Forecast Revenue",
              };
              return [formatINRCompact(Number(value)), labelMap[String(name)] || String(name)];
            }}
            contentStyle={{
              backgroundColor: "var(--panel)",
              borderColor: "var(--border-strong)",
              fontSize: "12px",
              color: "var(--fg)",
            }}
            labelStyle={{ color: "var(--fg-muted)", marginBottom: "4px" }}
          />
          <Area
            type="monotone"
            dataKey="range"
            fill="var(--chart-band)"
            stroke="none"
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="actual"
            stroke="var(--fg-muted)"
            strokeWidth={1.8}
            dot={{ r: 3, fill: "var(--fg-muted)", strokeWidth: 0 }}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="predicted"
            stroke="var(--ember)"
            strokeWidth={2.2}
            strokeDasharray="5 4"
            dot={{ r: 3.5, fill: "var(--ember)", strokeWidth: 0 }}
            connectNulls
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

interface CashFlowBarsProps {
  history: MonthlyHistoryPoint[];
  height?: number;
}

export function CashFlowBars({ history, height = 220 }: CashFlowBarsProps) {
  const data = history.map((h) => ({
    label: formatMonthShort(h.month),
    inflow: h.inflow,
    outflow: h.outflow,
    net: h.net_cashflow,
  }));

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 8, left: -4, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
          <XAxis
            dataKey="label"
            stroke="var(--fg-subtle)"
            tick={{ fontSize: 11, fill: "var(--fg-subtle)" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(v) => formatINRCompact(Number(v))}
            stroke="var(--fg-subtle)"
            tick={{ fontSize: 11, fill: "var(--fg-subtle)" }}
            axisLine={false}
            tickLine={false}
            width={62}
          />
          <Tooltip
            formatter={(value: unknown, name: unknown) => [
              formatINRCompact(Number(value)),
              String(name) === "inflow" ? "Bank Inflow" : "Bank Outflow",
            ]}
            contentStyle={{
              backgroundColor: "var(--panel)",
              borderColor: "var(--border-strong)",
              fontSize: "12px",
              color: "var(--fg)",
            }}
          />
          <Bar dataKey="inflow" fill="var(--fg)" radius={[2, 2, 0, 0]} maxBarSize={24} opacity={0.9} />
          <Bar dataKey="outflow" fill="var(--border-strong)" radius={[2, 2, 0, 0]} maxBarSize={24} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
