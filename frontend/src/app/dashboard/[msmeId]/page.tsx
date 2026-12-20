"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { apiAssess } from "@/lib/api";
import { CashFlowBars, ForecastChart } from "@/components/forecast-chart";
import { MsmeHeaderBar } from "@/components/msme-nav-tabs";
import { ScoreGauge } from "@/components/score-gauge";
import {
  formatINR,
  formatINRCompact,
  severityBadgeClasses,
} from "@/lib/format";
import type { AssessResponse } from "@/lib/types";

function DashboardContent() {
  const params = useParams<{ msmeId: string }>();
  const searchParams = useSearchParams();
  const msmeId = decodeURIComponent(params?.msmeId || "MSME-1042");
  const consentId = searchParams.get("consent") || undefined;

  const [data, setData] = useState<AssessResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiAssess(msmeId, consentId).then((res) => {
      if (active) {
        setData(res);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [msmeId, consentId]);

  if (loading || !data) {
    return (
      <div className="mx-auto max-w-6xl px-5 sm:px-8 py-14 space-y-6">
        <div className="h-8 w-48 rounded bg-[var(--panel)] animate-pulse" />
        <div className="h-14 w-80 rounded bg-[var(--panel)] animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-4">
          <div className="lg:col-span-5 h-72 rounded-xl bg-[var(--panel)] animate-pulse" />
          <div className="lg:col-span-7 h-72 rounded-xl bg-[var(--panel)] animate-pulse" />
        </div>
      </div>
    );
  }

  const { assessment, profile, consent, key_ratios, cash_flow_history } = data;
  const { cash_flow, working_capital, revenue_forecast, early_warnings, explainability } =
    assessment;
  const firstFc = revenue_forecast[0];

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8 py-10 sm:py-14 space-y-8">
      <MsmeHeaderBar
        msmeId={data.msme_id}
        name={profile.name}
        sector={profile.sector}
        location={profile.location}
        healthState={data.health_state}
        consentDisplayId={consent.display_id}
        activeTab="dashboard"
        source={data._source}
      />

      {/* Profile Meta Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="surface-card rounded-lg px-4 py-3">
          <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--fg-subtle)]">
            Loan Requested
          </p>
          <p className="mt-1 font-mono text-base text-[var(--fg)] tabular">
            {formatINRCompact(profile.loan_requested)}
          </p>
        </div>
        <div className="surface-card rounded-lg px-4 py-3">
          <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--fg-subtle)]">
            Probability of Default
          </p>
          <p className="mt-1 font-mono text-base text-[var(--fg)] tabular">
            {(assessment.probability_of_default * 100).toFixed(1)}%
          </p>
        </div>
        <div className="surface-card rounded-lg px-4 py-3">
          <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--fg-subtle)]">
            Recommended Limit
          </p>
          <p className="mt-1 font-mono text-base text-[var(--fg)] tabular">
            {formatINRCompact(working_capital.recommended_limit)}
          </p>
        </div>
        <div className="surface-card rounded-lg px-4 py-3">
          <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--fg-subtle)]">
            DSCR (Est. 24m)
          </p>
          <p className="mt-1 font-mono text-base text-[var(--fg)] tabular">
            {(key_ratios?.dscr ?? 1.2).toFixed(2)}x
          </p>
        </div>
      </div>

      {/* HERO ROW: Score Gauge + Inline Explainability Drivers (Never a black box) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 surface-card rounded-xl p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
              Underwriting Score
            </span>
            <span className="text-[11px] font-mono text-[var(--fg-muted)]">
              Grade {assessment.risk_grade}
            </span>
          </div>

          <ScoreGauge
            score={assessment.credit_readiness_score}
            grade={assessment.risk_grade}
            pd={assessment.probability_of_default}
          />

          <p className="text-xs text-[var(--fg-muted)] text-center leading-relaxed border-t border-[var(--border)] pt-3">
            {profile.summary || "Composite score combining PD model, cash-flow stability, working capital, and GST compliance."}
          </p>
        </div>

        {/* Inline Positive & Negative Drivers */}
        <div className="lg:col-span-7 surface-card rounded-xl p-6 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
                Transparent Explainability
              </p>
              <h2 className="font-display text-2xl sm:text-3xl text-[var(--fg)] mt-0.5">
                Why this score?
              </h2>
            </div>
            <Link
              href={`/explain/${data.msme_id}`}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full border border-[var(--border-strong)] text-xs text-[var(--fg)] hover:border-[var(--ember)] transition-colors"
            >
              <Sparkles className="w-3 h-3" />
              Full investigation
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-lg border border-[var(--status-good-border)] bg-[var(--status-good-bg)] p-4 space-y-2.5">
              <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--status-good)] flex items-center gap-1.5">
                <ArrowUpRight className="w-3.5 h-3.5" />
                Positive Drivers
              </p>
              <ul className="space-y-2">
                {explainability.positive_drivers.slice(0, 3).map((d) => (
                  <li key={d} className="text-xs text-[var(--fg)] flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[var(--status-good)] shrink-0 mt-0.5" />
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-[var(--status-risk-border)] bg-[var(--status-risk-bg)] p-4 space-y-2.5">
              <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--status-risk)] flex items-center gap-1.5">
                <ArrowDownRight className="w-3.5 h-3.5" />
                Negative Drivers
              </p>
              <ul className="space-y-2">
                {explainability.negative_drivers.slice(0, 3).map((d) => (
                  <li key={d} className="text-xs text-[var(--fg)] flex items-start gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 text-[var(--status-risk)] shrink-0 mt-0.5" />
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border)]">
            <span className="text-[11px] font-mono text-[var(--fg-subtle)]">
              Method: {data.explainability_method}
            </span>
            <Link
              href={`/simulate/${data.msme_id}`}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-xs font-medium"
              style={{ backgroundColor: "var(--cta-bg)", color: "var(--cta-fg)" }}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Stress-test this profile
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* CASH-FLOW KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="surface-card rounded-xl p-5 space-y-1.5">
          <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--fg-subtle)]">
            Net Monthly Cash Flow
          </p>
          <p
            className="font-display text-4xl tabular leading-none mt-1"
            style={{
              color:
                cash_flow.net_monthly_cashflow >= 0
                  ? "var(--fg)"
                  : "var(--status-risk)",
            }}
          >
            {formatINRCompact(cash_flow.net_monthly_cashflow)}
          </p>
          <p className="text-[11px] font-mono text-[var(--fg-subtle)] tabular pt-1">
            Exact: {formatINR(cash_flow.net_monthly_cashflow)} / mo
          </p>
        </div>

        <div className="surface-card rounded-xl p-5 space-y-1.5">
          <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--fg-subtle)]">
            Cash Runway
          </p>
          <p className="font-display text-4xl tabular leading-none mt-1 text-[var(--fg)]">
            {cash_flow.cash_runway_months.toFixed(1)}{" "}
            <span className="text-xl text-[var(--fg-muted)]">months</span>
          </p>
          <p className="text-[11px] font-mono text-[var(--fg-subtle)] pt-1">
            Est. liquid reserve: {formatINRCompact(cash_flow.cash_balance ?? 0)}
          </p>
        </div>

        <div className="surface-card rounded-xl p-5 space-y-1.5">
          <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--fg-subtle)]">
            Inflow Volatility
          </p>
          <p className="font-display text-4xl leading-none mt-1 text-[var(--fg)]">
            {cash_flow.inflow_volatility}
          </p>
          <p className="text-[11px] font-mono text-[var(--fg-subtle)] pt-1">
            Top buyer concentration: {cash_flow.top_customer_share_pct ?? 0}%
          </p>
        </div>
      </div>

      {/* CHARTS ROW: Revenue Forecast + Cash Flow Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 surface-card rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
                Revenue Forecast (6 Months)
              </p>
              <h3 className="font-display text-2xl text-[var(--fg)] mt-0.5">
                Projected trend with 90% confidence band
              </h3>
            </div>
            {firstFc && (
              <div className="text-right font-mono text-xs tabular">
                <p className="text-[var(--ember)]">{formatINRCompact(firstFc.predicted_revenue)}</p>
                <p className="text-[10px] text-[var(--fg-subtle)]">
                  CI {formatINRCompact(firstFc.lower)} – {formatINRCompact(firstFc.upper)}
                </p>
              </div>
            )}
          </div>
          <ForecastChart forecast={revenue_forecast} history={cash_flow_history} height={265} />
          <div className="flex flex-wrap items-center gap-5 text-[11px] font-mono text-[var(--fg-subtle)] pt-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-[var(--fg-muted)]" /> Historical
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-[var(--ember)]" /> Forecast
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-2 rounded-sm" style={{ backgroundColor: "var(--chart-band)" }} />
              Lower / Upper CI
            </span>
          </div>
        </div>

        <div className="lg:col-span-5 surface-card rounded-xl p-6 space-y-4">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
              Bank Reconciliation (6M)
            </p>
            <h3 className="font-display text-2xl text-[var(--fg)] mt-0.5">
              Monthly inflow vs outflow
            </h3>
          </div>
          <CashFlowBars history={cash_flow_history} height={265} />
          <div className="flex items-center gap-5 text-[11px] font-mono text-[var(--fg-subtle)] pt-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[var(--fg)]" /> Inflow
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[var(--border-strong)]" /> Outflow
            </span>
          </div>
        </div>
      </div>

      {/* WORKING CAPITAL + EARLY WARNINGS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 surface-card rounded-xl p-6 space-y-5">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
              Working Capital Engine
            </p>
            <h3 className="font-display text-2xl text-[var(--fg)] mt-0.5">
              Cycle & financing gap
            </h3>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3">
              <p className="text-[10px] font-mono text-[var(--fg-subtle)] uppercase">DIO</p>
              <p className="font-mono text-lg text-[var(--fg)] tabular mt-1">
                {working_capital.dio_days ?? 0}d
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3">
              <p className="text-[10px] font-mono text-[var(--fg-subtle)] uppercase">DSO</p>
              <p className="font-mono text-lg text-[var(--fg)] tabular mt-1">
                {working_capital.dso_days ?? 0}d
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3">
              <p className="text-[10px] font-mono text-[var(--fg-subtle)] uppercase">DPO</p>
              <p className="font-mono text-lg text-[var(--fg)] tabular mt-1">
                {working_capital.dpo_days ?? 0}d
              </p>
            </div>
          </div>

          <div className="divide-y divide-[var(--border)] border-t border-[var(--border)] text-xs font-mono">
            <div className="py-3 flex justify-between">
              <span className="text-[var(--fg-muted)] font-sans">Cash Conversion Cycle</span>
              <span className="text-[var(--fg)] tabular">{working_capital.cycle_days} days</span>
            </div>
            <div className="py-3 flex justify-between">
              <span className="text-[var(--fg-muted)] font-sans">Estimated WC Gap</span>
              <span className="text-[var(--fg)] tabular">
                {formatINR(working_capital.estimated_gap)}
              </span>
            </div>
            <div className="py-3 flex justify-between">
              <span className="text-[var(--fg-muted)] font-sans">Recommended Credit Limit</span>
              <span className="text-[var(--ember)] tabular font-medium">
                {formatINR(working_capital.recommended_limit)}
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 surface-card rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
                Early Warning System (EWS)
              </p>
              <h3 className="font-display text-2xl text-[var(--fg)] mt-0.5">
                Active risk alerts
              </h3>
            </div>
            <span className="text-[11px] font-mono text-[var(--fg-subtle)]">
              {early_warnings.length} trigger(s)
            </span>
          </div>

          <div className="space-y-3">
            {early_warnings.map((warn, i) => (
              <div
                key={`${warn.code}-${i}`}
                className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono border ${severityBadgeClasses(
                        warn.severity
                      )}`}
                    >
                      {warn.severity}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--fg-subtle)]">
                      {warn.code}
                    </span>
                  </div>
                  <p className="text-xs sm:text-[13px] text-[var(--fg)]">{warn.message}</p>
                </div>
                {warn.metric_value && (
                  <span className="font-mono text-xs text-[var(--fg-muted)] shrink-0 tabular">
                    {warn.metric_value}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer disclaimer */}
      <div className="rounded-lg border border-[var(--border)] bg-[var(--panel)] px-4 py-3 text-[11px] font-mono text-[var(--fg-subtle)] flex flex-wrap items-center justify-between gap-2">
        <span>{data.disclaimer}</span>
        <span>Engine: {data.model_engine}</span>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-14 space-y-6">
          <div className="h-8 w-48 rounded bg-[var(--panel)] animate-pulse" />
          <div className="h-14 w-80 rounded bg-[var(--panel)] animate-pulse" />
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
