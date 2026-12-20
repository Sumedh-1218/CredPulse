"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AlertTriangle, RotateCcw, Zap } from "lucide-react";
import { apiAssess, apiSimulate } from "@/lib/api";
import { MsmeHeaderBar } from "@/components/msme-nav-tabs";
import { ScoreGauge } from "@/components/score-gauge";
import {
  formatINRCompact,
  gradeAccentColor,
  severityBadgeClasses,
} from "@/lib/format";
import type { AssessResponse, SimulateRequest, SimulateResponse } from "@/lib/types";

const DEFAULT_INPUTS = (msmeId: string): SimulateRequest => ({
  msme_id: msmeId,
  payment_delay_days: 0,
  revenue_shock_pct: 0,
  top_customer_loss_pct: 0,
  interest_rate_pct: 12.5,
  tenure_months: 24,
});

function SimulateContent() {
  const params = useParams<{ msmeId: string }>();
  const msmeId = decodeURIComponent(params?.msmeId || "MSME-1042");

  const [baseInfo, setBaseInfo] = useState<AssessResponse | null>(null);
  const [inputs, setInputs] = useState<SimulateRequest>(() => DEFAULT_INPUTS(msmeId));
  const [sim, setSim] = useState<SimulateResponse | null>(null);
  const [simulating, setSimulating] = useState(false);

  useEffect(() => {
    setInputs(DEFAULT_INPUTS(msmeId));
    apiAssess(msmeId).then(setBaseInfo);
  }, [msmeId]);

  useEffect(() => {
    let cancelled = false;
    setSimulating(true);
    const timer = setTimeout(() => {
      apiSimulate(inputs).then((res) => {
        if (!cancelled) {
          setSim(res);
          setSimulating(false);
        }
      });
    }, 90);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [inputs]);

  const applyDemoDelay = () => {
    setInputs({
      ...DEFAULT_INPUTS(msmeId),
      payment_delay_days: 15,
    });
  };

  const applySevereShock = () => {
    setInputs({
      msme_id: msmeId,
      payment_delay_days: 20,
      revenue_shock_pct: -15,
      top_customer_loss_pct: 30,
      interest_rate_pct: 15.5,
      tenure_months: 18,
    });
  };

  const reset = () => setInputs(DEFAULT_INPUTS(msmeId));

  if (!baseInfo || !sim) {
    return (
      <div className="mx-auto max-w-6xl px-5 sm:px-8 py-14 space-y-5">
        <div className="h-12 w-72 rounded bg-[var(--panel)] animate-pulse" />
        <div className="h-96 w-full rounded-xl bg-[var(--panel)] animate-pulse" />
      </div>
    );
  }

  const { baseline, scenario, deltas } = sim;

  const comparisonRows = [
    {
      label: "Credit Readiness Score",
      base: `${baseline.credit_readiness_score} / 100`,
      scen: `${scenario.credit_readiness_score} / 100`,
      delta: `${deltas.score_delta > 0 ? "+" : ""}${deltas.score_delta} pts`,
      worse: deltas.score_delta < 0,
      better: deltas.score_delta > 0,
    },
    {
      label: "Risk Grade",
      base: baseline.risk_grade,
      scen: scenario.risk_grade,
      delta: deltas.grade_changed ? deltas.grade_transition : "Unchanged",
      worse: deltas.score_delta < 0 && deltas.grade_changed,
      better: deltas.score_delta > 0 && deltas.grade_changed,
    },
    {
      label: "Probability of Default",
      base: `${(baseline.probability_of_default * 100).toFixed(0)}%`,
      scen: `${(scenario.probability_of_default * 100).toFixed(0)}%`,
      delta: `${deltas.pd_delta > 0 ? "+" : ""}${(deltas.pd_delta * 100).toFixed(0)} pp`,
      worse: deltas.pd_delta > 0,
      better: deltas.pd_delta < 0,
    },
    {
      label: "Cash Runway",
      base: `${baseline.cash_runway_months.toFixed(1)} mo`,
      scen: `${scenario.cash_runway_months.toFixed(1)} mo`,
      delta: `${deltas.runway_delta > 0 ? "+" : ""}${deltas.runway_delta.toFixed(1)} mo`,
      worse: deltas.runway_delta < 0,
      better: deltas.runway_delta > 0,
    },
    {
      label: "Working Capital Cycle",
      base: `${baseline.cycle_days} days`,
      scen: `${scenario.cycle_days} days`,
      delta: `${deltas.cycle_days_delta > 0 ? "+" : ""}${deltas.cycle_days_delta} d`,
      worse: deltas.cycle_days_delta > 0,
      better: deltas.cycle_days_delta < 0,
    },
    {
      label: "Estimated WC Gap",
      base: formatINRCompact(baseline.estimated_gap),
      scen: formatINRCompact(scenario.estimated_gap),
      delta: `${deltas.wc_gap_delta > 0 ? "+" : ""}${formatINRCompact(deltas.wc_gap_delta)}`,
      worse: deltas.wc_gap_delta > 0,
      better: deltas.wc_gap_delta < 0,
    },
    {
      label: "Recommended Credit Limit",
      base: formatINRCompact(baseline.recommended_limit),
      scen: formatINRCompact(scenario.recommended_limit),
      delta: `${deltas.limit_delta > 0 ? "+" : ""}${formatINRCompact(deltas.limit_delta)}`,
      worse: deltas.limit_delta < 0,
      better: deltas.limit_delta > 0,
    },
    {
      label: "Monthly EMI / DSCR",
      base: `${formatINRCompact(baseline.estimated_emi)} (${baseline.dscr.toFixed(2)}x)`,
      scen: `${formatINRCompact(scenario.estimated_emi)} (${scenario.dscr.toFixed(2)}x)`,
      delta: scenario.dscr < 1.0 ? "Below 1.0x" : "Serviced",
      worse: scenario.dscr < baseline.dscr - 0.05,
      better: scenario.dscr > baseline.dscr + 0.05,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8 py-10 sm:py-14 space-y-8">
      <MsmeHeaderBar
        msmeId={baseInfo.msme_id}
        name={baseInfo.profile.name}
        sector={baseInfo.profile.sector}
        location={baseInfo.profile.location}
        healthState={scenario.health_state}
        consentDisplayId={baseInfo.consent.display_id}
        activeTab="simulate"
        source={sim._source}
      />

      {/* Quick Demo Presets Bar */}
      <div className="surface-card rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-0.5">
          <p className="text-xs font-medium text-[var(--fg)] flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-[var(--ember)]" />
            Recommended Demo Path
          </p>
          <p className="text-xs text-[var(--fg-muted)]">
            Trigger a <strong className="text-[var(--fg)]">15-day payment delay</strong> to watch
            the stressed profile flip risk grade live.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={applyDemoDelay}
            className="h-9 px-4 rounded-full text-xs font-medium cursor-pointer transition-opacity hover:opacity-90"
            style={{ backgroundColor: "var(--ember)", color: "#FFFFFF" }}
          >
            Demo: +15d Payment Delay
          </button>
          <button
            type="button"
            onClick={applySevereShock}
            className="h-9 px-3.5 rounded-full border border-[var(--border-strong)] text-xs text-[var(--fg)] hover:border-[var(--ember)] transition-colors cursor-pointer"
          >
            Severe Stress
          </button>
          <button
            type="button"
            onClick={reset}
            className="h-9 px-3.5 rounded-full border border-[var(--border)] text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        </div>
      </div>

      {/* Main Split: Sliders + Live Scenario Results */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls */}
        <div className="lg:col-span-5 surface-card rounded-xl p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl text-[var(--fg)]">Scenario levers</h2>
            <span className="text-[11px] font-mono text-[var(--fg-subtle)]">
              {simulating ? "Updating..." : "Live"}
            </span>
          </div>

          <div className="space-y-5">
            {/* Payment Delay */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--fg)]">Payment delay (± days)</span>
                <span
                  className="font-mono tabular"
                  style={{
                    color: inputs.payment_delay_days > 0 ? "var(--ember)" : "var(--fg)",
                  }}
                >
                  {inputs.payment_delay_days > 0 ? "+" : ""}
                  {inputs.payment_delay_days} days
                </span>
              </div>
              <input
                type="range"
                min={-15}
                max={45}
                step={1}
                value={inputs.payment_delay_days}
                onChange={(e) =>
                  setInputs((prev) => ({
                    ...prev,
                    payment_delay_days: Number(e.target.value),
                  }))
                }
                className="ft-slider ember"
              />
              <div className="flex justify-between text-[10px] font-mono text-[var(--fg-subtle)]">
                <span>-15d faster</span>
                <span>0d</span>
                <span>+45d delay</span>
              </div>
            </div>

            {/* Revenue Shock */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--fg)]">Revenue shock (%)</span>
                <span
                  className="font-mono tabular"
                  style={{
                    color: inputs.revenue_shock_pct < 0 ? "var(--ember)" : "var(--fg)",
                  }}
                >
                  {inputs.revenue_shock_pct > 0 ? "+" : ""}
                  {inputs.revenue_shock_pct}%
                </span>
              </div>
              <input
                type="range"
                min={-40}
                max={25}
                step={1}
                value={inputs.revenue_shock_pct}
                onChange={(e) =>
                  setInputs((prev) => ({
                    ...prev,
                    revenue_shock_pct: Number(e.target.value),
                  }))
                }
                className="ft-slider"
              />
              <div className="flex justify-between text-[10px] font-mono text-[var(--fg-subtle)]">
                <span>-40%</span>
                <span>0%</span>
                <span>+25%</span>
              </div>
            </div>

            {/* Top-Customer Loss */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--fg)]">Top-customer loss (%)</span>
                <span
                  className="font-mono tabular"
                  style={{
                    color: inputs.top_customer_loss_pct > 0 ? "var(--ember)" : "var(--fg)",
                  }}
                >
                  {inputs.top_customer_loss_pct}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={inputs.top_customer_loss_pct}
                onChange={(e) =>
                  setInputs((prev) => ({
                    ...prev,
                    top_customer_loss_pct: Number(e.target.value),
                  }))
                }
                className="ft-slider"
              />
              <div className="flex justify-between text-[10px] font-mono text-[var(--fg-subtle)]">
                <span>0% loss</span>
                <span>50%</span>
                <span>100% churn</span>
              </div>
            </div>

            {/* Interest Rate */}
            <div className="space-y-2 pt-3 border-t border-[var(--border)]">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--fg)]">Interest rate (p.a.)</span>
                <span className="font-mono tabular text-[var(--fg)]">
                  {inputs.interest_rate_pct.toFixed(1)}%
                </span>
              </div>
              <input
                type="range"
                min={8}
                max={22}
                step={0.5}
                value={inputs.interest_rate_pct}
                onChange={(e) =>
                  setInputs((prev) => ({
                    ...prev,
                    interest_rate_pct: Number(e.target.value),
                  }))
                }
                className="ft-slider"
              />
            </div>

            {/* Tenure */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--fg)]">Loan tenure</span>
                <span className="font-mono tabular text-[var(--fg)]">
                  {inputs.tenure_months} months
                </span>
              </div>
              <input
                type="range"
                min={6}
                max={60}
                step={6}
                value={inputs.tenure_months}
                onChange={(e) =>
                  setInputs((prev) => ({
                    ...prev,
                    tenure_months: Number(e.target.value),
                  }))
                }
                className="ft-slider"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--border)] space-y-2">
            <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--fg-subtle)]">
              Impact Drivers
            </p>
            <ul className="space-y-1.5 text-xs text-[var(--fg-muted)]">
              {sim.impact_drivers.map((drv) => (
                <li key={drv} className="leading-relaxed">
                  • {drv}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Results */}
        <div className="lg:col-span-7 space-y-5">
          {/* Grade Flip Banner */}
          <div
            className={`surface-card rounded-xl p-6 transition-colors ${
              deltas.grade_changed ? "border-[var(--ember)]" : ""
            }`}
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
              <div className="sm:col-span-5">
                <ScoreGauge
                  score={scenario.credit_readiness_score}
                  grade={scenario.risk_grade}
                  pd={scenario.probability_of_default}
                  size={172}
                  subtitle="Scenario Score"
                />
              </div>

              <div className="sm:col-span-7 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono border ${
                      deltas.grade_changed
                        ? "border-[var(--status-risk-border)] bg-[var(--status-risk-bg)] text-[var(--status-risk)]"
                        : "border-[var(--border)] text-[var(--fg-muted)]"
                    }`}
                  >
                    {deltas.grade_changed
                      ? `GRADE FLIP: ${deltas.grade_transition}`
                      : `Grade ${baseline.risk_grade} (unchanged)`}
                  </span>
                  <span className="font-mono text-xs text-[var(--fg-subtle)] tabular">
                    {deltas.score_delta > 0 ? "+" : ""}
                    {deltas.score_delta} pts
                  </span>
                </div>

                <p className="text-sm text-[var(--fg)] leading-relaxed">{sim.narrative}</p>

                <div className="grid grid-cols-3 gap-3 pt-2 border-t border-[var(--border)] font-mono">
                  <div>
                    <p className="text-[10px] uppercase text-[var(--fg-subtle)]">Base</p>
                    <p
                      className="text-lg tabular"
                      style={{ color: gradeAccentColor(baseline.risk_grade) }}
                    >
                      {baseline.credit_readiness_score} ({baseline.risk_grade})
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-[var(--fg-subtle)]">Scenario</p>
                    <p
                      className="text-lg tabular"
                      style={{ color: gradeAccentColor(scenario.risk_grade) }}
                    >
                      {scenario.credit_readiness_score} ({scenario.risk_grade})
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-[var(--fg-subtle)]">WC Gap</p>
                    <p className="text-lg text-[var(--fg)] tabular">
                      {formatINRCompact(scenario.estimated_gap)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Compare Baseline vs Scenario Table */}
          <div className="surface-card rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between">
              <h3 className="font-display text-2xl text-[var(--fg)]">
                Baseline vs scenario comparison
              </h3>
              <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--fg-subtle)]">
                Deterministic deltas
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--bg-elevated)] text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--fg-subtle)]">
                    <th className="py-2.5 px-6">Metric</th>
                    <th className="py-2.5 px-4 text-right">Baseline</th>
                    <th className="py-2.5 px-4 text-right">Scenario</th>
                    <th className="py-2.5 px-6 text-right">Delta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] font-mono tabular">
                  {comparisonRows.map((row) => (
                    <tr key={row.label} className="hover:bg-[var(--panel-soft)] transition-colors">
                      <td className="py-3 px-6 font-sans text-[var(--fg)]">{row.label}</td>
                      <td className="py-3 px-4 text-right text-[var(--fg-muted)]">{row.base}</td>
                      <td className="py-3 px-4 text-right text-[var(--fg)] font-medium">
                        {row.scen}
                      </td>
                      <td
                        className="py-3 px-6 text-right"
                        style={{
                          color: row.worse
                            ? "var(--ember)"
                            : row.better
                            ? "var(--status-good)"
                            : "var(--fg-subtle)",
                        }}
                      >
                        {row.delta}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Scenario Early Warnings */}
          {sim.early_warnings.length > 0 && (
            <div className="surface-card rounded-xl p-5 space-y-2.5">
              <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--fg-subtle)] flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-[var(--ember)]" />
                Triggered Warnings Under Scenario
              </p>
              <div className="space-y-2">
                {sim.early_warnings.slice(0, 3).map((w, idx) => (
                  <div
                    key={`${w.code}-${idx}`}
                    className="flex items-start justify-between gap-3 text-xs border-t border-[var(--border)] first:border-t-0 pt-2 first:pt-0"
                  >
                    <div className="flex items-start gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono border shrink-0 ${severityBadgeClasses(
                          w.severity
                        )}`}
                      >
                        {w.severity}
                      </span>
                      <span className="text-[var(--fg)]">{w.message}</span>
                    </div>
                    {w.metric_value && (
                      <span className="font-mono text-[11px] text-[var(--fg-subtle)] shrink-0">
                        {w.metric_value}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SimulatePage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-5 sm:px-8 py-14 h-96" />}>
      <SimulateContent />
    </Suspense>
  );
}
