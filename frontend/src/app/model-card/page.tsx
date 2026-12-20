"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, CheckCircle2, Layers, Shield } from "lucide-react";
import { apiModelCard } from "@/lib/api";
import { FALLBACK_MODEL_CARD } from "@/lib/fallback-data";
import type { ModelCardResponse } from "@/lib/types";

export default function ModelCardPage() {
  const [card, setCard] = useState<ModelCardResponse>(FALLBACK_MODEL_CARD);
  const [live, setLive] = useState<boolean | null>(null);

  useEffect(() => {
    apiModelCard().then(({ data, live: isLive }) => {
      setCard(data);
      setLive(isLive);
    });
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-5 sm:px-8 py-12 sm:py-16 space-y-12">
      {/* Header */}
      <div className="space-y-4 pb-8 border-b border-[var(--border)]">
        <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
          <span>Model Governance & Documentation</span>
          <span>•</span>
          <span>{card.version}</span>
          {live !== null && (
            <span className="px-2 py-0.5 rounded-full border border-[var(--border)]">
              {live ? "Live API" : "Local Snapshot"}
            </span>
          )}
        </div>
        <h1 className="font-display text-4xl sm:text-6xl text-[var(--fg)] leading-[1.02]">
          Model card, assumptions & limitations.
        </h1>
        <p className="text-sm text-[var(--fg-muted)] max-w-2xl leading-relaxed">
          {card.intended_use}
        </p>
      </div>

      {/* Explicit Required Limitation Banner */}
      <div className="rounded-xl border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] p-6 flex items-start gap-3.5">
        <AlertCircle className="w-5 h-5 text-[var(--status-warn)] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="text-xs font-mono uppercase tracking-[0.12em] text-[var(--status-warn)]">
            Explicit Sandbox Limitation
          </p>
          <p className="text-sm sm:text-base text-[var(--fg)] font-medium leading-snug">
            &ldquo;{card.disclaimer}&rdquo;
          </p>
          <p className="text-xs text-[var(--fg-muted)] pt-1">
            Not intended for: {card.not_intended_for}
          </p>
        </div>
      </div>

      {/* Architecture Meta */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="surface-card rounded-xl p-6 space-y-1.5">
          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
            Active Risk Engine
          </p>
          <p className="text-sm font-medium text-[var(--fg)]">{card.engine}</p>
          <p className="text-xs text-[var(--fg-muted)]">
            Auto-upgrades to XGBoost/LightGBM when installed; deterministic logistic regression
            fallback keeps local setup friction-free.
          </p>
        </div>
        <div className="surface-card rounded-xl p-6 space-y-1.5">
          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
            Explainability Method
          </p>
          <p className="text-sm font-medium text-[var(--fg)]">{card.explainability_method}</p>
          <p className="text-xs text-[var(--fg-muted)]">
            Uses SHAP TreeExplainer when available, otherwise standardized linear log-odds
            attributions scaled to loan-officer point impacts.
          </p>
        </div>
      </div>

      {/* Score Composition & Grade Bands */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 surface-card rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[var(--ember)]" />
            <h2 className="font-display text-2xl text-[var(--fg)]">Composite score weights</h2>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {card.score_weights.map((w) => (
              <div key={w.pillar} className="py-3.5 flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-[var(--fg)]">{w.pillar}</p>
                  <p className="text-xs text-[var(--fg-muted)] mt-0.5">{w.description}</p>
                </div>
                <span className="font-mono text-sm text-[var(--ember)] shrink-0 tabular">
                  {w.weight_pct}%
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 surface-card rounded-xl p-6 space-y-4">
          <h2 className="font-display text-2xl text-[var(--fg)]">Risk grade bands</h2>
          <div className="divide-y divide-[var(--border)] text-xs font-mono">
            {card.grade_bands.map((g) => (
              <div key={g.grade} className="py-2.5 flex items-center justify-between">
                <span className="text-[var(--fg)] font-medium w-10">{g.grade}</span>
                <span className="text-[var(--fg-muted)] tabular">{g.score_range}</span>
                <span className="font-sans text-[var(--fg-subtle)]">{g.band}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Feature Definitions Table */}
      <div className="surface-card rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--border)]">
          <h2 className="font-display text-2xl text-[var(--fg)]">Model feature definitions</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--bg-elevated)] text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--fg-subtle)]">
                <th className="py-2.5 px-6">Feature Key</th>
                <th className="py-2.5 px-4">Business Definition</th>
                <th className="py-2.5 px-6 text-right">Direction</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {card.features.map((f) => (
                <tr key={f.name}>
                  <td className="py-3 px-6 font-mono text-[var(--fg)]">{f.name}</td>
                  <td className="py-3 px-4 text-[var(--fg-muted)]">{f.label}</td>
                  <td className="py-3 px-6 text-right font-mono">
                    <span
                      style={{
                        color:
                          f.direction === "Protective factor"
                            ? "var(--status-good)"
                            : "var(--ember)",
                      }}
                    >
                      {f.direction}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Assumptions & Calibration Limitations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="surface-card rounded-xl p-6 space-y-3">
          <h2 className="font-display text-2xl text-[var(--fg)]">
            Proxy-label assumptions
          </h2>
          <ul className="space-y-2.5 text-xs text-[var(--fg-muted)] leading-relaxed">
            {card.proxy_label_assumptions.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--fg-subtle)] mt-1.5 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="surface-card rounded-xl p-6 space-y-3">
          <h2 className="font-display text-2xl text-[var(--fg)]">
            Calibration limitations
          </h2>
          <ul className="space-y-2.5 text-xs text-[var(--fg-muted)] leading-relaxed">
            {card.calibration_limitations.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--ember)] mt-1.5 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Production Roadmap */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-[var(--status-good)]" />
          <h2 className="font-display text-3xl text-[var(--fg)]">Production roadmap</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {card.production_roadmap.map((stage) => (
            <div key={stage.phase} className="surface-card rounded-xl p-5 space-y-3">
              <p className="font-mono text-xs text-[var(--fg)] font-medium">{stage.phase}</p>
              <ul className="space-y-2 text-xs text-[var(--fg-muted)]">
                {stage.items.map((it) => (
                  <li key={it} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[var(--fg-subtle)] shrink-0 mt-0.5" />
                    <span>{it}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-[var(--border)]">
        <p className="text-xs text-[var(--fg-muted)]">
          Ready to test the underwriting pipeline live?
        </p>
        <div className="flex items-center gap-3">
          <Link
            href="/portfolio"
            className="h-9 px-4 rounded-full border border-[var(--border-strong)] text-xs text-[var(--fg)] inline-flex items-center"
          >
            Browse portfolio
          </Link>
          <Link
            href="/onboarding"
            className="h-9 px-4 rounded-full text-xs font-medium inline-flex items-center gap-1.5"
            style={{ backgroundColor: "var(--cta-bg)", color: "var(--cta-fg)" }}
          >
            Open sandbox
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
