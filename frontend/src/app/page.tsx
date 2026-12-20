import React from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  BasaltPeakBackdrop,
  EmberOrbBackdrop,
  HeroMineralFlanks,
} from "@/components/mineral-visuals";

const FEATURES = [
  {
    icon: Activity,
    title: "Cash-flow & working capital",
    description:
      "Operating inflow/outflow reconciliation, cash runway coverage, inflow volatility, CCC days, gap estimation, and recommended credit limits.",
    href: "/dashboard/MSME-1042",
  },
  {
    icon: TrendingUp,
    title: "Revenue forecasting",
    description:
      "Six-month damped trend and seasonal projections with expanding 90% confidence intervals drawn directly alongside historical sales.",
    href: "/dashboard/MSME-1042",
  },
  {
    icon: ShieldCheck,
    title: "Default-risk scoring",
    description:
      "Transparent 0–100 credit readiness score mapped to A/B/C/D grades and Probability of Default from a deterministic proxy classifier.",
    href: "/portfolio",
  },
  {
    icon: Sparkles,
    title: "Explainability & reason codes",
    description:
      "SHAP-style positive and negative driver attribution paired with plain-language loan-officer reason codes and anomaly flags.",
    href: "/explain/MSME-1042",
  },
  {
    icon: SlidersHorizontal,
    title: "What-if scenario simulator",
    description:
      "Live sliders for payment delay, revenue shock, top-customer loss, and debt terms—watch a +15d lag flip the risk grade in real time.",
    href: "/simulate/MSME-1042",
  },
  {
    icon: AlertTriangle,
    title: "Early-warning indicators",
    description:
      "Automated rules surfacing >60-day aging, customer concentration, MoM credit drops, bounced payments, and GST mismatches.",
    href: "/dashboard/MSME-1156",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Consent",
    detail: "Generate a time-bound, purpose-scoped simulated Account Aggregator artifact covering bank, GST, invoice, and sales feeds.",
  },
  {
    step: "02",
    title: "Validate",
    detail: "Normalize CSV/JSON uploads or preset ledgers, check missing months, currency formats, and GST-vs-bank turnover variance.",
  },
  {
    step: "03",
    title: "Assess",
    detail: "Run cash-flow analytics, working-capital gap formulas, 6-month revenue forecast with CI bands, PD model, and EWS triggers.",
  },
  {
    step: "04",
    title: "Explain",
    detail: "Inspect point-level positive and negative risk drivers alongside structured investigation findings—never a black box.",
  },
  {
    step: "05",
    title: "Simulate",
    detail: "Stress-test receivable delays, top-buyer attrition, and interest rate shifts against the underwriting baseline.",
  },
];

