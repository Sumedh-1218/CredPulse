import { scoreToGrade, scoreToHealth } from "./format";
import type {
  AssessResponse,
  ConsentRecord,
  ModelCardResponse,
  PortfolioItem,
  SimulateRequest,
  SimulateResponse,
} from "./types";

// Deterministic local fallback dataset mirroring backend/app/synthetic_data.py
// so every route remains usable even if the FastAPI server is offline.

export const DISCLAIMER_TEXT =
  "Synthetic test data used; production requires calibrated vintage NPA data and live GST/AA APIs.";

export function makeConsentFallback(
  consentId = "CONSENT-AA-8831",
  msmeId = "MSME-1042",
  purpose = "Credit Assessment",
  expiryHours = 24,
  scopes = ["bank_transactions", "gst_statutory", "invoices", "sales"],
  staticTimestamp = false
): ConsentRecord {
  const shortCode = consentId.replace("CONSENT-AA-", "");
  const createdAt = staticTimestamp ? "2026-01-01T00:00:00.000Z" : new Date().toISOString();
  const expiresAt = staticTimestamp
    ? "2026-01-02T00:00:00.000Z"
    : new Date(Date.now() + expiryHours * 3600 * 1000).toISOString();
  const catalog = [
    ["bank_transactions", "Bank Transactions", "Account Aggregator (Simulated)"],
    ["gst_statutory", "GST & Statutory Filings", "GSTN API (Simulated)"],
    ["invoices", "Invoice Ledger", "ERP / Tally Export (Simulated)"],
    ["sales", "Sales Register", "POS / Billing Ledger (Simulated)"],
  ] as const;

  return {
    consent_id: consentId,
    display_id: `AA-SIM-${shortCode}`,
    msme_id: msmeId,
    purpose,
    expiry: `${expiryHours}h`,
    expires_at: expiresAt,
    created_at: createdAt,
    status: "ACTIVE",
    simulated: true,
    scopes: catalog.map(([category, label, source]) => ({
      category,
      label,
      status: scopes.includes(category) ? "GRANTED" : "PENDING",
      purpose,
      expiry: `${expiryHours}h`,
      source,
    })),
  };
}

