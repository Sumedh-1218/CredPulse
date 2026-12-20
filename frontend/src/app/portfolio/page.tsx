"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, SlidersHorizontal } from "lucide-react";
import { apiPortfolio } from "@/lib/api";
import { FALLBACK_PORTFOLIO } from "@/lib/fallback-data";
import {
  formatINRCompact,
  gradeAccentColor,
  healthBadgeClasses,
} from "@/lib/format";
import type { HealthState, PortfolioItem } from "@/lib/types";

export default function PortfolioPage() {
  const [items, setItems] = useState<PortfolioItem[]>(FALLBACK_PORTFOLIO);
  const [filter, setFilter] = useState<"ALL" | HealthState>("ALL");
  const [live, setLive] = useState<boolean | null>(null);

  useEffect(() => {
    apiPortfolio().then(({ items: data, live: isLive }) => {
      setItems(data);
      setLive(isLive);
    });
  }, []);

  const filtered =
    filter === "ALL" ? items : items.filter((item) => item.health_state === filter);

  const healthyCount = items.filter((i) => i.health_state === "Healthy").length;
  const stressedCount = items.filter((i) => i.health_state === "Stressed").length;
  const highRiskCount = items.filter((i) => i.health_state === "High-Risk").length;

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8 py-12 sm:py-16 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[var(--border)]">
        <div className="space-y-3 max-w-2xl">
          <div className="flex items-center gap-2.5 text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
            <span>MSME Portfolio Cohort</span>
            {live !== null && (
              <span className="px-2 py-0.5 rounded-full border border-[var(--border)]">
                {live ? "Live API" : "Local Fallback"}
              </span>
            )}
          </div>
          <h1 className="font-display text-4xl sm:text-6xl text-[var(--fg)] leading-[1.02]">
            Compare borrower health across sectors.
          </h1>
          <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
            Preloaded with a <strong className="text-[var(--fg)] font-medium">Healthy Benchmark</strong>{" "}
            (Veridian Cloud Systems) and a{" "}
            <strong className="text-[var(--fg)] font-medium">Stressed Demo</strong> (Apex Textiles)
            so you can contrast risk grades and stress-test payment delays immediately.
          </p>
        </div>

        <Link
          href="/onboarding"
          className="inline-flex items-center gap-2 h-10 px-5 rounded-full text-xs font-medium shrink-0 self-start md:self-auto"
          style={{ backgroundColor: "var(--cta-bg)", color: "var(--cta-fg)" }}
        >
          Upload custom CSV/JSON
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Featured Demo Contrast Banner */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link
          href="/dashboard/MSME-1001"
          className="surface-card rounded-xl p-5 hover:border-[var(--status-good-border)] transition-colors flex items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--status-good)]">
              Preloaded Healthy Benchmark
            </span>
            <p className="font-display text-2xl text-[var(--fg)]">Veridian Cloud Systems</p>
            <p className="text-xs text-[var(--fg-muted)]">IT Services • Clean GST • 0 EWS alerts</p>
          </div>
          <div className="text-right shrink-0 font-mono">
            <p className="text-2xl text-[var(--status-good)] tabular">A</p>
            <p className="text-[11px] text-[var(--fg-subtle)]">PD 2%</p>
          </div>
        </Link>

        <Link
          href="/simulate/MSME-1042"
          className="surface-card rounded-xl p-5 hover:border-[var(--ember)] transition-colors flex items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--ember)]">
              Preloaded Stressed Demo • Grade Flip
            </span>
            <p className="font-display text-2xl text-[var(--fg)]">Apex Textiles</p>
            <p className="text-xs text-[var(--fg-muted)]">
              +15d payment delay flips grade B+ → B live
            </p>
          </div>
          <div className="text-right shrink-0 font-mono">
            <p className="text-2xl text-[var(--amber)] tabular">B+</p>
            <p className="text-[11px] text-[var(--fg-subtle)]">PD 11%</p>
          </div>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: "ALL", label: `All (${items.length})` },
            { key: "Healthy", label: `Healthy (${healthyCount})` },
            { key: "Stressed", label: `Stressed (${stressedCount})` },
            { key: "High-Risk", label: `High-Risk (${highRiskCount})` },
          ].map((pill) => {
            const active = filter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setFilter(pill.key as "ALL" | HealthState)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-mono border transition-colors cursor-pointer ${
                  active
                    ? "border-[var(--fg)] bg-[var(--cta-bg)] text-[var(--cta-fg)]"
                    : "border-[var(--border)] bg-[var(--panel)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        <span className="text-[11px] font-mono text-[var(--fg-subtle)]">
          Synthetic test data — demo only
        </span>
      </div>

      {/* Cards grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((item) => (
          <div
            key={item.msme_id}
            className="surface-card rounded-xl p-6 flex flex-col justify-between gap-5 hover:border-[var(--border-strong)] transition-colors"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[11px] text-[var(--fg-subtle)]">
                    {item.msme_id}
                  </span>
                  <h2 className="font-display text-2xl text-[var(--fg)] leading-tight mt-0.5">
                    {item.name}
                  </h2>
                  <p className="text-xs text-[var(--fg-muted)] mt-0.5">
                    {item.sector} • {item.location}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono border shrink-0 ${healthBadgeClasses(
                    item.health_state
                  )}`}
                >
                  {item.health_state}
                </span>
              </div>

              <p className="text-xs leading-relaxed text-[var(--fg-muted)] line-clamp-2">
                {item.summary}
              </p>

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[var(--border)] font-mono">
                <div>
                  <p className="text-[10px] uppercase text-[var(--fg-subtle)]">Score</p>
                  <p className="text-base text-[var(--fg)] tabular mt-0.5">
                    {item.credit_readiness_score}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-[var(--fg-subtle)]">Grade</p>
                  <p
                    className="text-base tabular mt-0.5"
                    style={{ color: gradeAccentColor(item.risk_grade) }}
                  >
                    {item.risk_grade}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-[var(--fg-subtle)]">PD</p>
                  <p className="text-base text-[var(--fg)] tabular mt-0.5">
                    {(item.probability_of_default * 100).toFixed(0)}%
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] font-mono text-[var(--fg-subtle)] tabular">
                <span>Runway {item.cash_runway_months}m</span>
                <span>Req. {formatINRCompact(item.loan_requested)}</span>
                {item.early_warning_count > 0 ? (
                  <span className="inline-flex items-center gap-1 text-[var(--ember)]">
                    <AlertTriangle className="w-3 h-3" />
                    {item.early_warning_count} EWS
                  </span>
                ) : (
                  <span className="text-[var(--status-good)]">Clear</span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-[var(--border)]">
              <Link
                href={`/dashboard/${item.msme_id}`}
                className="flex-1 h-9 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-opacity hover:opacity-90"
                style={{ backgroundColor: "var(--cta-bg)", color: "var(--cta-fg)" }}
              >
                Dashboard
                <ArrowRight className="w-3 h-3" />
              </Link>
              <Link
                href={`/simulate/${item.msme_id}`}
                className="h-9 px-3.5 rounded-full border border-[var(--border)] text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--border-strong)] inline-flex items-center gap-1.5 transition-colors"
                title="Open What-if Simulator"
              >
                <SlidersHorizontal className="w-3 h-3" />
                Simulate
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
