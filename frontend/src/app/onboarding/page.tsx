"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileJson,
  Landmark,
  ReceiptText,
  ShieldCheck,
  ShoppingBag,
  Upload,
} from "lucide-react";
import { apiCreateConsent, apiPortfolio, apiUploadFile } from "@/lib/api";
import { FALLBACK_PORTFOLIO, makeConsentFallback } from "@/lib/fallback-data";
import { formatINRCompact, healthBadgeClasses } from "@/lib/format";
import type { ConsentRecord, PortfolioItem } from "@/lib/types";

const CONSENT_CARDS = [
  {
    key: "bank_transactions",
    title: "Bank Transactions",
    source: "Account Aggregator (Simulated)",
    purpose: "Cash-flow, volatility, bounces & runway",
    icon: Landmark,
  },
  {
    key: "gst_statutory",
    title: "GST & Statutory",
    source: "GSTN GSTR-1 / 3B (Simulated)",
    purpose: "Filing regularity & turnover reconciliation",
    icon: ShieldCheck,
  },
  {
    key: "invoices",
    title: "Invoice Ledger",
    source: "ERP / Tally Feed (Simulated)",
    purpose: "Receivable aging, delays & concentration",
    icon: ReceiptText,
  },
  {
    key: "sales",
    title: "Sales Register",
    source: "POS / Billing Export (Simulated)",
    purpose: "Revenue trend & 6-month CI forecast",
    icon: ShoppingBag,
  },
] as const;