export const FALLBACK_PORTFOLIO: PortfolioItem[] = [
  {
    msme_id: "MSME-1001",
    name: "Veridian Cloud Systems",
    sector: "IT Services",
    location: "Bengaluru, KA",
    loan_requested: 2500000,
    health_state: "Healthy",
    credit_readiness_score: 88,
    risk_grade: "A",
    probability_of_default: 0.04,
    net_monthly_cashflow: 923000,
    cash_runway_months: 6.3,
    early_warning_count: 0,
    high_severity_count: 0,
    featured_demo: true,
    summary:
      "B2B SaaS implementation & managed cloud partner with multi-year recurring contracts and clean GST compliance.",
  },
  {
    msme_id: "MSME-1042",
    name: "Apex Textiles",
    sector: "Manufacturing",
    location: "Tiruppur, TN",
    loan_requested: 1500000,
    health_state: "Stressed",
    credit_readiness_score: 74,
    risk_grade: "B+",
    probability_of_default: 0.11,
    net_monthly_cashflow: 185000,
    cash_runway_months: 4.2,
    early_warning_count: 2,
    high_severity_count: 2,
    featured_demo: true,
    summary:
      "Cotton knitwear manufacturer supplying two domestic retail chains; solid GST discipline but elevated buyer concentration and delayed receivables.",
  },
  {
    msme_id: "MSME-1088",
    name: "Narmada Kirana Distributors",
    sector: "Kirana Distributor",
    location: "Indore, MP",
    loan_requested: 1200000,
    health_state: "Healthy",
    credit_readiness_score: 82,
    risk_grade: "A-",
    probability_of_default: 0.06,
    net_monthly_cashflow: 318000,
    cash_runway_months: 5.2,
    early_warning_count: 0,
    high_severity_count: 0,
    featured_demo: false,
    summary:
      "Fast-turning FMCG wholesale distributor serving 380+ neighborhood kirana stores with tight receivable cycles.",
  },
  {
    msme_id: "MSME-1104",
    name: "Kaveri Auto Precision",
    sector: "Auto Parts",
    location: "Pune, MH",
    loan_requested: 3000000,
    health_state: "Stressed",
    credit_readiness_score: 64,
    risk_grade: "B",
    probability_of_default: 0.17,
    net_monthly_cashflow: 81000,
    cash_runway_months: 3.2,
    early_warning_count: 4,
    high_severity_count: 1,
    featured_demo: false,
    summary:
      "Tier-2 CNC machined automotive components supplier facing stretched OEM receivable windows and moderate capex strain.",
  },
  {
    msme_id: "MSME-1156",
    name: "Sahyadri Cold Chain",
    sector: "Logistics",
    location: "Nashik, MH",
    loan_requested: 1800000,
    health_state: "High-Risk",
    credit_readiness_score: 43,
    risk_grade: "C",
    probability_of_default: 0.36,
    net_monthly_cashflow: -98000,
    cash_runway_months: 2.3,
    early_warning_count: 6,
    high_severity_count: 5,
    featured_demo: false,
    summary:
      "Temperature-controlled agri-logistics fleet experiencing diesel cost pressure, late GST filings, and two months of negative operating cash flow.",
  },
  {
    msme_id: "MSME-1203",
    name: "Deccan BioPack",
    sector: "Packaging",
    location: "Hyderabad, TS",
    loan_requested: 2200000,
    health_state: "Healthy",
    credit_readiness_score: 80,
    risk_grade: "A-",
    probability_of_default: 0.07,
    net_monthly_cashflow: 388000,
    cash_runway_months: 5.6,
    early_warning_count: 0,
    high_severity_count: 0,
    featured_demo: false,
    summary:
      "Compostable food-grade packaging manufacturer with diversified QSR clients, healthy margins, and steady seasonal uplift.",
  },
  {
    msme_id: "MSME-1247",
    name: "Vindhya Solar Components",
    sector: "CleanTech Mfg",
    location: "Ahmedabad, GJ",
    loan_requested: 3500000,
    health_state: "Stressed",
    credit_readiness_score: 60,
    risk_grade: "B",
    probability_of_default: 0.21,
    net_monthly_cashflow: 140000,
    cash_runway_months: 3.4,
    early_warning_count: 4,
    high_severity_count: 1,
    featured_demo: false,
    summary:
      "Mounting structures and junction-box supplier with strong order book but lumpy EPC milestone billing and high inventory tie-up.",
  },
  {
    msme_id: "MSME-1290",
    name: "Malabar Spice Exports",
    sector: "Agri & Exports",
    location: "Kochi, KL",
    loan_requested: 1400000,
    health_state: "High-Risk",
    credit_readiness_score: 34,
    risk_grade: "D",
    probability_of_default: 0.46,
    net_monthly_cashflow: -163000,
    cash_runway_months: 1.3,
    early_warning_count: 7,
    high_severity_count: 6,
    featured_demo: false,
    summary:
      "Specialty spice processor hit by commodity price swings, multiple cheque returns, missed GST returns, and severe concentration risk.",
  },
];

