from __future__ import annotations

from typing import Any, Literal, Optional
from pydantic import BaseModel, Field


Severity = Literal["HIGH", "MEDIUM", "LOW"]
HealthState = Literal["Healthy", "Stressed", "High-Risk"]


class ConsentScopeItem(BaseModel):
    category: str
    label: str
    status: Literal["GRANTED", "PENDING", "REVOKED"] = "GRANTED"
    purpose: str = "Credit Assessment"
    expiry: str = "24h"
    source: str


class ConsentRequest(BaseModel):
    msme_id: Optional[str] = "MSME-1042"
    purpose: str = "Credit Assessment"
    expiry_hours: int = Field(default=24, ge=1, le=168)
    scopes: list[str] = Field(
        default_factory=lambda: [
            "bank_transactions",
            "gst_statutory",
            "invoices",
            "sales",
        ]
    )


class ConsentRecord(BaseModel):
    consent_id: str
    display_id: str
    msme_id: Optional[str] = None
    purpose: str
    expiry: str
    expires_at: str
    created_at: str
    status: str = "ACTIVE"
    simulated: bool = True
    scopes: list[ConsentScopeItem]


class ProfileSummary(BaseModel):
    name: str
    sector: str
    loan_requested: int
    location: Optional[str] = None
    years_in_business: Optional[int] = None
    employees: Optional[int] = None
    gstin_masked: Optional[str] = None
    summary: Optional[str] = None


class RevenueForecastPoint(BaseModel):
    month: str
    predicted_revenue: int
    lower: int
    upper: int
    historical: bool = False


class CashFlowMetrics(BaseModel):
    net_monthly_cashflow: int
    cash_runway_months: float
    inflow_volatility: str
    monthly_inflow: Optional[int] = None
    monthly_outflow: Optional[int] = None
    cash_balance: Optional[int] = None
    inflow_cv: Optional[float] = None
    top_customer_share_pct: Optional[float] = None


class WorkingCapitalMetrics(BaseModel):
    cycle_days: int
    estimated_gap: int
    recommended_limit: int
    dio_days: Optional[int] = None
    dso_days: Optional[int] = None
    dpo_days: Optional[int] = None
    annualized_turnover: Optional[int] = None


class EarlyWarning(BaseModel):
    severity: Severity
    code: str
    message: str
    metric_value: Optional[str] = None


class DriverItem(BaseModel):
    feature: str
    label: str
    reason_code: str
    points: int
    direction: Literal["positive", "negative"]
    value_display: str


class ScoreComponent(BaseModel):
    component: str
    weight_pct: int
    raw_score: int
    weighted_points: float
    note: str


class AnomalyItem(BaseModel):
    id: str
    category: str
    severity: Severity
    finding: str
    evidence: str
    status: str
    recommended_action: str


class ExplainabilityBlock(BaseModel):
    positive_drivers: list[str]
    negative_drivers: list[str]


class MonthlyHistoryPoint(BaseModel):
    month: str
    revenue: int
    inflow: int
    outflow: int
    net_cashflow: int
    gst_declared: int
    bounced_count: int = 0


class AssessmentPayload(BaseModel):
    credit_readiness_score: int
    risk_grade: str
    probability_of_default: float
    cash_flow: CashFlowMetrics
    revenue_forecast: list[RevenueForecastPoint]
    working_capital: WorkingCapitalMetrics
    early_warnings: list[EarlyWarning]
    explainability: ExplainabilityBlock


class AssessRequest(BaseModel):
    msme_id: str = "MSME-1042"
    consent_id: Optional[str] = None


class AssessResponse(BaseModel):
    msme_id: str
    consent_id: str
    profile: ProfileSummary
    assessment: AssessmentPayload
    # Extended fields for rich demo UI (non-breaking additions)
    health_state: HealthState
    simulated_data: bool = True
    disclaimer: str = (
        "Synthetic test data used; production requires calibrated vintage NPA data "
        "and live GST/AA APIs."
    )
    model_engine: str
    explainability_method: str
    consent: ConsentRecord
    driver_details: list[DriverItem]
    score_composition: list[ScoreComponent]
    anomalies: list[AnomalyItem]
    cash_flow_history: list[MonthlyHistoryPoint]
    key_ratios: dict[str, Any]


class PortfolioItem(BaseModel):
    msme_id: str
    name: str
    sector: str
    location: str
    loan_requested: int
    health_state: HealthState
    credit_readiness_score: int
    risk_grade: str
    probability_of_default: float
    net_monthly_cashflow: int
    cash_runway_months: float
    early_warning_count: int
    high_severity_count: int
    featured_demo: bool = False
    summary: str


class SimulateRequest(BaseModel):
    msme_id: str = "MSME-1042"
    payment_delay_days: float = Field(default=0, ge=-30, le=90)
    revenue_shock_pct: float = Field(default=0, ge=-60, le=40)
    top_customer_loss_pct: float = Field(default=0, ge=0, le=100)
    interest_rate_pct: float = Field(default=12.5, ge=6, le=28)
    tenure_months: int = Field(default=24, ge=6, le=84)


class SimulationSnapshot(BaseModel):
    credit_readiness_score: int
    risk_grade: str
    probability_of_default: float
    net_monthly_cashflow: int
    cash_runway_months: float
    cycle_days: int
    estimated_gap: int
    recommended_limit: int
    estimated_emi: int
    dscr: float
    health_state: HealthState


class SimulationDeltas(BaseModel):
    score_delta: int
    pd_delta: float
    cashflow_delta: int
    runway_delta: float
    cycle_days_delta: int
    wc_gap_delta: int
    limit_delta: int
    grade_changed: bool
    grade_transition: str


class SimulateResponse(BaseModel):
    msme_id: str
    name: str
    sector: str
    inputs: SimulateRequest
    baseline: SimulationSnapshot
    scenario: SimulationSnapshot
    deltas: SimulationDeltas
    impact_drivers: list[str]
    early_warnings: list[EarlyWarning]
    narrative: str
    simulated_data: bool = True