export default function LandingPage() {
  return (
    <div className="relative">
      {/* HERO */}
      <section className="relative pt-16 sm:pt-24 pb-20 sm:pb-28 overflow-hidden">
        <HeroMineralFlanks />

        <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--border)] bg-[var(--panel-glass)] backdrop-blur-md text-[11px] font-mono text-[var(--fg-muted)] mb-7">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--ember)]" />
              CredPulse • CONSENT-FIRST MSME CREDIT PROTOTYPE
            </div>

            <h1 className="font-display text-5xl sm:text-7xl lg:text-[82px] leading-[0.98] text-[var(--fg)] tracking-[-0.03em]">
              The all-in-one underwriting sandbox for MSME credit.
            </h1>

            <p className="mt-6 text-sm sm:text-base text-[var(--fg-muted)] leading-relaxed max-w-xl mx-auto">
              Consent-based financial data → health assessment → credit readiness → explainable
              risk → what-if simulation. Built for calm, transparent credit decisions.
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                href="/onboarding"
                className="inline-flex items-center gap-2 h-11 px-6 rounded-full text-sm font-medium transition-opacity hover:opacity-90"
                style={{ backgroundColor: "var(--cta-bg)", color: "var(--cta-fg)" }}
              >
                Open sandbox
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/model-card"
                className="inline-flex items-center gap-2 h-11 px-6 rounded-full border border-[var(--border-strong)] bg-[var(--panel-glass)] text-sm text-[var(--fg)] hover:border-[var(--fg-muted)] transition-colors"
              >
                View model card
              </Link>
            </div>
          </div>

          {/* Floating Real-UI Product Preview Mockup */}
          <div className="mt-14 sm:mt-16 mx-auto max-w-5xl">
            <div className="glass-card rounded-xl overflow-hidden shadow-[0_32px_90px_var(--rock-shadow)]">
              {/* Mockup window topbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[var(--border)] bg-[var(--panel)]/80">
                <div className="flex items-center gap-3">
                  <div className="w-2.5 h-2.5 rounded-full bg-[var(--ember)]" />
                  <span className="font-mono text-xs text-[var(--fg)]">Apex Textiles</span>
                  <span className="text-[11px] text-[var(--fg-subtle)] hidden sm:inline">
                    MSME-1042 • Manufacturing • ₹15.0L requested
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-mono">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[var(--status-good-border)] bg-[var(--status-good-bg)] text-[var(--status-good)]">
                    <ShieldCheck className="w-3 h-3" />
                    AA-SIM-8831 • 24h
                  </span>
                  <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full border border-[var(--border)] text-[var(--fg-subtle)]">
                    Simulated
                  </span>
                </div>
              </div>

              {/* Mockup grid body */}
              <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[var(--border)]">
                {/* Left score column */}
                <div className="md:col-span-4 p-6 flex flex-col justify-between gap-5">
                  <div>
                    <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
                      Credit Readiness Score
                    </p>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="font-display text-6xl text-[var(--fg)] leading-none tabular">
                        74
                      </span>
                      <span className="text-xs font-mono text-[var(--fg-subtle)]">/100</span>
                      <span className="ml-auto px-2.5 py-0.5 rounded-full border border-[var(--border-strong)] text-xs font-mono text-[var(--fg)]">
                        Grade B+
                      </span>
                    </div>
                    <div className="mt-4 h-1.5 w-full rounded-full bg-[var(--border)] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: "74%", backgroundColor: "var(--ember)" }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-4 border-t border-[var(--border)]">
                    <div>
                      <p className="text-[10px] font-mono uppercase tracking-[0.1em] text-[var(--fg-subtle)]">
                        Prob. of Default
                      </p>
                      <p className="mt-1 font-mono text-lg text-[var(--fg)] tabular">11.0%</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-mono uppercase tracking-[0.1em] text-[var(--fg-subtle)]">
                        Cash Runway
                      </p>
                      <p className="mt-1 font-mono text-lg text-[var(--fg)] tabular">4.2 mo</p>
                    </div>
                  </div>
                </div>

                {/* Middle cash-flow mini SVG chart */}
                <div className="md:col-span-5 p-6 flex flex-col justify-between gap-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
                        6M Revenue Forecast & CI
                      </p>
                      <p className="mt-1 font-mono text-xl text-[var(--fg)] tabular">
                        ₹21.0L <span className="text-xs text-[var(--fg-subtle)]">Jan &apos;26</span>
                      </p>
                    </div>
                    <span className="text-[11px] font-mono text-[var(--fg-muted)]">
                      ±₹1.5L band
                    </span>
                  </div>

                  <svg
                    viewBox="0 0 360 110"
                    className="w-full h-24 overflow-visible"
                    aria-label="Preview revenue forecast band"
                  >
                    <defs>
                      <linearGradient id="previewBand" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#FF5A1F" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="#FF5A1F" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>
                    <line x1="0" y1="28" x2="360" y2="28" stroke="var(--chart-grid)" strokeDasharray="3 3" />
                    <line x1="0" y1="68" x2="360" y2="68" stroke="var(--chart-grid)" strokeDasharray="3 3" />
                    <path
                      d="M140 56 L190 42 L240 46 L290 34 L348 22 L348 76 L290 80 L240 84 L190 74 L140 72 Z"
                      fill="url(#previewBand)"
                    />
                    <path
                      d="M10 74 L55 68 L100 60 L140 64"
                      fill="none"
                      stroke="var(--fg-muted)"
                      strokeWidth="1.8"
                    />
                    <path
                      d="M140 64 L190 58 L240 65 L290 56 L348 48"
                      fill="none"
                      stroke="var(--ember)"
                      strokeWidth="2.2"
                      strokeDasharray="5 4"
                    />
                    <circle cx="140" cy="64" r="3" fill="var(--fg)" />
                    <circle cx="348" cy="48" r="3.5" fill="var(--ember)" />
                  </svg>

                  <div className="flex items-center justify-between text-[11px] font-mono text-[var(--fg-subtle)]">
                    <span>Net CF: ₹1.85L/mo</span>
                    <span>CCC: 48 days</span>
                    <span>Rec. Limit: ₹12.0L</span>
                  </div>
                </div>

                {/* Right EWS + drivers column */}
                <div className="md:col-span-3 p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
                      Early Warning
                    </p>
                    <div className="p-3 rounded-lg border border-[var(--status-risk-border)] bg-[var(--status-risk-bg)]">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase font-medium text-[var(--status-risk)]">
                          HIGH • DELAYED
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[var(--fg)] leading-snug">
                        Top buyer delayed payment by 22 days.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs pt-2 border-t border-[var(--border)]">
                    <p className="flex items-center justify-between text-[var(--fg-muted)]">
                      <span>GST regularity</span>
                      <span className="font-mono text-[var(--status-good)]">+12</span>
                    </p>
                    <p className="flex items-center justify-between text-[var(--fg-muted)]">
                      <span>Client conc. 62%</span>
                      <span className="font-mono text-[var(--status-risk)]">-11</span>
                    </p>
                    <Link
                      href="/dashboard/MSME-1042"
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-mono text-[var(--fg)] hover:text-[var(--ember)] transition-colors"
                    >
                      Inspect live assessment <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TRUST STRIP */}
      <section className="border-y border-[var(--border)] bg-[var(--bg-elevated)]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-6 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          {[
            "Synthetic data",
            "Consent-first design",
            "Explainable by default",
            "Built for MSME underwriting",
          ].map((item) => (
            <div
              key={item}
              className="text-xs sm:text-[13px] font-mono uppercase tracking-[0.1em] text-[var(--fg-muted)]"
            >
              {item}
            </div>
          ))}
        </div>
      </section>

      {/* EDITORIAL SPOTLIGHT (2-column moodboard-inspired visual cards) */}
      <section id="product" className="mx-auto max-w-6xl px-5 sm:px-8 py-20 sm:py-28">
        <div className="max-w-2xl mb-12">
          <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--fg-subtle)] mb-3">
            Platform architecture
          </p>
          <h2 className="font-display text-4xl sm:text-5xl text-[var(--fg)] leading-[1.06]">
            Clarity from raw ledgers to committee-ready risk grades.
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Card 1: Ember orb visual */}
          <div className="flex flex-col">
            <div className="relative h-80 sm:h-96 rounded-xl border border-[var(--border)] overflow-hidden bg-[#070707]">
              <EmberOrbBackdrop className="w-full h-full" />
              <div className="absolute inset-0 flex items-center justify-center p-6">
                <div className="w-full max-w-sm rounded-lg border border-white/15 bg-black/55 backdrop-blur-xl px-5 py-4">
                  <div className="flex items-center justify-between text-xs text-white/80 font-mono mb-3">
                    <span>Simulating +15d receivable lag</span>
                    <span className="text-[#FF5A1F]">LIVE</span>
                  </div>
                  <div className="flex items-end gap-1.5 h-8">
                    {[28, 42, 34, 58, 72, 46, 84, 62, 48, 36, 52, 68, 40, 28, 44, 60].map(
                      (h, idx) => (
                        <div
                          key={idx}
                          className="flex-1 rounded-full"
                          style={{
                            height: `${h}%`,
                            backgroundColor: idx === 6 ? "#FF5A1F" : "rgba(244,241,234,0.65)",
                          }}
                        />
                      )
                    )}
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between text-[11px] font-mono text-white/75">
                    <span>Grade B+ → B</span>
                    <span>PD 11% → 17%</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-6 space-y-2.5">
              <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--ember)]">
                Interactive Demo
              </p>
              <h3 className="font-display text-3xl text-[var(--fg)]">
                Dynamic Stress Testing
              </h3>
              <p className="text-sm text-[var(--fg-muted)] leading-relaxed max-w-md">
                Shift payment delays, revenue shocks, top-customer loss, or debt tenure and see
                exact credit-score, PD, runway, and working-capital deltas immediately.
              </p>
              <Link
                href="/simulate/MSME-1042"
                className="mt-2 inline-flex items-center gap-1.5 h-9 px-4 rounded-full border border-[var(--border-strong)] text-xs text-[var(--fg)] hover:border-[var(--fg-muted)] transition-colors"
              >
                Open simulator
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Card 2: Mineral backdrop + glass portfolio table */}
          <div className="flex flex-col">
            <div className="relative h-80 sm:h-96 rounded-xl border border-[var(--border)] overflow-hidden bg-[#0c0c0c]">
              <div
                className="absolute inset-0 opacity-65"
                style={{
                  background:
                    "radial-gradient(circle at 60% 35%, #3A3631 0%, #161514 48%, #070707 100%)",
                }}
              />
              <div className="relative z-10 h-full flex items-center justify-center p-6">
                <div className="w-full max-w-sm rounded-lg border border-white/15 bg-black/60 backdrop-blur-xl p-5 text-white">
                  <div className="flex items-center justify-between text-[11px] font-mono text-white/60 mb-1">
                    <span>Portfolio Contrast</span>
                    <span>Synthetic Cohort</span>
                  </div>
                  <p className="font-display text-4xl leading-none tabular mb-4">8 MSMEs</p>
                  <div className="space-y-2.5 text-xs border-t border-white/10 pt-3">
                    {[
                      { name: "Veridian Cloud", grade: "A", score: "96", tone: "#4EC08C" },
                      { name: "Apex Textiles", grade: "B+", score: "74", tone: "#E29547" },
                      { name: "Sahyadri Cold Chain", grade: "D", score: "18", tone: "#FF5A1F" },
                    ].map((row) => (
                      <div key={row.name} className="flex items-center justify-between font-mono">
                        <span className="text-white/85 font-sans">{row.name}</span>
                        <div className="flex items-center gap-3 tabular">
                          <span className="text-white/60">{row.score}/100</span>
                          <span style={{ color: row.tone }} className="w-6 text-right">
                            {row.grade}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-6 space-y-2.5">
              <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--fg-subtle)]">
                Preloaded Contrast
              </p>
              <h3 className="font-display text-3xl text-[var(--fg)]">
                Healthy vs Stressed Cohort
              </h3>
              <p className="text-sm text-[var(--fg-muted)] leading-relaxed max-w-md">
                Compare clean recurring-revenue services against stretched textile, auto-parts,
                and agri-logistics borrowers across eight realistic sector profiles.
              </p>
              <Link
                href="/portfolio"
                className="mt-2 inline-flex items-center gap-1.5 h-9 px-4 rounded-full border border-[var(--border-strong)] text-xs text-[var(--fg)] hover:border-[var(--fg-muted)] transition-colors"
              >
                Explore portfolio
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SIX CAPABILITY CARDS */}
      <section className="mx-auto max-w-6xl px-5 sm:px-8 pb-20 sm:pb-24">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[var(--border)]">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <Link
                key={feat.title}
                href={feat.href}
                className="group p-7 border-r border-b border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--panel)] transition-colors flex flex-col justify-between gap-8"
              >
                <div className="space-y-4">
                  <div className="w-9 h-9 rounded-lg border border-[var(--border)] flex items-center justify-center text-[var(--fg-muted)] group-hover:text-[var(--ember)] group-hover:border-[var(--ember)] transition-colors">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="font-display text-2xl text-[var(--fg)]">{feat.title}</h3>
                  <p className="text-xs leading-relaxed text-[var(--fg-muted)]">
                    {feat.description}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[var(--fg-subtle)] group-hover:text-[var(--fg)] transition-colors">
                  Open view <ArrowRight className="w-3 h-3" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* WORKFLOW SPLIT SECTION (echoing moodboard image 3) */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-5 sm:px-8 py-16 sm:py-24">
        <h2 className="font-display text-4xl sm:text-5xl text-[var(--fg)] mb-12">
          Built for auditable underwriting
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Basalt peak visual + floating import/consent card */}
          <div className="lg:col-span-6 relative rounded-xl border border-[var(--border)] overflow-hidden aspect-square max-h-[480px] w-full">
            <BasaltPeakBackdrop className="w-full h-full" />
            <div className="absolute inset-0 flex items-center justify-center p-6">
              <div className="w-full max-w-[290px] rounded-xl border border-white/20 bg-black/55 backdrop-blur-xl p-6 text-center text-white shadow-2xl">
                <div className="mx-auto w-10 h-10 rounded-full border border-white/20 bg-white/10 flex items-center justify-center mb-4">
                  <FileSpreadsheet className="w-4 h-4 text-[#FF5A1F]" />
                </div>
                <p className="text-sm font-medium">Ingest in seconds</p>
                <p className="mt-1.5 text-xs text-white/65 leading-relaxed">
                  Load a preset MSME profile or upload CSV/JSON bank, GST, and sales feeds.
                </p>
                <Link
                  href="/onboarding"
                  className="mt-5 inline-flex w-full h-9 items-center justify-center rounded-full border border-white/25 bg-white/10 text-xs font-medium text-white hover:bg-white/20 transition-colors"
                >
                  Open consent flow
                </Link>
              </div>
            </div>
          </div>

          {/* Stacked hairline workflow steps */}
          <div className="lg:col-span-6 divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
            {WORKFLOW_STEPS.map((item, idx) => (
              <div key={item.step} className="py-5 first:pt-4">
                <div className="flex items-baseline justify-between gap-4">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-[11px] text-[var(--ember)]">{item.step}</span>
                    <h3 className="text-base font-medium text-[var(--fg)]">{item.title}</h3>
                  </div>
                  {idx === 0 && (
                    <span className="h-0.5 w-16 bg-[var(--fg)] hidden sm:inline-block" />
                  )}
                </div>
                <p className="mt-2 pl-7 text-xs sm:text-[13px] leading-relaxed text-[var(--fg-muted)]">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CONSENT ARTIFACT STRIP */}
      <section className="mx-auto max-w-6xl px-5 sm:px-8 py-12">
        <div className="surface-card rounded-xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--status-good)]">
              <Lock className="w-3.5 h-3.5" />
              Active Simulated Consent Artifact
            </div>
            <p className="font-mono text-sm sm:text-base text-[var(--fg)] break-words">
              Consent ID: AA-SIM-8831 <span className="text-[var(--fg-subtle)]">|</span> Purpose:
              Credit Assessment <span className="text-[var(--fg-subtle)]">|</span> Expiry: 24h
            </p>
          </div>
          <Link
            href="/onboarding"
            className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-full border border-[var(--border-strong)] text-xs font-medium text-[var(--fg)] hover:border-[var(--ember)] transition-colors shrink-0"
          >
            Generate new consent
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* LIMITATIONS SECTION */}
      <section className="mx-auto max-w-6xl px-5 sm:px-8 py-14">
        <div className="border-t border-[var(--border)] pt-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 space-y-2">
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--ember)]">
              Transparency & Limits
            </p>
            <h2 className="font-display text-3xl text-[var(--fg)]">
              Owning our sandbox assumptions.
            </h2>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              {
                title: "Synthetic test data",
                body: "All financial series, invoice aging, and default labels are deterministically generated for prototype demonstrations.",
              },
              {
                title: "Simulated consent ledger",
                body: "AA-SIM artifacts mimic RBI Account Aggregator consent semantics locally in SQLite without real FIP data pulls.",
              },
              {
                title: "No live GST / bank APIs",
                body: "No external GSTN, bureau (CIBIL), or core-banking integrations are queried in this MVP build.",
              },
              {
                title: "Not a real lending decision",
                body: "Production deployment requires calibrated vintage NPA data, OOT validation, governance, and live API rails.",
              },
            ].map((lim) => (
              <div key={lim.title} className="surface-card rounded-lg p-5 space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-medium text-[var(--fg)]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[var(--fg-subtle)]" />
                  {lim.title}
                </div>
                <p className="text-xs leading-relaxed text-[var(--fg-muted)]">{lim.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
