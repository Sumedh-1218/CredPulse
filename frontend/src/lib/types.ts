export type Severity = "HIGH" | "MEDIUM" | "LOW";
export type HealthState = "Healthy" | "Stressed" | "High-Risk";

export interface ConsentScopeItem {
  category: string;
  label: string;
  status: "GRANTED" | "PENDING" | "REVOKED";
  purpose: string;
  expiry: string;
  source: string;
}

export interface ConsentRecord {
  consent_id: string;
  display_id: string;
  msme_id?: string | null;
  purpose: string;
  expiry: string;
  expires_at: string;
  created_at: string;
  status: string;
  simulated: boolean;
  scopes: ConsentScopeItem[];
}

export interface ProfileSummary {
  name: string;
  sector: string;
  loan_requested: number;
  location?: string | null;
  years_in_business?: number | null;
  employees?: number | null;
  gstin_masked?: string | null;
  summary?: string | null;
}

export interface RevenueForecastPoint {
  month: string;
  predicted_revenue: number;
  lower: number;
  upper: number;
  historical?: boolean;
}

export interface CashFlowMetrics {
  net_monthly_cashflow: number;
  cash_runway_months: number;
  inflow_volatility: string;
  monthly_inflow?: number | null;
  monthly_outflow?: number | null;
  cash_balance?: number | null;
  inflow_cv?: number | null;
  top_customer_share_pct?: number | null;
}

export interface WorkingCapitalMetrics {
  cycle_days: number;
  estimated_gap: number;
  recommended_limit: number;
  dio_days?: number | null;
  dso_days?: number | null;
  dpo_days?: number | null;
  annualized_turnover?: number | null;
}

export interface EarlyWarning {
  severity: Severity;
  code: string;
  message: string;
  metric_value?: string | null;
}

export interface DriverItem {
  feature: string;
  label: string;
  reason_code: string;
  points: number;
  direction: "positive" | "negative";
  value_display: string;
}

export interface ScoreComponent {
  component: string;
  weight_pct: number;
  raw_score: number;
  weighted_points: number;
  note: string;
}

export interface AnomalyItem {
  id: string;
  category: string;
  severity: Severity;
  finding: string;
  evidence: string;
  status: string;
  recommended_action: string;
}

export interface MonthlyHistoryPoint {
  month: string;
  revenue: number;
  inflow: number;
  outflow: number;
  net_cashflow: number;
  gst_declared: number;
  bounced_count: number;
}

export interface AssessResponse {
  msme_id: string;
  consent_id: string;
  profile: ProfileSummary;
  assessment: {
    credit_readiness_score: number;
    risk_grade: string;
    probability_of_default: number;
    cash_flow: CashFlowMetrics;
    revenue_forecast: RevenueForecastPoint[];
    working_capital: WorkingCapitalMetrics;
    early_warnings: EarlyWarning[];
    explainability: {
      positive_drivers: string[];
      negative_drivers: string[];
    };
  };
  health_state: HealthState;
  simulated_data: boolean;
  disclaimer: string;
  model_engine: string;
  explainability_method: string;
  consent: ConsentRecord;
  driver_details: DriverItem[];
  score_composition: ScoreComponent[];
  anomalies: AnomalyItem[];
  cash_flow_history: MonthlyHistoryPoint[];
  key_ratios: Record<string, number>;
  _source?: "live-api" | "local-fallback";
}

export interface PortfolioItem {
  msme_id: string;
  name: string;
  sector: string;
  location: string;
  loan_requested: number;
  health_state: HealthState;
  credit_readiness_score: number;
  risk_grade: string;
  probability_of_default: number;
  net_monthly_cashflow: number;
  cash_runway_months: number;
  early_warning_count: number;
  high_severity_count: number;
  featured_demo: boolean;
  summary: string;
}

export interface SimulateRequest {
  msme_id: string;
  payment_delay_days: number;
  revenue_shock_pct: number;
  top_customer_loss_pct: number;
  interest_rate_pct: number;
  tenure_months: number;
}

export interface SimulationSnapshot {
  credit_readiness_score: number;
  risk_grade: string;
  probability_of_default: number;
  net_monthly_cashflow: number;
  cash_runway_months: number;
  cycle_days: number;
  estimated_gap: number;
  recommended_limit: number;
  estimated_emi: number;
  dscr: number;
  health_state: HealthState;
}

export interface SimulateResponse {
  msme_id: string;
  name: string;
  sector: string;
  inputs: SimulateRequest;
  baseline: SimulationSnapshot;
  scenario: SimulationSnapshot;
  deltas: {
    score_delta: number;
    pd_delta: number;
    cashflow_delta: number;
    runway_delta: number;
    cycle_days_delta: number;
    wc_gap_delta: number;
    limit_delta: number;
    grade_changed: boolean;
    grade_transition: string;
  };
  impact_drivers: string[];
  early_warnings: EarlyWarning[];
  narrative: string;
  simulated_data: boolean;
  _source?: "live-api" | "local-fallback";
}

export interface ModelCardResponse {
  model_name: string;
  version: string;
  engine: string;
  explainability_method: string;
  disclaimer: string;
  intended_use: string;
  not_intended_for: string;
  features: { name: string; label: string; direction: string }[];
  score_weights: { pillar: string; weight_pct: number; description: string }[];
  grade_bands: { grade: string; score_range: string; band: string }[];
  proxy_label_assumptions: string[];
  calibration_limitations: string[];
  production_roadmap: { phase: string; items: string[] }[];
}