export default function OnboardingPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"preset" | "upload">("preset");
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>(FALLBACK_PORTFOLIO);
  const [selectedId, setSelectedId] = useState<string>("MSME-1042");
  const [selectedScopes, setSelectedScopes] = useState<string[]>([
    "bank_transactions",
    "gst_statutory",
    "invoices",
    "sales",
  ]);
  const [consent, setConsent] = useState<ConsentRecord>(() =>
    makeConsentFallback("CONSENT-AA-8831", "MSME-1042", "Credit Assessment", 24, undefined, true)
  );
  const [file, setFile] = useState<File | null>(null);
  const [uploadName, setUploadName] = useState("");
  const [uploadSector, setUploadSector] = useState("Manufacturing");
  const [uploadLoan, setUploadLoan] = useState("1500000");
  const [error, setError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    apiPortfolio().then(({ items }) => setPortfolio(items));
  }, []);

  const toggleScope = (key: string) => {
    setSelectedScopes((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleGenerateConsent = async (targetId = selectedId) => {
    setError(null);
    if (selectedScopes.length === 0) {
      setError("Select at least one data consent scope to generate an artifact.");
      return;
    }
    const { record } = await apiCreateConsent({
      msme_id: targetId,
      purpose: "Credit Assessment",
      expiry_hours: 24,
      scopes: selectedScopes,
    });
    setConsent(record);
  };

  const handleRunAssessment = async () => {
    setError(null);
    setUploadSuccess(null);
    if (selectedScopes.length === 0) {
      setError("Please grant at least one consent scope before running assessment.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "preset") {
        const { record } = await apiCreateConsent({
          msme_id: selectedId,
          purpose: "Credit Assessment",
          expiry_hours: 24,
          scopes: selectedScopes,
        });
        setConsent(record);
        router.push(`/dashboard/${selectedId}?consent=${encodeURIComponent(record.consent_id)}`);
        return;
      }

      if (!file) {
        setError("Please select a .csv or .json file before running assessment.");
        return;
      }

      const ext = file.name.toLowerCase();
      if (!ext.endsWith(".csv") && !ext.endsWith(".json")) {
        setError("Unsupported file type. Upload a valid .csv or .json ledger file.");
        return;
      }

      const fd = new FormData();
      fd.append("file", file);
      if (uploadName.trim()) fd.append("name", uploadName.trim());
      if (uploadSector.trim()) fd.append("sector", uploadSector.trim());
      if (uploadLoan.trim()) fd.append("loan_requested", uploadLoan.trim());

      const res = await apiUploadFile(fd);
      setConsent(res.consent);
      setUploadSuccess(`Validated ${res.months_ingested} monthly periods for ${res.name}.`);
      router.push(`/dashboard/${res.msme_id}?consent=${encodeURIComponent(res.consent.consent_id)}`);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Upload validation failed. Ensure FastAPI backend is running on localhost:8000 or use a preset profile.";
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadSampleCsv = () => {
    const csv = `month,revenue,inflow,outflow,gst_declared,bounced_count
2025-07,1850000,1790000,1520000,1830000,0
2025-08,1920000,1860000,1580000,1900000,0
2025-09,1980000,1910000,1640000,1960000,0
2025-10,2140000,2060000,1730000,2110000,0
2025-11,2030000,1940000,1680000,2010000,0
2025-12,2160000,2080000,1750000,2140000,0`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sample_msme.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8 py-12 sm:py-16 space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[var(--border)]">
        <div className="space-y-3 max-w-2xl">
          <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--ember)]">
            Step 01 — Onboarding & Consent
          </p>
          <h1 className="font-display text-4xl sm:text-6xl text-[var(--fg)] leading-[1.02]">
            Authorize data feeds & start assessment.
          </h1>
          <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
            Pick a preloaded synthetic MSME profile for instant demo contrast, or upload your own
            CSV/JSON monthly ledger. Consent artifacts are simulated locally for 24 hours.
          </p>
        </div>

        {/* Mode switch */}
        <div className="inline-flex shrink-0 p-1 rounded-full border border-[var(--border)] bg-[var(--panel)] self-start">
          <button
            type="button"
            onClick={() => {
              setMode("preset");
              setError(null);
            }}
            className={`px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              mode === "preset"
                ? "bg-[var(--cta-bg)] text-[var(--cta-fg)]"
                : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
            }`}
          >
            Preset MSME
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("upload");
              setError(null);
            }}
            className={`px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              mode === "upload"
                ? "bg-[var(--cta-bg)] text-[var(--cta-fg)]"
                : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
            }`}
          >
            Upload CSV / JSON
          </button>
        </div>
      </div>

      {/* Main split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Data input */}
        <div className="lg:col-span-7 space-y-6">
          {mode === "preset" ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-medium text-[var(--fg)]">Choose a synthetic MSME</h2>
                <span className="text-[11px] font-mono text-[var(--fg-subtle)]">
                  {portfolio.length} profiles loaded
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {portfolio.map((item) => {
                  const selected = selectedId === item.msme_id;
                  return (
                    <button
                      key={item.msme_id}
                      type="button"
                      onClick={() => {
                        setSelectedId(item.msme_id);
                        handleGenerateConsent(item.msme_id);
                      }}
                      className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                        selected
                          ? "border-[var(--ember)] bg-[var(--panel-soft)]"
                          : "border-[var(--border)] bg-[var(--panel)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-mono text-[11px] text-[var(--fg-subtle)]">
                          {item.msme_id}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-mono border ${healthBadgeClasses(
                            item.health_state
                          )}`}
                        >
                          {item.health_state}
                        </span>
                      </div>
                      <p className="mt-2 text-sm font-medium text-[var(--fg)]">{item.name}</p>
                      <p className="text-xs text-[var(--fg-muted)]">{item.sector}</p>
                      <div className="mt-3 pt-2.5 border-t border-[var(--border)] flex items-center justify-between text-[11px] font-mono text-[var(--fg-subtle)] tabular">
                        <span>Score {item.credit_readiness_score} ({item.risk_grade})</span>
                        <span>{formatINRCompact(item.loan_requested)}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="surface-card rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-medium text-[var(--fg)]">Upload CSV or JSON ledger</h2>
                  <p className="text-xs text-[var(--fg-muted)] mt-0.5">
                    Required columns: <code className="font-mono">month, revenue</code> (optional:{" "}
                    <code className="font-mono">inflow, outflow, gst_declared, bounced_count</code>)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadSampleCsv}
                  className="text-xs font-mono text-[var(--ember)] hover:underline cursor-pointer"
                >
                  Download sample CSV
                </button>
              </div>

              <label className="block rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--panel-soft)] p-8 text-center cursor-pointer hover:border-[var(--ember)] transition-colors">
                <input
                  type="file"
                  accept=".csv,.json,text/csv,application/json"
                  className="hidden"
                  onChange={(e) => {
                    const picked = e.target.files?.[0] || null;
                    setFile(picked);
                    setError(null);
                  }}
                />
                <Upload className="w-6 h-6 mx-auto text-[var(--fg-muted)] mb-3" />
                {file ? (
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-[var(--fg)] flex items-center justify-center gap-2">
                      <FileJson className="w-4 h-4 text-[var(--ember)]" />
                      {file.name}
                    </p>
                    <p className="text-xs font-mono text-[var(--fg-subtle)]">
                      {(file.size / 1024).toFixed(1)} KB • Ready for validation
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <p className="text-sm text-[var(--fg)]">Click to choose a .csv or .json file</p>
                    <p className="text-xs text-[var(--fg-subtle)]">
                      Minimum 2 monthly periods. Validated via FastAPI /api/upload.
                    </p>
                  </div>
                )}
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="space-y-1">
                  <span className="text-[11px] font-mono text-[var(--fg-subtle)] uppercase">
                    Entity Name
                  </span>
                  <input
                    type="text"
                    placeholder="e.g. Solstice MedTech"
                    value={uploadName}
                    onChange={(e) => setUploadName(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--fg)] focus:outline-none focus:border-[var(--ember)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-mono text-[var(--fg-subtle)] uppercase">
                    Sector
                  </span>
                  <input
                    type="text"
                    value={uploadSector}
                    onChange={(e) => setUploadSector(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--fg)] focus:outline-none focus:border-[var(--ember)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-mono text-[var(--fg-subtle)] uppercase">
                    Loan Request (₹)
                  </span>
                  <input
                    type="number"
                    min={100000}
                    step={50000}
                    value={uploadLoan}
                    onChange={(e) => setUploadLoan(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--fg)] font-mono focus:outline-none focus:border-[var(--ember)]"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Consent Scope Cards */}
          <div className="space-y-3 pt-2">
            <h2 className="text-sm font-medium text-[var(--fg)]">Data Consent Scopes</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {CONSENT_CARDS.map((card) => {
                const Icon = card.icon;
                const active = selectedScopes.includes(card.key);
                return (
                  <button
                    key={card.key}
                    type="button"
                    onClick={() => toggleScope(card.key)}
                    className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? "border-[var(--status-good-border)] bg-[var(--panel)]"
                        : "border-[var(--border)] bg-[var(--panel)] opacity-65 hover:opacity-100"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="w-8 h-8 rounded-lg border border-[var(--border)] flex items-center justify-center text-[var(--fg-muted)]">
                        <Icon className="w-4 h-4" />
                      </div>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                          active
                            ? "border-[var(--status-good-border)] bg-[var(--status-good-bg)] text-[var(--status-good)]"
                            : "border-[var(--border)] text-[var(--fg-subtle)]"
                        }`}
                      >
                        {active ? "GRANTED" : "PENDING"}
                      </span>
                    </div>
                    <p className="mt-3 text-sm font-medium text-[var(--fg)]">{card.title}</p>
                    <p className="text-[11px] font-mono text-[var(--fg-subtle)] mt-0.5">
                      {card.source}
                    </p>
                    <p className="text-xs text-[var(--fg-muted)] mt-2">{card.purpose}</p>
                    <div className="mt-3 pt-2 border-t border-[var(--border)] flex items-center justify-between text-[10px] font-mono text-[var(--fg-subtle)]">
                      <span>Purpose: Credit Assessment</span>
                      <span>Expiry: 24h</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Consent artifact & CTA panel */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
          <div className="surface-card rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[var(--status-good)]" />
                <span className="text-xs font-mono uppercase tracking-[0.12em] text-[var(--fg)]">
                  Consent Artifact
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] text-[var(--status-warn)]">
                SIMULATED
              </span>
            </div>

            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4 font-mono text-xs space-y-2.5">
              <div className="flex justify-between gap-2">
                <span className="text-[var(--fg-subtle)]">Consent ID</span>
                <span className="text-[var(--fg)]">{consent.display_id}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--fg-subtle)]">Registry Ref</span>
                <span className="text-[var(--fg-muted)]">{consent.consent_id}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--fg-subtle)]">Purpose</span>
                <span className="text-[var(--fg)]">{consent.purpose}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--fg-subtle)]">Expiry</span>
                <span className="text-[var(--fg)]">{consent.expiry}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--fg-subtle)]">Scopes Granted</span>
                <span className="text-[var(--status-good)]">{selectedScopes.length} / 4</span>
              </div>
            </div>

            <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
              <span className="font-mono text-[var(--fg)]">
                Consent ID: {consent.display_id}
              </span>{" "}
              | Purpose: Credit Assessment | Expiry: 24h. Revocable at any time in production via
              Account Aggregator callbacks.
            </p>

            {error && (
              <div className="p-3.5 rounded-lg border border-[var(--status-risk-border)] bg-[var(--status-risk-bg)] flex items-start gap-2.5 text-xs text-[var(--status-risk)]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {uploadSuccess && (
              <div className="p-3.5 rounded-lg border border-[var(--status-good-border)] bg-[var(--status-good-bg)] flex items-start gap-2.5 text-xs text-[var(--status-good)]">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{uploadSuccess}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleRunAssessment}
              disabled={busy}
              className="w-full h-11 rounded-full text-sm font-medium inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
              style={{ backgroundColor: "var(--cta-bg)", color: "var(--cta-fg)" }}
            >
              {busy ? "Validating & running pipeline..." : "Run assessment"}
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => handleGenerateConsent(selectedId)}
              className="w-full h-9 rounded-full border border-[var(--border)] text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
            >
              Refresh simulated consent ID
            </button>
          </div>

          <p className="text-[11px] font-mono text-[var(--fg-subtle)] px-1 leading-relaxed">
            Synthetic test data used; production requires calibrated vintage NPA data and live
            GST/AA APIs.
          </p>
        </div>
      </div>
    </div>
  );
}
