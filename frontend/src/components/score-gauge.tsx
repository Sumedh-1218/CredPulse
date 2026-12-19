"use client";

import React from "react";
import { gradeAccentColor } from "@/lib/format";

interface ScoreGaugeProps {
  score: number;
  grade: string;
  pd: number;
  size?: number;
  subtitle?: string;
}

export function ScoreGauge({
  score,
  grade,
  pd,
  size = 196,
  subtitle = "Credit Readiness",
}: ScoreGaugeProps) {
  const clamped = Math.max(0, Math.min(100, score));
  const strokeWidth = 10;
  const r = (size - strokeWidth * 2) / 2;
  const c = 2 * Math.PI * r;
  // 240-degree sweep arc
  const sweepRatio = 240 / 360;
  const arcLength = c * sweepRatio;
  const dashOffset = arcLength * (1 - clamped / 100);
  const accent = gradeAccentColor(grade);

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative" style={{ width: size, height: size * 0.88 }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="overflow-visible"
          style={{ transform: "rotate(150deg)" }}
          aria-label={`Credit readiness score ${clamped} out of 100, grade ${grade}`}
        >
          {/* Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--border-strong)"
            strokeWidth={strokeWidth}
            strokeDasharray={`${arcLength} ${c}`}
            strokeLinecap="round"
            opacity="0.5"
          />
          {/* Progress */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={accent}
            strokeWidth={strokeWidth}
            strokeDasharray={`${arcLength} ${c}`}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            style={{
              transition: "stroke-dashoffset 550ms cubic-bezier(0.22, 1, 0.36, 1), stroke 250ms ease",
            }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center pt-10 text-center pointer-events-none">
          <span className="text-[9px] font-mono uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
            {subtitle}
          </span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="font-display text-5xl sm:text-[56px] leading-none tabular text-[var(--fg)]">
              {clamped}
            </span>
            <span className="text-[11px] font-mono text-[var(--fg-subtle)]">/100</span>
          </div>
          <div className="mt-2.5 flex items-center gap-1.5">
            <span
              className="px-2 py-0.5 rounded-full text-[11px] font-mono font-medium border"
              style={{
                borderColor: accent,
                color: accent,
                backgroundColor: "var(--panel-soft)",
              }}
            >
              Grade {grade}
            </span>
            <span className="text-[11px] font-mono text-[var(--fg-muted)] tabular">
              PD {(pd * 100).toFixed(0)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
