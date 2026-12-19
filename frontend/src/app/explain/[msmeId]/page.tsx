"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, SlidersHorizontal } from "lucide-react";
import { apiAssess } from "@/lib/api";
import { MsmeHeaderBar } from "@/components/msme-nav-tabs";
import { severityBadgeClasses } from "@/lib/format";
import type { AssessResponse } from "@/lib/types";

function ExplainContent() {
  const params = useParams<{ msmeId: string }>();
  const msmeId = decodeURIComponent(params?.msmeId || "MSME-1042");
  const [data, setData] = useState<AssessResponse | null>(null);

  useEffect(() => {
    apiAssess(msmeId).then(setData);
  }, [msmeId]);

  if (!data) {
    return (
      <div className="mx-auto max-w-6xl px-5 sm:px-8 py-14 space-y-5">
        <div className="h-12 w-72 rounded bg-[var(--panel)] animate-pulse" />
        <div className="h-80 w-full rounded-xl bg-[var(--panel)] animate-pulse" />
      </div>
    );
  }

  const maxAbs = Math.max(12, ...data.driver_details.map((d) => Math.abs(d.points)));

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8 py-10 sm:py-14 space-y-8">
      <MsmeHeaderBar
        msmeId={data.msme_id}
        name={data.profile.name}
        sector={data.profile.sector}
        location={data.profile.location}
        healthState={data.health_state}
        consentDisplayId={data.consent.display_id}
        activeTab="explain"
        source={data._source}
      />

      {/* SHAP-style Diverging Driver Attribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 surface-card rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
                SHAP-Style Feature Attribution
              </p>
              <h2 className="font-display text-3xl text-[var(--fg)] mt-0.5">
                Loan-officer reason codes
              </h2>
            </div>
            <span className="text-[11px] font-mono px-2.5 py-1 rounded-full border border-[var(--border)] text-[var(--fg-muted)]">
              Score {data.assessment.credit_readiness_score} ({data.assessment.risk_grade})
            </span>
          </div>

          <div className="space-y-3.5 pt-1">
            {data.driver_details.map((driver) => {
              const pct = Math.min(100, (Math.abs(driver.points) / maxAbs) * 100);
              const positive = driver.direction === "positive";
              return (
                <div
                  key={`${driver.feature}-${driver.label}`}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-center text-xs"
                >
                  <div className="sm:col-span-5">
                    <p className="text-[var(--fg)] font-medium leading-snug">{driver.label}</p>
                    <p className="font-mono text-[10px] text-[var(--fg-subtle)]">
                      {driver.value_display}
                    </p>
                  </div>

                  {/* Diverging center-zero bar */}
                  <div className="sm:col-span-5 flex items-center h-5">
                    <div className="w-1/2 flex justify-end pr-0.5 border-r border-[var(--border-strong)] h-full items-center">
                      {!positive && (
                        <div
                          className="h-2.5 rounded-l-sm transition-all"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: "var(--ember)",
                          }}
                        />
                      )}
                    </div>
                    <div className="w-1/2 flex justify-start pl-0.5 h-full items-center">
                      {positive && (
                        <div
                          className="h-2.5 rounded-r-sm transition-all"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: "var(--status-good)",
                          }}
                        />
                      )}
                    </div>
                  </div>

                  <div className="sm:col-span-2 sm:text-right font-mono tabular">
                    <span
                      style={{
                        color: positive ? "var(--status-good)" : "var(--ember)",
                      }}
                    >
                      {driver.points > 0 ? `+${driver.points}` : driver.points} pts
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="pt-4 border-t border-[var(--border)] text-[11px] font-mono text-[var(--fg-subtle)]">
            Attribution engine: {data.explainability_method} • Positive bars lift credit readiness;
            ember bars increase default risk.
          </p>
        </div>

        {/* Score Composition Breakdown */}
        <div className="lg:col-span-4 surface-card rounded-xl p-6 space-y-5">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
              Transparent Formula
            </p>
            <h2 className="font-display text-3xl text-[var(--fg)] mt-0.5">
              How the score is composed
            </h2>
          </div>

          <div className="space-y-4">
            {data.score_composition.map((comp) => (
              <div key={comp.component} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--fg)] font-medium">{comp.component}</span>
                  <span className="font-mono text-[var(--fg-muted)] tabular">
                    {comp.weight_pct}% wt
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[var(--border)] overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${comp.raw_score}%`,
                      backgroundColor:
                        comp.raw_score >= 75
                          ? "var(--status-good)"
                          : comp.raw_score >= 55
                          ? "var(--amber)"
                          : "var(--ember)",
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono text-[var(--fg-subtle)]">
                  <span className="font-sans">{comp.note}</span>
                  <span className="tabular shrink-0 ml-2">+{comp.weighted_points.toFixed(1)}</span>
                </div>
              </div>
            ))}
          </div>

          <Link
            href={`/simulate/${data.msme_id}`}
            className="mt-2 inline-flex w-full h-10 items-center justify-center gap-2 rounded-full text-xs font-medium"
            style={{ backgroundColor: "var(--cta-bg)", color: "var(--cta-fg)" }}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Test sensitivities in simulator
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Anomaly & Investigation Table */}
      <div className="surface-card rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
              Investigation Queue
            </p>
            <h2 className="font-display text-2xl sm:text-3xl text-[var(--fg)] mt-0.5">
              Anomaly & reconciliation findings
            </h2>
          </div>
          <span className="text-[11px] font-mono text-[var(--fg-subtle)]">
            {data.anomalies.length} finding(s)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border)] text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--fg-subtle)] bg-[var(--bg-elevated)]">
                <th className="py-3 px-6">Ref / Category</th>
                <th className="py-3 px-4">Severity</th>
                <th className="py-3 px-4">Finding & Evidence</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-6">Recommended Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)] text-xs">
              {data.anomalies.map((anm) => (
                <tr key={anm.id} className="hover:bg-[var(--panel-soft)] transition-colors">
                  <td className="py-4 px-6 align-top whitespace-nowrap">
                    <p className="font-mono text-[10px] text-[var(--fg-subtle)]">{anm.id}</p>
                    <p className="font-medium text-[var(--fg)] mt-0.5">{anm.category}</p>
                  </td>
                  <td className="py-4 px-4 align-top">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-mono border ${severityBadgeClasses(
                        anm.severity
                      )}`}
                    >
                      {anm.severity}
                    </span>
                  </td>
                  <td className="py-4 px-4 align-top max-w-sm">
                    <p className="text-[var(--fg)] leading-relaxed">{anm.finding}</p>
                    <p className="mt-1 font-mono text-[11px] text-[var(--fg-subtle)]">
                      {anm.evidence}
                    </p>
                  </td>
                  <td className="py-4 px-4 align-top whitespace-nowrap font-mono text-[11px] text-[var(--fg-muted)]">
                    {anm.status}
                  </td>
                  <td className="py-4 px-6 align-top max-w-xs text-[var(--fg-muted)] leading-relaxed">
                    {anm.recommended_action}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Explicit Reason Code Summary Pills */}
      <div className="surface-card rounded-xl p-6 space-y-3">
        <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
          Committee-Ready Reason Codes
        </p>
        <div className="flex flex-wrap gap-2">
          {data.driver_details.map((d) => (
            <span
              key={`rc-${d.feature}-${d.label}`}
              className={`px-3 py-1.5 rounded-full text-xs font-mono border ${
                d.direction === "positive"
                  ? "border-[var(--status-good-border)] bg-[var(--status-good-bg)] text-[var(--status-good)]"
                  : "border-[var(--status-risk-border)] bg-[var(--status-risk-bg)] text-[var(--status-risk)]"
              }`}
            >
              {d.reason_code}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ExplainPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-5 sm:px-8 py-14 h-96" />}>
      <ExplainContent />
    </Suspense>
  );
}