export function getFallbackAssessment(msmeId: string, consentId?: string): AssessResponse {
  const item = FALLBACK_PORTFOLIO.find((p) => p.msme_id === msmeId) || FALLBACK_PORTFOLIO[1];
  const isApex = item.msme_id === "MSME-1042";
  const isHealthy = item.health_state === "Healthy";
  const isHighRisk = item.health_state === "High-Risk";
  const cid = consentId || (isApex ? "CONSENT-AA-8831" : `CONSENT-AA-${item.msme_id.slice(-4)}`);
  const consent = makeConsentFallback(cid, item.msme_id, "Credit Assessment", 24, undefined, true);

  const baseRev = isApex ? 2090000 : isHealthy ? 3200000 : 1850000;
  const cycleDays = isApex ? 48 : isHealthy ? 22 : isHighRisk ? 92 : 66;
  const estGap = isApex
    ? 620000
    : Math.round((baseRev * 12 * (cycleDays / 365) * 0.68) / 10000) * 10000;
  const recLimit = isApex
    ? 1200000
    : Math.round((Math.min(baseRev * 12 * 0.22, estGap * 1.15)) / 10000) * 10000;

  return {
    msme_id: item.msme_id,
    consent_id: cid,
    profile: {
      name: item.name,
      sector: item.sector,
      loan_requested: item.loan_requested,
      location: item.location,
      years_in_business: isHealthy ? 7 : isApex ? 6 : 4,
      employees: isHealthy ? 48 : isApex ? 64 : 32,
      gstin_masked: `29AABC${item.msme_id.slice(-2)}••••Z4`,
      summary: item.summary,
    },
    assessment: {
      credit_readiness_score: item.credit_readiness_score,
      risk_grade: item.risk_grade,
      probability_of_default: item.probability_of_default,
      cash_flow: {
        net_monthly_cashflow: item.net_monthly_cashflow,
        cash_runway_months: item.cash_runway_months,
        inflow_volatility: isHealthy ? "Low" : isHighRisk ? "High" : "Moderate",
        monthly_inflow: baseRev,
        monthly_outflow: baseRev - item.net_monthly_cashflow,
        cash_balance: isApex ? 777000 : isHealthy ? 3900000 : 340000,
        inflow_cv: isHealthy ? 0.05 : isHighRisk ? 0.19 : 0.09,
        top_customer_share_pct: isApex ? 62 : isHealthy ? 21 : isHighRisk ? 64 : 49,
      },
      revenue_forecast: isApex
        ? [
            { month: "2026-01", predicted_revenue: 2100000, lower: 1950000, upper: 2250000 },
            { month: "2026-02", predicted_revenue: 2150000, lower: 1970000, upper: 2330000 },
            { month: "2026-03", predicted_revenue: 2110000, lower: 1900000, upper: 2320000 },
            { month: "2026-04", predicted_revenue: 2180000, lower: 1930000, upper: 2430000 },
            { month: "2026-05", predicted_revenue: 2140000, lower: 1860000, upper: 2420000 },
            { month: "2026-06", predicted_revenue: 2230000, lower: 1910000, upper: 2550000 },
          ]
        : [1, 2, 3, 4, 5, 6].map((i) => {
            const mult = isHealthy ? 1 + i * 0.018 : isHighRisk ? 1 - i * 0.025 : 1 + i * 0.004;
            const pred = Math.round((baseRev * mult) / 10000) * 10000;
            const spread = Math.round((pred * (0.05 + i * 0.015)) / 10000) * 10000;
            return {
              month: `2026-0${i}`,
              predicted_revenue: pred,
              lower: Math.max(0, pred - spread),
              upper: pred + spread,
            };
          }),
      working_capital: {
        cycle_days: cycleDays,
        estimated_gap: estGap,
        recommended_limit: recLimit,
        dio_days: isApex ? 34 : isHealthy ? 14 : 42,
        dso_days: isApex ? 46 : isHealthy ? 28 : 68,
        dpo_days: isApex ? 32 : 22,
        annualized_turnover: baseRev * 12,
      },
      early_warnings: isHealthy
        ? [
            {
              severity: "LOW",
              code: "ALL_CLEAR",
              message: "No material early-warning triggers breached across bank, GST, and invoice checks.",
              metric_value: "Clear",
            },
          ]
        : isApex
        ? [
            {
              severity: "HIGH",
              code: "DELAYED_RECEIVABLES",
              message: "Top buyer delayed payment by 22 days.",
              metric_value: "22 days",
            },
            {
              severity: "HIGH",
              code: "CUSTOMER_CONCENTRATION",
              message: "Single counterparty accounts for 62% of billed revenue.",
              metric_value: "62%",
            },
          ]
        : [
            {
              severity: "HIGH",
              code: "DELAYED_RECEIVABLES",
              message: "Top buyer delayed payment beyond 35 days.",
              metric_value: "38 days",
            },
            {
              severity: "HIGH",
              code: "NEGATIVE_OCF_STREAK",
              message: "Negative operating cash flow observed in 2+ recent months.",
              metric_value: "3/6 mos",
            },
            {
              severity: "MEDIUM",
              code: "GST_IRREGULARITY",
              message: "GST-to-bank turnover divergence exceeds monitoring band.",
              metric_value: "14.2% var",
            },
          ],
      explainability: {
        positive_drivers: isApex
          ? ["Consistent GST filings", "Stable 6-month cash inflow"]
          : isHealthy
          ? ["Consistent GST filings", "Healthy liquidity buffer", "Zero payment bounces"]
          : ["Active banking footprint verified"],
        negative_drivers: isApex
          ? ["Invoice concentration: 62% from single client", "Rising inventory days"]
          : isHealthy
          ? ["No acute negative risk drivers detected"]
          : ["Rising debtor days", "Compressed operating margin", "GST vs bank variance"],
      },
    },
    health_state: item.health_state,
    simulated_data: true,
    disclaimer: DISCLAIMER_TEXT,
    model_engine: "Local deterministic fallback (start FastAPI for live ML)",
    explainability_method: "Deterministic log-odds attribution (SHAP-style)",
    consent,
    driver_details: isApex
      ? [
          { feature: "gst_ontime_ratio", label: "Consistent GST filings", reason_code: "Consistent GST filings (+12 pts)", points: 12, direction: "positive", value_display: "96% on-time" },
          { feature: "inflow_cv", label: "Stable 6-month cash inflow", reason_code: "Stable 6-month cash inflow (+10 pts)", points: 10, direction: "positive", value_display: "CV 0.03" },
          { feature: "top_customer_share_pct", label: "Invoice concentration: 62% from single client", reason_code: "Invoice concentration: 62% (+14% risk, -11 pts)", points: -11, direction: "negative", value_display: "62% top buyer" },
          { feature: "dso_days", label: "Rising debtor days", reason_code: "Rising debtor days (-9 pts)", points: -9, direction: "negative", value_display: "46 days" },
          { feature: "inventory_trend_days_delta", label: "Rising inventory days", reason_code: "Rising inventory days (-6 pts)", points: -6, direction: "negative", value_display: "+9d QoQ" },
          { feature: "bounced_count_6m", label: "Zero payment bounces", reason_code: "Zero payment bounces (+6 pts)", points: 6, direction: "positive", value_display: "0 in 6M" },
        ]
      : [
          { feature: "gst_ontime_ratio", label: isHealthy ? "Consistent GST filings" : "Irregular GST filings", reason_code: isHealthy ? "Consistent GST filings (+14 pts)" : "Irregular GST filings (-12 pts)", points: isHealthy ? 14 : -12, direction: isHealthy ? "positive" : "negative", value_display: isHealthy ? "100% on-time" : "67% on-time" },
          { feature: "inflow_cv", label: isHealthy ? "Stable 6-month cash inflow" : "Volatile monthly inflows", reason_code: isHealthy ? "Stable 6-month cash inflow (+11 pts)" : "Volatile monthly inflows (-9 pts)", points: isHealthy ? 11 : -9, direction: isHealthy ? "positive" : "negative", value_display: isHealthy ? "CV 0.05" : "CV 0.19" },
          { feature: "dso_days", label: isHealthy ? "Fast receivable turnover" : "Rising debtor days", reason_code: isHealthy ? "Fast receivable turnover (+9 pts)" : "Rising debtor days (-14 pts)", points: isHealthy ? 9 : -14, direction: isHealthy ? "positive" : "negative", value_display: isHealthy ? "29 days" : "68 days" },
        ],
    score_composition: [
      { component: "Default Risk (PD Model)", weight_pct: 40, raw_score: isHealthy ? 93 : isApex ? 80 : 35, weighted_points: isHealthy ? 37.2 : isApex ? 32.0 : 14.0, note: `Model PD ${(item.probability_of_default * 100).toFixed(0)}% mapped to inverse risk sub-score` },
      { component: "Cash-Flow Stability", weight_pct: 25, raw_score: isHealthy ? 88 : isApex ? 72 : 38, weighted_points: isHealthy ? 22.0 : isApex ? 18.0 : 9.5, note: `Runway ${item.cash_runway_months}m` },
      { component: "Working Capital Adequacy", weight_pct: 20, raw_score: isHealthy ? 84 : isApex ? 65 : 42, weighted_points: isHealthy ? 16.8 : isApex ? 13.0 : 8.4, note: `CCC ${cycleDays} days` },
      { component: "GST & Banking Compliance", weight_pct: 15, raw_score: isHealthy ? 94 : isApex ? 87 : 52, weighted_points: isHealthy ? 14.1 : isApex ? 13.1 : 7.8, note: "Synthetic reconciliation summary" },
    ],
    anomalies: isHealthy
      ? [
          {
            id: "ANM-CLR-01",
            category: "Reconciliation Check",
            severity: "LOW",
            finding: "Bank inflows, GST filings, and invoice aging reconcile within tolerance bands.",
            evidence: "GST-bank variance < 2% | 0 bounced payments",
            status: "Cleared",
            recommended_action: "Routine quarterly monitoring post-disbursal.",
          },
        ]
      : [
          {
            id: "ANM-REC-01",
            category: "Delayed Receivables",
            severity: "HIGH",
            finding: "Largest counterparty settlement lagged contracted terms.",
            evidence: `DSO ${isApex ? 46 : 68}d | Top buyer delayed ${isApex ? 22 : 38}d`,
            status: "Open Review",
            recommended_action: "Verify anchor buyer acceptance & cap invoice financing concentration.",
          },
          {
            id: "ANM-CONC-02",
            category: "Revenue Concentration",
            severity: isApex ? "HIGH" : "MEDIUM",
            finding: "Invoice ledger shows elevated single-client dependency.",
            evidence: `Top buyer share: ${isApex ? 62 : 59}%`,
            status: "Monitor",
            recommended_action: "Mandate buyer diversification covenant or collateral cover.",
          },
        ],
    cash_flow_history: [
      "2025-07",
      "2025-08",
      "2025-09",
      "2025-10",
      "2025-11",
      "2025-12",
    ].map((month, i) => {
      const rev = Math.round(baseRev * (0.94 + i * 0.015 + (i === 4 ? -0.04 : 0)));
      const inflow = Math.round(rev * (isApex ? 0.96 : 0.97));
      const outflow = inflow - item.net_monthly_cashflow + (i % 2 === 0 ? 12000 : -12000);
      return {
        month,
        revenue: rev,
        inflow,
        outflow,
        net_cashflow: inflow - outflow,
        gst_declared: Math.round(rev * 0.985),
        bounced_count: isHighRisk && i % 2 === 1 ? 1 : 0,
      };
    }),
    key_ratios: {
      dscr: isHealthy ? 2.4 : isApex ? 1.18 : 0.64,
      gst_ontime_pct: isHealthy ? 100 : isApex ? 96 : 67,
      gst_bank_variance_pct: isHealthy ? 1.1 : isApex ? 4.8 : 14.2,
      overdue_ratio_pct: isHealthy ? 3.8 : isApex ? 14.5 : 33.2,
      aged_60_plus_pct: isHealthy ? 0.6 : isApex ? 6.4 : 22.5,
      bounced_count_6m: isHighRisk ? 3 : 0,
    },
    _source: "local-fallback",
  };
}

function calcEmi(principal: number, annualRatePct: number, tenureMonths: number): number {
  const r = annualRatePct / 100 / 12;
  if (r <= 0 || tenureMonths <= 0) return Math.round(principal / Math.max(tenureMonths, 1));
  return Math.round((principal * r * (1 + r) ** tenureMonths) / ((1 + r) ** tenureMonths - 1));
}

export function runFallbackSimulation(req: SimulateRequest): SimulateResponse {
  const base = getFallbackAssessment(req.msme_id);
  const bScore = base.assessment.credit_readiness_score;
  const bPd = base.assessment.probability_of_default;
  const bCf = base.assessment.cash_flow.net_monthly_cashflow;
  const bRunway = base.assessment.cash_flow.cash_runway_months;
  const bCcc = base.assessment.working_capital.cycle_days;
  const bGap = base.assessment.working_capital.estimated_gap;
  const bLimit = base.assessment.working_capital.recommended_limit;
  const bGrade = base.assessment.risk_grade;

  const topShare = (base.assessment.cash_flow.top_customer_share_pct ?? 40) / 100;
  const avgInflow = base.assessment.cash_flow.monthly_inflow ?? Math.max(bCf * 4, 1500000);

  const baseEmi = calcEmi(base.profile.loan_requested, 12.5, 24);
  const scenEmi = calcEmi(base.profile.loan_requested, req.interest_rate_pct, req.tenure_months);
  const emiDelta = scenEmi - baseEmi;

  const totalRevDeltaPct = Math.max(-75, Math.min(40, req.revenue_shock_pct - req.top_customer_loss_pct * topShare));
  const newCcc = Math.max(5, Math.round(bCcc + req.payment_delay_days));
  const wcMult = Math.max(0.25, (newCcc / Math.max(bCcc, 15)) * (1 + totalRevDeltaPct / 200));
  const newGap = Math.round(Math.max(0, bGap * wcMult + Math.max(req.payment_delay_days, 0) * (avgInflow / 65)) / 10000) * 10000;

  const newCf = Math.round((bCf + avgInflow * (totalRevDeltaPct / 100) * 0.42 - req.payment_delay_days * (avgInflow / 30) * 0.085 - emiDelta * 0.45) / 1000) * 1000;
  const newRunway = Number(
    Math.max(
      0.3,
      Math.min(
        18,
        bRunway - req.payment_delay_days * 0.075 + totalRevDeltaPct * 0.055 - (emiDelta / Math.max(Math.abs(bCf), 100000)) * 0.85
      )
    ).toFixed(1)
  );

  const scoreDelayPen = req.payment_delay_days >= 0 ? req.payment_delay_days * 0.54 : req.payment_delay_days * 0.28;
  const scoreRevPen = totalRevDeltaPct < 0 ? -totalRevDeltaPct * 0.55 : -totalRevDeltaPct * 0.25;
  const scoreEmiPen = (emiDelta / Math.max(Math.abs(bCf), 100000)) * 18;
  const newScore = Math.max(12, Math.min(97, Math.round(bScore - scoreDelayPen - scoreRevPen - scoreEmiPen + (newRunway - bRunway) * 1.1)));
  const newGrade = scoreToGrade(newScore);
  const newPd = Number(Math.max(0.02, Math.min(0.85, bPd + Math.max(0, req.payment_delay_days) * 0.0042 + Math.max(0, -totalRevDeltaPct) * 0.0045 + Math.max(0, emiDelta / Math.max(Math.abs(bCf), 100000)) * 0.045)).toFixed(2));
  const newLimit = Math.round((bLimit * Math.max(0.35, Math.min(1.25, (newScore / Math.max(bScore, 1)) ** 1.15))) / 10000) * 10000;
  const bDscr = Number((Math.max(bCf, 1) / Math.max(92000 + baseEmi, 1)).toFixed(2));
  const nDscr = Number((Math.max(newCf, 1) / Math.max(92000 + scenEmi, 1)).toFixed(2));

  return {
    msme_id: base.msme_id,
    name: base.profile.name,
    sector: base.profile.sector,
    inputs: req,
    baseline: {
      credit_readiness_score: bScore,
      risk_grade: bGrade,
      probability_of_default: bPd,
      net_monthly_cashflow: bCf,
      cash_runway_months: bRunway,
      cycle_days: bCcc,
      estimated_gap: bGap,
      recommended_limit: bLimit,
      estimated_emi: baseEmi,
      dscr: bDscr,
      health_state: base.health_state,
    },
    scenario: {
      credit_readiness_score: newScore,
      risk_grade: newGrade,
      probability_of_default: newPd,
      net_monthly_cashflow: newCf,
      cash_runway_months: newRunway,
      cycle_days: newCcc,
      estimated_gap: newGap,
      recommended_limit: newLimit,
      estimated_emi: scenEmi,
      dscr: nDscr,
      health_state: scoreToHealth(newScore),
    },
    deltas: {
      score_delta: newScore - bScore,
      pd_delta: Number((newPd - bPd).toFixed(2)),
      cashflow_delta: newCf - bCf,
      runway_delta: Number((newRunway - bRunway).toFixed(1)),
      cycle_days_delta: newCcc - bCcc,
      wc_gap_delta: newGap - bGap,
      limit_delta: newLimit - bLimit,
      grade_changed: newGrade !== bGrade,
      grade_transition: newGrade !== bGrade ? `${bGrade} → ${newGrade}` : `${bGrade} (unchanged)`,
    },
    impact_drivers: [
      `Payment delay ${req.payment_delay_days >= 0 ? "+" : ""}${req.payment_delay_days} days shifts CCC from ${bCcc}d to ${newCcc}d.`,
      `Effective top-line delta: ${totalRevDeltaPct.toFixed(1)}%.`,
    ],
    early_warnings: base.assessment.early_warnings,
    narrative:
      newGrade !== bGrade
        ? `${base.profile.name} transitions from grade ${bGrade} to ${newGrade} (${newScore - bScore > 0 ? "+" : ""}${newScore - bScore} pts).`
        : `${base.profile.name} absorbs the shock without flipping grade (${bGrade}).`,
    simulated_data: true,
    _source: "local-fallback",
  };
}

export const FALLBACK_MODEL_CARD: ModelCardResponse = {
  model_name: "CredPulse MSME Credit Readiness & PD Sandbox",
  version: "0.1.0-mvp",
  engine: "LogisticRegression (scikit-learn, synthetic proxy)",
  explainability_method: "Deterministic log-odds attribution (SHAP-style)",
  disclaimer: DISCLAIMER_TEXT,
  intended_use:
    "Prototype underwriting workbench demonstrating consent-first MSME cash-flow analysis, explainable default-risk scoring, and stress-testing simulations.",
  not_intended_for:
    "Automated real-world credit approval, rejection, pricing, or regulatory reporting.",
  features: [
    { name: "dso_days", label: "Receivable days (DSO)", direction: "Risk driver" },
    { name: "overdue_ratio_pct", label: "Overdue invoice ratio", direction: "Risk driver" },
    { name: "inflow_cv", label: "Cash inflow volatility", direction: "Risk driver" },
    { name: "gst_ontime_ratio", label: "GST filing regularity", direction: "Protective factor" },
    { name: "gst_bank_variance_pct", label: "GST vs bank variance", direction: "Risk driver" },
    { name: "top_customer_share_pct", label: "Top-buyer concentration", direction: "Risk driver" },
    { name: "bounced_count_6m", label: "Bounced payments (6M)", direction: "Risk driver" },
    { name: "cash_runway_months", label: "Cash runway coverage", direction: "Protective factor" },
    { name: "net_margin_pct", label: "Operating cash margin", direction: "Protective factor" },
  ],
  score_weights: [
    { pillar: "Default Risk (PD Model)", weight_pct: 40, description: "Inverse probability of default mapped from the calibrated classifier." },
    { pillar: "Cash-Flow Stability", weight_pct: 25, description: "Net operating margin, monthly inflow CV, cash runway, and negative OCF streak." },
    { pillar: "Working Capital Adequacy", weight_pct: 20, description: "Cash Conversion Cycle (DIO + DSO − DPO) and overdue invoice share." },
    { pillar: "GST & Banking Compliance", weight_pct: 15, description: "GSTR-3B filing timeliness, GST-vs-bank variance, and bounced payments." },
  ],
  grade_bands: [
    { grade: "A", score_range: "85–100", band: "Prime" },
    { grade: "A-", score_range: "80–84", band: "Strong" },
    { grade: "B+", score_range: "70–79", band: "Acceptable" },
    { grade: "B", score_range: "60–69", band: "Watchlist" },
    { grade: "C+", score_range: "50–59", band: "Elevated Risk" },
    { grade: "C", score_range: "40–49", band: "Stressed" },
    { grade: "D", score_range: "< 40", band: "High Risk" },
  ],
  proxy_label_assumptions: [
    "Training corpus consists of 600 deterministically generated synthetic MSME records (seed=42).",
    "Binary default labels are drawn from a logistic proxy combining receivable aging, inflow volatility, GST discipline, bounces, concentration, runway, and margin.",
    "No bureau CIBIL/Experian history or 12-month realized NPA outcomes are included.",
  ],
  calibration_limitations: [
    "Predicted PD values are ordinal demo estimates and are not Platt/isotonic calibrated against bank vintage NPA cohorts.",
    "Revenue forecasts use damped linear trend + synthetic quarterly seasonality over 6 monthly points rather than multi-year Prophet/SARIMA histories.",
    "Sector-specific working capital norms share a unified scoring baseline in v0.1.",
  ],
  production_roadmap: [
    { phase: "Phase 1 — Live Data Rails", items: ["RBI Account Aggregator (AA) FIP integration", "GSTN GSTR-1 / 3B & e-invoice verification APIs", "Encrypted consent ledger with webhook revocation"] },
    { phase: "Phase 2 — Calibrated Risk Models", items: ["Train XGBoost/LightGBM on 24M+ vintage NPA cohorts", "Out-of-time validation (KS, Gini, PSI drift monitoring)", "Sector-specific scorecards & bureau fusion"] },
    { phase: "Phase 3 — Governance & Controls", items: ["RBAC, SSO & maker-checker underwriting workflow", "Immutable decision & adverse-action audit logs", "Fairness & disparate-impact monitoring"] },
  ],
};
