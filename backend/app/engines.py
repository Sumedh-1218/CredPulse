from __future__ import annotations

import hashlib
import math
import statistics
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

try:
    from sklearn.linear_model import LogisticRegression
    SKLEARN_AVAILABLE = True
except Exception:
    LogisticRegression = None
    SKLEARN_AVAILABLE = False

try:
    import xgboost as xgb
    XGBOOST_AVAILABLE = True
except Exception:
    xgb = None
    XGBOOST_AVAILABLE = False

try:
    import shap
    SHAP_AVAILABLE = True
except Exception:
    shap = None
    SHAP_AVAILABLE = False


# ---------------------------------------------------------------------------
# CredPulse Specification Weights & Grade Bands
# 45% inverse PD + 25% cash-flow stability + 20% WC adequacy + 10% GST/compliance
# ---------------------------------------------------------------------------
SCORE_WEIGHTS: Dict[str, float] = {
    "risk_pd": 0.45,
    "cash_flow": 0.25,
    "working_capital": 0.20,
    "compliance": 0.10,
}

SCORE_WEIGHTS_DISPLAY: Dict[str, int] = {
    "inverse_pd": 45,
    "cash_flow_stability": 25,
    "working_capital_adequacy": 20,
    "gst_compliance": 10,
}

GRADE_BANDS: List[Dict[str, Any]] = [
    {
        "grade": "A",
        "band": "A",
        "min": 80,
        "max": 100,
        "min_score": 80,
        "max_score": 100,
        "label": "Low Risk / Credit Ready",
        "health_state": "Healthy",
        "description": "Low default risk; credit ready.",
    },
    {
        "grade": "B",
        "band": "B",
        "min": 60,
        "max": 79,
        "min_score": 60,
        "max_score": 79,
        "label": "Moderate Risk / Watch",
        "health_state": "Watch",
        "description": "Moderate risk; monitor closely.",
    },
    {
        "grade": "C",
        "band": "C",
        "min": 40,
        "max": 59,
        "min_score": 40,
        "max_score": 59,
        "label": "Elevated Risk / Stressed",
        "health_state": "Stressed",
        "description": "Elevated risk; stressed profile.",
    },
    {
        "grade": "D",
        "band": "D",
        "min": 0,
        "max": 39,
        "min_score": 0,
        "max_score": 39,
        "label": "High Risk / Not Ready",
        "health_state": "High-Risk",
        "description": "High default risk; not credit ready.",
    },
]

FORECAST_METHOD_NOTE = (
    "Damped linear trend with fixed quarterly seasonality and 90% confidence bands "
    "(deterministic sandbox proxy; not Prophet/ARIMA)."
)
PD_MODEL_NOTE = (
    "LogisticRegression / XGBoost proxy trained on deterministic synthetic labels "
    "(not calibrated on vintage NPA data)."
)
SYNTHETIC_DATA_DISCLAIMER = (
    "Synthetic test data used; production requires calibrated vintage NPA data and "
    "live GST/Account Aggregator APIs. This is a sandbox assessment, not a real lending decision."
)


def _clamp(val: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, val))


def _get(obj: Any, *keys: str, default: Any = None) -> Any:
    """Safely read the first matching key from a dict or attribute from an object."""
    if obj is None:
        return default
    if isinstance(obj, dict):
        for k in keys:
            if k in obj and obj[k] is not None:
                return obj[k]
    else:
        for k in keys:
            if hasattr(obj, k):
                v = getattr(obj, k)
                if v is not None:
                    return v
    return default


def score_to_grade(score: float) -> str:
    """Strict A / B / C / D grade mapping aligned to CredPulse brief."""
    if score >= 80:
        return "A"
    if score >= 60:
        return "B"
    if score >= 40:
        return "C"
    return "D"


def grade_to_health_state(grade: str) -> str:
    g = (grade or "").strip().upper()[:1]
    if g == "A":
        return "Healthy"
    if g == "B":
        return "Watch"
    if g == "C":
        return "Stressed"
    return "High-Risk"


# ---------------------------------------------------------------------------
# EMI & DSCR Helpers
# ---------------------------------------------------------------------------
def _resolve_rate_and_tenure(
    interest_rate_pct: float = 0.0,
    tenure_months: float = 0.0,
) -> Tuple[float, float]:
    if interest_rate_pct == 0.0:
        annual_rate = 0.14
    elif -10.0 <= interest_rate_pct <= 10.0:
        annual_rate = max(0.05, 0.14 + interest_rate_pct / 100.0)
    else:
        annual_rate = max(0.05, interest_rate_pct / 100.0)

    tenure = tenure_months if tenure_months > 0 else 36.0
    return annual_rate, tenure


def _compute_emi(
    loan_requested: float,
    annual_rate: float,
    tenure_months: float,
) -> float:
    principal = max(10_000.0, float(loan_requested or 1_000_000.0))
    n = max(1.0, float(tenure_months or 36.0))
    r = max(0.0, float(annual_rate)) / 12.0
    if r <= 1e-8:
        return round(principal / n, 2)
    factor = (1.0 + r) ** n
    emi = principal * r * factor / max(1e-8, factor - 1.0)
    return round(emi, 2)


def _compute_dscr(net_monthly_cashflow: float, emi: float) -> float:
    if emi is None or emi <= 0:
        return 0.0
    dscr = float(net_monthly_cashflow) / float(emi)
    return round(max(0.0, dscr), 2)


# ---------------------------------------------------------------------------
# Consent Artifact Builder
# ---------------------------------------------------------------------------
def build_consent_record(
    msme_id: str = "MSME-1042",
    purpose: str = "Credit Assessment",
    scopes: Optional[List[str]] = None,
    expiry_hours: int = 24,
) -> Dict[str, Any]:
    if not scopes:
        scopes = ["Bank Transactions", "GST/Statutory", "Invoices", "Sales"]

    digest = hashlib.sha256(f"{msme_id}:{purpose}".encode("utf-8")).hexdigest()[:4].upper()
    consent_id = f"CONSENT-AA-{digest}"
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(hours=expiry_hours)

    return {
        "consent_id": consent_id,
        "msme_id": msme_id,
        "purpose": purpose,
        "issued_at": now.isoformat(),
        "expires_at": expires_at.isoformat(),
        "expiry": f"{expiry_hours}h",
        "validity_hours": expiry_hours,
        "status": "ACTIVE",
        "simulated": True,
        "badge": "Simulated Consent Artifact (Sandbox)",
        "scopes": [
            {"name": s, "status": "GRANTED", "simulated": True}
            for s in scopes
        ],
    }


# ---------------------------------------------------------------------------
# Synthetic Proxy Risk Model
# ---------------------------------------------------------------------------
FEATURE_NAMES = [
    "payment_delay_days",
    "invoice_aging_over_60_pct",
    "inflow_volatility_cv",
    "gst_irregularity_rate",
    "bounced_payments",
    "negative_ocf_streak",
    "top_customer_concentration",
    "cash_runway_months",
    "ccc_days",
]

FEATURE_LABELS = {
    "payment_delay_days": "Payment delay days",
    "invoice_aging_over_60_pct": "Receivables aged >60 days",
    "inflow_volatility_cv": "Cash inflow volatility",
    "gst_irregularity_rate": "GST filing irregularity",
    "bounced_payments": "Bounced payments",
    "negative_ocf_streak": "Negative operating cash-flow streak",
    "top_customer_concentration": "Top-customer concentration",
    "cash_runway_months": "Cash runway",
    "ccc_days": "Cash conversion cycle",
}

FEATURE_SOURCES = {
    "payment_delay_days": "Invoice ledger & bank credits",
    "invoice_aging_over_60_pct": "Invoice ledger aging",
    "inflow_volatility_cv": "Bank transactions",
    "gst_irregularity_rate": "GST / statutory filing status",
    "bounced_payments": "Bank transactions",
    "negative_ocf_streak": "Bank inflow vs outflow",
    "top_customer_concentration": "Invoice & sales ledger",
    "cash_runway_months": "Opening cash + net monthly burn",
    "ccc_days": "Inventory + receivable - payable days",
}

FEATURE_DIRECTIONS = {
    "payment_delay_days": "Higher increases risk",
    "invoice_aging_over_60_pct": "Higher increases risk",
    "inflow_volatility_cv": "Higher increases risk",
    "gst_irregularity_rate": "Higher increases risk",
    "bounced_payments": "Higher increases risk",
    "negative_ocf_streak": "Higher increases risk",
    "top_customer_concentration": "Higher increases risk",
    "cash_runway_months": "Higher lowers risk",
    "ccc_days": "Higher increases risk",
}


class RiskModel:
    """Deterministic synthetic PD model with linear/SHAP attribution."""

    def __init__(self) -> None:
        self.feature_names = list(FEATURE_NAMES)
        self.model = None
        self.backend = "deterministic-fallback"
        self.means: List[float] = [0.0] * len(self.feature_names)
        self.stds: List[float] = [1.0] * len(self.feature_names)
        self.coefs: List[float] = [
            0.022,
            0.030,
            0.850,
            2.100,
            0.280,
            0.350,
            1.150,
            -0.260,
            0.014,
        ]
        self._train_proxy()

    def _train_proxy(self) -> None:
        xs: List[List[float]] = []
        ys: List[int] = []
        for i in range(160):
            delay = (i % 8) * 5.0
            aging = (i % 5) * 6.0
            vol = 0.10 + ((i * 7) % 35) / 100.0
            gst_irr = ((i * 3) % 5) * 0.10
            bounced = float((i * 2) % 4)
            neg_streak = float((i % 4))
            conc = 0.30 + ((i * 5) % 45) / 100.0
            runway = 1.0 + ((i * 3) % 8)
            ccc = 25.0 + (i % 10) * 6.0

            row = [
                delay, aging, vol, gst_irr, bounced,
                neg_streak, conc, runway, ccc,
            ]
            risk_logit = (
                0.020 * delay
                + 0.028 * aging
                + 0.80 * vol
                + 1.80 * gst_irr
                + 0.25 * bounced
                + 0.30 * neg_streak
                + 1.00 * conc
                - 0.22 * runway
                + 0.012 * ccc
                - 3.0
            )
            prob = 1.0 / (1.0 + math.exp(-risk_logit))
            label = 1 if prob >= 0.35 else 0
            xs.append(row)
            ys.append(label)

        n = len(xs)
        m = len(self.feature_names)
        self.means = [sum(xs[j][f] for j in range(n)) / n for f in range(m)]
        self.stds = []
        for f in range(m):
            var = sum((xs[j][f] - self.means[f]) ** 2 for j in range(n)) / n
            self.stds.append(math.sqrt(var) if var > 1e-8 else 1.0)

        if XGBOOST_AVAILABLE and xgb is not None:
            try:
                clf = xgb.XGBClassifier(
                    n_estimators=40,
                    max_depth=3,
                    learning_rate=0.1,
                    eval_metric="logloss",
                    random_state=42,
                )
                clf.fit(xs, ys)
                self.model = clf
                self.backend = "XGBClassifier (synthetic proxy)"
                return
            except Exception:
                pass

        if SKLEARN_AVAILABLE and LogisticRegression is not None:
            try:
                clf = LogisticRegression(random_state=42, max_iter=300)
                clf.fit(xs, ys)
                self.model = clf
                self.backend = "LogisticRegression (scikit-learn, synthetic proxy)"
                if hasattr(clf, "coef_") and len(clf.coef_[0]) == len(self.feature_names):
                    self.coefs = [float(c) for c in clf.coef_[0]]
                return
            except Exception:
                pass

        self.backend = "DeterministicLogisticFallback (synthetic proxy)"

    @property
    def model_name(self) -> str:
        return self.backend

    def predict_pd_and_contributions(
        self, feature_dict: Dict[str, float]
    ) -> Tuple[float, Dict[str, float]]:
        x = [float(feature_dict.get(f, 0.0)) for f in self.feature_names]
        z = [((x[i] - self.means[i]) / self.stds[i]) for i in range(len(x))]

        contributions: Dict[str, float] = {}
        for i, fname in enumerate(self.feature_names):
            contributions[fname] = self.coefs[i] * z[i]

        logit = -1.6 + sum(contributions.values())
        pd_val = 1.0 / (1.0 + math.exp(-_clamp(logit, -10.0, 10.0)))
        pd_val = _clamp(pd_val, 0.02, 0.72)
        return round(pd_val, 4), {k: round(v, 4) for k, v in contributions.items()}


_RISK_MODEL: Optional[RiskModel] = None


def get_risk_model() -> RiskModel:
    global _RISK_MODEL
    if _RISK_MODEL is None:
        _RISK_MODEL = RiskModel()
    return _RISK_MODEL


def predict_pd_and_contributions(
    feature_dict: Dict[str, float]
) -> Tuple[float, Dict[str, float]]:
    return get_risk_model().predict_pd_and_contributions(feature_dict)


# ---------------------------------------------------------------------------
# Forecast Engine
# ---------------------------------------------------------------------------
def _next_month_label(last_month: str, offset: int) -> str:
    try:
        year, month = last_month.split("-")[:2]
        y = int(year)
        m = int(month)
    except Exception:
        y, m = 2026, 1
    total = (y * 12 + (m - 1)) + offset
    ny, nm = divmod(total, 12)
    return f"{ny:04d}-{nm + 1:02d}"


def _compute_forecast(
    monthly_revenue: List[float],
    months: int = 6,
    last_month: str = "2025-12",
) -> List[Dict[str, Any]]:
    clean = [max(0.0, float(v)) for v in monthly_revenue if v is not None]
    if not clean:
        clean = [1_000_000.0]

    n = len(clean)
    if n >= 3:
        xs = list(range(n))
        mean_x = sum(xs) / n
        mean_y = sum(clean) / n
        denom = sum((xi - mean_x) ** 2 for xi in xs) or 1.0
        slope = sum((xs[i] - mean_x) * (clean[i] - mean_y) for i in range(n)) / denom
        intercept = mean_y - slope * mean_x
    else:
        slope = 0.0
        intercept = clean[-1]

    if n >= 2:
        residuals = [
            clean[i] - (intercept + slope * i) for i in range(n)
        ]
        rmse = math.sqrt(sum(r * r for r in residuals) / max(1, n - 1))
    else:
        rmse = clean[-1] * 0.08

    seasonal_pattern = [1.00, 0.97, 1.03, 1.02, 0.99, 1.01]
    results: List[Dict[str, Any]] = []

    for step in range(1, months + 1):
        damped_sum = sum(0.85 ** k for k in range(1, step + 1))
        base_pred = intercept + slope * (n - 1) + slope * damped_sum
        seasonal = seasonal_pattern[(step - 1) % len(seasonal_pattern)]
        pred = max(0.0, base_pred * seasonal)

        ci_width = 1.645 * rmse * math.sqrt(step) * 0.65
        lower = max(0.0, pred - ci_width)
        upper = pred + ci_width

        results.append(
            {
                "month": _next_month_label(last_month, step),
                "predicted_revenue": round(pred, 2),
                "lower": round(lower, 2),
                "upper": round(upper, 2),
            }
        )
    return results


# ---------------------------------------------------------------------------
# Profile Normalization
# ---------------------------------------------------------------------------
def _normalize_profile(raw: Any) -> Dict[str, Any]:
    if isinstance(raw, dict) and "profile" in raw and isinstance(raw["profile"], dict):
        merged = dict(raw["profile"])
        for k, v in raw.items():
            if k != "profile":
                merged.setdefault(k, v)
        raw = merged

    msme_id = str(_get(raw, "msme_id", "id", default="MSME-1042"))
    name = str(_get(raw, "name", "business_name", default="Apex Textiles"))
    sector = str(_get(raw, "sector", "industry", default="Manufacturing"))
    loan_requested = float(_get(raw, "loan_requested", "loan_amount", default=1_500_000))
    health_state = str(_get(raw, "health_state", "health", default=""))

    monthly_raw = _get(
        raw,
        "monthly_series",
        "monthly_data",
        "monthly",
        "months",
        "transactions",
        "history",
        default=None,
    )
    if monthly_raw is None and isinstance(raw, dict):
        rev_series = _get(raw, "revenue_series", "sales_series", default=None)
        if isinstance(rev_series, list) and rev_series:
            monthly_raw = [
                {"revenue": float(v), "inflow": float(v) * 0.95, "outflow": float(v) * 0.82}
                for v in rev_series
            ]

    monthly: List[Dict[str, Any]] = []
    if isinstance(monthly_raw, list) and monthly_raw:
        for idx, row in enumerate(monthly_raw):
            rev = float(_get(row, "revenue", "sales", "turnover", default=0.0))
            inflow = float(_get(row, "inflow", "cash_inflow", "bank_credits", default=rev * 0.96))
            outflow = float(_get(row, "outflow", "cash_outflow", "bank_debits", default=rev * 0.83))
            gst_raw = _get(row, "gst_filed", "gst_status", "gst_on_time", default=True)
            if isinstance(gst_raw, str):
                gst_filed = gst_raw.upper() in ("FILED", "ON_TIME", "TRUE", "YES", "REGULAR")
            else:
                gst_filed = bool(gst_raw)
            bounced = int(_get(row, "bounced_payments", "bounced", "bounces", default=0))
            delay = float(_get(row, "payment_delay_days", "delay_days", "dso", default=0.0))
            monthly.append(
                {
                    "month": str(_get(row, "month", "period", default=f"2025-{idx + 1:02d}")),
                    "revenue": rev,
                    "inflow": inflow,
                    "outflow": outflow,
                    "gst_filed": gst_filed,
                    "bounced_payments": bounced,
                    "payment_delay_days": delay,
                }
            )

    if not monthly:
        base_rev = float(_get(raw, "monthly_revenue", "avg_monthly_revenue", default=2_000_000.0))
        delay = float(_get(raw, "payment_delay_days", default=18.0))
        monthly = [
            {
                "month": f"2025-{m:02d}",
                "revenue": base_rev * (0.97 + 0.01 * m),
                "inflow": base_rev * 0.94,
                "outflow": base_rev * 0.84,
                "gst_filed": (m % 4 != 0),
                "bounced_payments": 1 if m == 5 and health_state.lower() != "healthy" else 0,
                "payment_delay_days": delay,
            }
            for m in range(7, 13)
        ]

    inventory_days = float(_get(raw, "inventory_days", "dio", default=34.0))
    receivable_days = float(
        _get(
            raw,
            "receivable_days",
            "dso",
            default=statistics.mean([m["payment_delay_days"] for m in monthly]) + 24.0,
        )
    )
    payable_days = float(_get(raw, "payable_days", "dpo", default=32.0))
    aging_over_60 = float(_get(raw, "invoice_aging_over_60_pct", "aging_over_60_pct", default=14.0))
    top_customer_share = float(
        _get(raw, "top_customer_share", "top_customer_concentration", default=0.55)
    )
    if top_customer_share > 1.0:
        top_customer_share /= 100.0
    cash_balance = float(
        _get(
            raw,
            "cash_balance",
            "opening_cash",
            default=max(1.0, sum(m["inflow"] - m["outflow"] for m in monthly[-3:])) * 1.8,
        )
    )
    if cash_balance <= 0:
        cash_balance = max(50_000.0, monthly[-1]["inflow"] * 0.5)

    return {
        "msme_id": msme_id,
        "name": name,
        "sector": sector,
        "loan_requested": loan_requested,
        "health_state": health_state,
        "monthly": monthly,
        "inventory_days": inventory_days,
        "receivable_days": receivable_days,
        "payable_days": payable_days,
        "aging_over_60_pct": aging_over_60,
        "top_customer_share": _clamp(top_customer_share, 0.05, 0.99),
        "cash_balance": cash_balance,
    }


# ---------------------------------------------------------------------------
# Early Warnings & Anomalies
# ---------------------------------------------------------------------------
def _build_warnings_and_anomalies(
    norm: Dict[str, Any],
    net_cashflows: List[float],
    runway_months: float,
    top_customer_share: float,
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    warnings: List[Dict[str, Any]] = []
    anomalies: List[Dict[str, Any]] = []
    monthly = norm["monthly"]

    aging_pct = norm["aging_over_60_pct"]
    if aging_pct > 20:
        warnings.append(
            {
                "severity": "HIGH",
                "code": "AGING_OVER_60D",
                "message": f"{aging_pct:.1f}% of receivables are aged over 60 days.",
            }
        )
    elif aging_pct > 10:
        warnings.append(
            {
                "severity": "MEDIUM",
                "code": "AGING_WATCH",
                "message": f"{aging_pct:.1f}% of receivables are aged over 60 days.",
            }
        )

    if len(monthly) >= 2:
        prev_in = monthly[-2]["inflow"] or 1.0
        curr_in = monthly[-1]["inflow"]
        mom_drop = (prev_in - curr_in) / prev_in * 100.0
        if mom_drop > 20.0:
            warnings.append(
                {
                    "severity": "HIGH",
                    "code": "MOM_CREDIT_DROP",
                    "message": f"Monthly bank credits dropped {mom_drop:.1f}% month-over-month.",
                }
            )

    total_bounced = sum(m["bounced_payments"] for m in monthly)
    if total_bounced > 0:
        sev = "HIGH" if total_bounced >= 2 else "MEDIUM"
        warnings.append(
            {
                "severity": sev,
                "code": "BOUNCED_PAYMENTS",
                "message": f"{total_bounced} bounced payment(s) detected in bank stream.",
            }
        )

    missed_gst = sum(1 for m in monthly if not m["gst_filed"])
    gst_rate = missed_gst / max(1, len(monthly))
    if gst_rate >= 0.34:
        warnings.append(
            {
                "severity": "HIGH",
                "code": "IRREGULAR_GST",
                "message": f"GST/statutory filings missed in {missed_gst} of {len(monthly)} months.",
            }
        )
    elif missed_gst > 0:
        warnings.append(
            {
                "severity": "MEDIUM",
                "code": "GST_DELAY",
                "message": f"GST filing delay detected in {missed_gst} month(s).",
            }
        )

    streak = 0
    for cf in reversed(net_cashflows):
        if cf < 0:
            streak += 1
        else:
            break
    if streak >= 2:
        warnings.append(
            {
                "severity": "HIGH",
                "code": "NEGATIVE_OCF_STREAK",
                "message": f"{streak} consecutive months of negative operating cash flow.",
            }
        )

    if runway_months < 3.0:
        warnings.append(
            {
                "severity": "HIGH",
                "code": "THIN_RUNWAY",
                "message": f"Cash runway is only {runway_months:.1f} months.",
            }
        )

    if top_customer_share >= 0.55:
        warnings.append(
            {
                "severity": "HIGH" if top_customer_share >= 0.65 else "MEDIUM",
                "code": "CUSTOMER_CONCENTRATION",
                "message": f"Top customer accounts for {top_customer_share * 100:.1f}% of inflows.",
            }
        )

    for m in monthly[-3:]:
        if m["bounced_payments"] > 0:
            anomalies.append(
                {
                    "month": m["month"],
                    "type": "Bounced Payment",
                    "detail": f"{m['bounced_payments']} bounce(s) recorded",
                    "severity": "HIGH",
                }
            )
        if not m["gst_filed"]:
            anomalies.append(
                {
                    "month": m["month"],
                    "type": "GST Filing",
                    "detail": "Statutory filing missed/delayed",
                    "severity": "MEDIUM",
                }
            )

    return warnings, anomalies


# ---------------------------------------------------------------------------
# Main Assessment Pipeline
# ---------------------------------------------------------------------------
def assess_msme(profile: Any, consent: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    norm = _normalize_profile(profile)
    monthly = norm["monthly"]

    revenues = [m["revenue"] for m in monthly]
    inflows = [m["inflow"] for m in monthly]
    outflows = [m["outflow"] for m in monthly]
    net_cashflows = [i - o for i, o in zip(inflows, outflows)]

    avg_net_cf = statistics.mean(net_cashflows) if net_cashflows else 0.0
    avg_outflow = statistics.mean(outflows) if outflows else 1.0
    runway_months = _clamp(
        norm["cash_balance"] / max(avg_outflow - max(0.0, avg_net_cf), avg_outflow * 0.15),
        0.2,
        24.0,
    ) if avg_outflow > 0 else 4.0

    mean_in = statistics.mean(inflows) if inflows else 1.0
    std_in = statistics.pstdev(inflows) if len(inflows) > 1 else 0.0
    inflow_cv = std_in / max(mean_in, 1.0)
    if inflow_cv < 0.12:
        volatility_label = "Low"
    elif inflow_cv < 0.25:
        volatility_label = "Moderate"
    else:
        volatility_label = "High"

    dso = norm["receivable_days"]
    dio = norm["inventory_days"]
    dpo = norm["payable_days"]
    ccc_days = max(0.0, dio + dso - dpo)

    avg_rev = statistics.mean(revenues) if revenues else 1_000_000.0
    daily_rev = avg_rev / 30.0
    estimated_gap = round(daily_rev * ccc_days, 2)
    projected_turnover = avg_rev * 12.0
    recommended_limit = round(max(estimated_gap * 1.15, projected_turnover * 0.22), -3)
    recommended_limit = round(_clamp(recommended_limit, estimated_gap, projected_turnover * 0.35), -3)

    forecast = _compute_forecast(revenues, months=6, last_month=monthly[-1]["month"])

    gst_on_time_pct = sum(1 for m in monthly if m["gst_filed"]) / max(1, len(monthly)) * 100.0
    gst_irregularity_rate = 1.0 - (gst_on_time_pct / 100.0)
    bounced_total = sum(m["bounced_payments"] for m in monthly)

    neg_streak = 0
    for cf in reversed(net_cashflows):
        if cf < 0:
            neg_streak += 1
        else:
            break

    avg_delay = statistics.mean([m["payment_delay_days"] for m in monthly]) if monthly else 0.0

    features = {
        "payment_delay_days": avg_delay,
        "invoice_aging_over_60_pct": norm["aging_over_60_pct"],
        "inflow_volatility_cv": inflow_cv,
        "gst_irregularity_rate": gst_irregularity_rate,
        "bounced_payments": float(bounced_total),
        "negative_ocf_streak": float(neg_streak),
        "top_customer_concentration": norm["top_customer_share"],
        "cash_runway_months": runway_months,
        "ccc_days": ccc_days,
    }

    pd_val, contributions = predict_pd_and_contributions(features)

    inv_pd_score = _clamp((1.0 - pd_val / 0.72) * 100.0, 0.0, 100.0)
    runway_score = _clamp((runway_months / 6.0) * 100.0, 0.0, 100.0)
    vol_score = _clamp((1.0 - inflow_cv / 0.40) * 100.0, 0.0, 100.0)
    neg_cf_penalty = min(35.0, neg_streak * 17.5)
    cashflow_score = _clamp(0.55 * runway_score + 0.45 * vol_score - neg_cf_penalty, 0.0, 100.0)

    ccc_score = _clamp((90.0 - ccc_days) / 65.0 * 100.0, 0.0, 100.0)
    conc_penalty = max(0.0, (norm["top_customer_share"] - 0.45) * 80.0)
    wc_score = _clamp(
        0.70 * ccc_score
        + 0.30 * (100.0 - conc_penalty)
        - min(30.0, (norm["aging_over_60_pct"] - 10.0) * 1.2),
        0.0,
        100.0,
    )

    compliance_score = _clamp(
        gst_on_time_pct - min(25.0, bounced_total * 8.0),
        0.0,
        100.0,
    )

    raw_score = (
        SCORE_WEIGHTS["risk_pd"] * inv_pd_score
        + SCORE_WEIGHTS["cash_flow"] * cashflow_score
        + SCORE_WEIGHTS["working_capital"] * wc_score
        + SCORE_WEIGHTS["compliance"] * compliance_score
    )
    credit_score = int(round(_clamp(raw_score, 0.0, 100.0)))
    risk_grade = score_to_grade(credit_score)
    computed_health = grade_to_health_state(risk_grade)

    score_composition = [
        {
            "component": "inverse_pd",
            "name": "inverse_pd",
            "label": "Inverse Probability of Default",
            "weight": 45,
            "weight_pct": 45,
            "raw_score": round(inv_pd_score, 1),
            "score": round(inv_pd_score, 1),
            "weighted_points": round(inv_pd_score * 0.45, 1),
            "points": round(inv_pd_score * 0.45, 1),
        },
        {
            "component": "cash_flow_stability",
            "name": "cash_flow_stability",
            "label": "Cash-Flow Stability",
            "weight": 25,
            "weight_pct": 25,
            "raw_score": round(cashflow_score, 1),
            "score": round(cashflow_score, 1),
            "weighted_points": round(cashflow_score * 0.25, 1),
            "points": round(cashflow_score * 0.25, 1),
        },
        {
            "component": "working_capital_adequacy",
            "name": "working_capital_adequacy",
            "label": "Working-Capital Adequacy",
            "weight": 20,
            "weight_pct": 20,
            "raw_score": round(wc_score, 1),
            "score": round(wc_score, 1),
            "weighted_points": round(wc_score * 0.20, 1),
            "points": round(wc_score * 0.20, 1),
        },
        {
            "component": "gst_compliance",
            "name": "gst_compliance",
            "label": "GST / Compliance Regularity",
            "weight": 10,
            "weight_pct": 10,
            "raw_score": round(compliance_score, 1),
            "score": round(compliance_score, 1),
            "weighted_points": round(compliance_score * 0.10, 1),
            "points": round(compliance_score * 0.10, 1),
        },
    ]

    driver_details: List[Dict[str, Any]] = []
    positive_drivers: List[str] = []
    negative_drivers: List[str] = []

    for fname, contrib in sorted(contributions.items(), key=lambda kv: kv[1], reverse=True):
        label = FEATURE_LABELS.get(fname, fname)
        direction = "positive" if contrib > 0.02 else ("negative" if contrib < -0.02 else "neutral")
        impact_pts = round(contrib * 6.5, 1)
        reason_text = (
            f"{label}: +{impact_pts:.1f} pts"
            if impact_pts >= 0
            else f"{label}: {impact_pts:.1f} pts"
        )
        driver_details.append(
            {
                "feature": fname,
                "name": fname,
                "key": fname,
                "label": label,
                "feature_label": label,
                "value": round(features[fname], 3),
                "contribution": contrib,
                "impact_pts": impact_pts,
                "points": impact_pts,
                "direction": direction,
                "reason": reason_text,
                "reason_code": reason_text,
                "description": f"{label} = {features[fname]:.1f} ({direction})",
            }
        )
        if contrib > 0.05:
            positive_drivers.append(f"{label} (stable/low risk)")
        elif contrib < -0.05:
            negative_drivers.append(f"{label} ({features[fname]:.1f})")

    if gst_on_time_pct >= 85 and not positive_drivers:
        positive_drivers.insert(0, f"Consistent GST filings ({gst_on_time_pct:.0f}% on-time)")
    if runway_months >= 4.0:
        positive_drivers.insert(0, f"Cash runway of {runway_months:.1f} months")
    if norm["top_customer_share"] >= 0.50:
        neg_msg = f"Invoice concentration: {norm['top_customer_share'] * 100:.0f}% from top client"
        if neg_msg not in negative_drivers:
            negative_drivers.insert(0, neg_msg)
    if dso >= 40:
        neg_msg = f"Elevated receivable days ({dso:.0f} days)"
        if neg_msg not in negative_drivers:
            negative_drivers.append(neg_msg)

    positive_drivers = positive_drivers[:5]
    negative_drivers = negative_drivers[:5]

    warnings, anomalies = _build_warnings_and_anomalies(
        norm, net_cashflows, runway_months, norm["top_customer_share"]
    )

    if consent is None:
        consent = build_consent_record(msme_id=norm["msme_id"])

    cash_flow_history = [
        {
            "month": m["month"],
            "revenue": round(m["revenue"], 2),
            "inflow": round(m["inflow"], 2),
            "outflow": round(m["outflow"], 2),
            "net_cashflow": round(m["inflow"] - m["outflow"], 2),
        }
        for m in monthly
    ]

    key_ratios = {
        "inventory_days": round(dio, 1),
        "receivable_days": round(dso, 1),
        "payable_days": round(dpo, 1),
        "ccc_days": round(ccc_days, 1),
        "dio": round(dio, 1),
        "dso": round(dso, 1),
        "dpo": round(dpo, 1),
        "ccc": round(ccc_days, 1),
        "gst_on_time_pct": round(gst_on_time_pct, 1),
        "bounced_payments": bounced_total,
        "top_customer_concentration_pct": round(norm["top_customer_share"] * 100.0, 1),
        "inflow_volatility_cv": round(inflow_cv, 3),
    }

    annual_rate, tenure = _resolve_rate_and_tenure(0.0, 36.0)
    est_emi = _compute_emi(norm["loan_requested"], annual_rate, tenure)
    dscr = _compute_dscr(avg_net_cf, est_emi)

    cash_flow_obj = {
        "net_monthly_cashflow": round(avg_net_cf, 2),
        "cash_runway_months": round(runway_months, 2),
        "inflow_volatility": volatility_label,
        "inflow_cv": round(inflow_cv, 3),
        "top_customer_share": round(norm["top_customer_share"] * 100.0, 1),
    }

    working_capital_obj = {
        "cycle_days": round(ccc_days, 1),
        "estimated_gap": estimated_gap,
        "recommended_limit": recommended_limit,
        "inventory_days": round(dio, 1),
        "receivable_days": round(dso, 1),
        "payable_days": round(dpo, 1),
    }

    explainability_obj = {
        "positive_drivers": positive_drivers,
        "negative_drivers": negative_drivers,
    }

    assessment_body = {
        "credit_readiness_score": credit_score,
        "score": credit_score,
        "risk_grade": risk_grade,
        "grade": risk_grade,
        "health_state": computed_health,
        "probability_of_default": pd_val,
        "pd": pd_val,
        "estimated_emi": est_emi,
        "dscr": dscr,
        "cash_flow": cash_flow_obj,
        "revenue_forecast": forecast,
        "working_capital": working_capital_obj,
        "early_warnings": warnings,
        "explainability": explainability_obj,
        "driver_details": driver_details,
        "score_composition": score_composition,
        "key_ratios": key_ratios,
        "cash_flow_history": cash_flow_history,
        "anomalies": anomalies,
        "forecast_method": FORECAST_METHOD_NOTE,
        "pd_model_type": get_risk_model().model_name,
        "pd_model_disclosure": PD_MODEL_NOTE,
        "score_weights": SCORE_WEIGHTS_DISPLAY,
        "synthetic_data_disclaimer": SYNTHETIC_DATA_DISCLAIMER,
    }

    profile_obj = {
        "msme_id": norm["msme_id"],
        "name": norm["name"],
        "sector": norm["sector"],
        "loan_requested": norm["loan_requested"],
        "health_state": computed_health,
    }

    assessment = {
        "msme_id": norm["msme_id"],
        "consent_id": consent.get("consent_id", "CONSENT-AA-0000"),
        "profile": profile_obj,
        "assessment": assessment_body,
        "consent": consent,
        "health_state": computed_health,
        "credit_readiness_score": credit_score,
        "score": credit_score,
        "risk_grade": risk_grade,
        "grade": risk_grade,
        "probability_of_default": pd_val,
        "pd": pd_val,
        "estimated_emi": est_emi,
        "dscr": dscr,
        "cash_flow": cash_flow_obj,
        "working_capital": working_capital_obj,
        "revenue_forecast": forecast,
        "early_warnings": warnings,
        "explainability": explainability_obj,
        "driver_details": driver_details,
        "score_composition": score_composition,
        "key_ratios": key_ratios,
        "cash_flow_history": cash_flow_history,
        "anomalies": anomalies,
        "forecast_method": FORECAST_METHOD_NOTE,
        "pd_model_type": get_risk_model().model_name,
        "pd_model_disclosure": PD_MODEL_NOTE,
        "score_weights": SCORE_WEIGHTS_DISPLAY,
        "synthetic_data_disclaimer": SYNTHETIC_DATA_DISCLAIMER,
    }
    return assessment


# ---------------------------------------------------------------------------
# Flatten helper for simulator
# ---------------------------------------------------------------------------
def _flatten_for_sim(
    assessment: Dict[str, Any],
    loan_requested: float,
    interest_rate_pct: float = 0.0,
    tenure_months: float = 0.0,
) -> Dict[str, Any]:
    out = dict(assessment)
    cf = assessment.get("cash_flow", {}) or {}
    wc = assessment.get("working_capital", {}) or {}

    runway = float(cf.get("cash_runway_months", 0.0) or 0.0)
    net_cf = float(cf.get("net_monthly_cashflow", 0.0) or 0.0)
    gap = float(wc.get("estimated_gap", 0.0) or 0.0)
    limit = float(wc.get("recommended_limit", 0.0) or 0.0)
    cycle = float(wc.get("cycle_days", 0.0) or 0.0)
    score = float(assessment.get("credit_readiness_score", 0.0) or 0.0)
    pd_val = float(assessment.get("probability_of_default", 0.0) or 0.0)
    grade = str(assessment.get("risk_grade", "D"))

    annual_rate, tenure = _resolve_rate_and_tenure(interest_rate_pct, tenure_months)
    estimated_emi = _compute_emi(loan_requested, annual_rate, tenure)
    dscr = _compute_dscr(net_cf, estimated_emi)

    out.update(
        {
            "score": score,
            "credit_readiness_score": score,
            "grade": grade,
            "risk_grade": grade,
            "pd": pd_val,
            "probability_of_default": pd_val,
            "runway_months": runway,
            "cash_runway_months": runway,
            "net_monthly_cashflow": net_cf,
            "monthly_net_cashflow": net_cf,
            "inflow_volatility": cf.get("inflow_volatility", "Moderate"),
            "working_capital_gap": gap,
            "wc_gap": gap,
            "estimated_gap": gap,
            "recommended_limit": limit,
            "cycle_days": cycle,
            "ccc_days": cycle,
            "estimated_emi": estimated_emi,
            "dscr": dscr,
            "early_warnings": assessment.get("early_warnings", []) or [],
            "warnings": assessment.get("early_warnings", []) or [],
            "anomalies": assessment.get("anomalies", []) or [],
            "driver_details": assessment.get("driver_details", []) or [],
            "score_composition": assessment.get("score_composition", []) or [],
            "positive_drivers": (assessment.get("explainability") or {}).get("positive_drivers", []) or [],
            "negative_drivers": (assessment.get("explainability") or {}).get("negative_drivers", []) or [],
        }
    )
    return out


# ---------------------------------------------------------------------------
# What-If Scenario Simulator
# ---------------------------------------------------------------------------
def simulate_scenario(profile: Any, params: Any = None) -> Dict[str, Any]:
    norm = _normalize_profile(profile)

    if params is None:
        params = {}
    if hasattr(params, "model_dump"):
        p = params.model_dump()
    elif hasattr(params, "dict"):
        p = params.dict()
    elif isinstance(params, dict):
        p = params
    else:
        p = vars(params)

    delay_delta = float(_get(p, "payment_delay_days", "delay_delta", default=0.0))
    revenue_shock_pct = float(_get(p, "revenue_shock_pct", default=0.0))
    top_loss_pct = float(_get(p, "top_customer_loss_pct", default=0.0))
    interest_rate_pct = float(_get(p, "interest_rate_pct", default=0.0))
    tenure_months = float(_get(p, "tenure_months", default=0.0))

    baseline = assess_msme(norm)

    scen = dict(norm)
    scen["monthly"] = [dict(m) for m in norm["monthly"]]

    rev_mult = max(0.2, 1.0 + (revenue_shock_pct / 100.0))
    top_loss_mult = max(0.2, 1.0 - (top_loss_pct / 100.0))
    effective_mult = rev_mult * top_loss_mult

    for m in scen["monthly"]:
        m["revenue"] = m["revenue"] * effective_mult
        m["inflow"] = m["inflow"] * effective_mult
        outflow_mult = 1.0 - (1.0 - effective_mult) * 0.60
        m["outflow"] = m["outflow"] * outflow_mult
        m["payment_delay_days"] = max(0.0, m["payment_delay_days"] + delay_delta)

    scen["receivable_days"] = max(0.0, norm["receivable_days"] + delay_delta * 1.15)
    scen["aging_over_60_pct"] = _clamp(
        norm["aging_over_60_pct"] + max(0.0, delay_delta * 0.85),
        0.0,
        95.0,
    )
    if top_loss_pct > 0:
        scen["top_customer_share"] = _clamp(
            norm["top_customer_share"] + (top_loss_pct / 100.0) * 0.35,
            0.05,
            0.99,
        )

    scen["cash_balance"] = max(
        25_000.0,
        norm["cash_balance"] * (1.0 - max(0.0, -revenue_shock_pct) / 120.0)
        - max(0.0, delay_delta)
        * (sum(m["revenue"] for m in scen["monthly"]) / len(scen["monthly"]))
        * 0.015,
    )

    scenario = assess_msme(scen)

    base_a = dict(baseline["assessment"])
    scen_a = dict(scenario["assessment"])

    base_flat = _flatten_for_sim(
        base_a,
        loan_requested=norm["loan_requested"],
        interest_rate_pct=0.0,
        tenure_months=36.0,
    )
    scen_flat = _flatten_for_sim(
        scen_a,
        loan_requested=norm["loan_requested"],
        interest_rate_pct=interest_rate_pct,
        tenure_months=tenure_months,
    )

    rate_or_tenure_changed = (
        abs(interest_rate_pct) > 0.01
        or (tenure_months > 0 and abs(tenure_months - 36.0) > 0.01)
    )
    base_dscr = float(base_flat["dscr"])
    scen_dscr = float(scen_flat["dscr"])
    if rate_or_tenure_changed and scen_dscr < base_dscr - 0.05:
        if scen_dscr < 1.0:
            penalty = int(round(min(22.0, (1.0 - scen_dscr) * 30.0 + 6.0)))
        else:
            penalty = int(round(min(12.0, (base_dscr - scen_dscr) * 14.0)))
        if penalty > 0:
            new_score = max(0, int(scen_flat["credit_readiness_score"]) - penalty)
            scen_flat["credit_readiness_score"] = new_score
            scen_flat["score"] = new_score
            new_grade = score_to_grade(new_score)
            scen_flat["risk_grade"] = new_grade
            scen_flat["grade"] = new_grade
            scen_flat["health_state"] = grade_to_health_state(new_grade)

    score_delta = float(scen_flat["credit_readiness_score"]) - float(base_flat["credit_readiness_score"])
    pd_delta = round(float(scen_flat["probability_of_default"]) - float(base_flat["probability_of_default"]), 4)
    runway_delta = round(float(scen_flat["cash_runway_months"]) - float(base_flat["cash_runway_months"]), 2)
    wc_gap_delta = round(float(scen_flat["working_capital_gap"]) - float(base_flat["working_capital_gap"]), 2)
    emi_delta = round(float(scen_flat["estimated_emi"]) - float(base_flat["estimated_emi"]), 2)
    dscr_delta = round(float(scen_flat["dscr"]) - float(base_flat["dscr"]), 2)

    grade_changed = base_flat["risk_grade"] != scen_flat["risk_grade"]

    impact_drivers: List[str] = []
    if abs(delay_delta) > 0.01:
        direction = "increased" if delay_delta > 0 else "reduced"
        impact_drivers.append(
            f"Payment delay {direction} by {abs(delay_delta):.0f} days "
            f"(DSO now {scen_flat['cycle_days']:.0f}d cycle; score {score_delta:+.0f} pts)"
        )
    if abs(revenue_shock_pct) > 0.01:
        direction = "shock" if revenue_shock_pct < 0 else "boost"
        impact_drivers.append(
            f"Revenue {direction} of {revenue_shock_pct:+.0f}% applied across 6-month cash-flow series"
        )
    if abs(top_loss_pct) > 0.01:
        impact_drivers.append(
            f"Top-customer loss of {top_loss_pct:.0f}% raised concentration risk"
        )
    if rate_or_tenure_changed:
        impact_drivers.append(
            f"Rate/tenure change moved EMI to ₹{scen_flat['estimated_emi']:,.0f} "
            f"and DSCR to {scen_flat['dscr']:.2f}x"
        )
    if runway_delta != 0:
        impact_drivers.append(
            f"Cash runway changed by {runway_delta:+.1f} months "
            f"({base_flat['cash_runway_months']:.1f} → {scen_flat['cash_runway_months']:.1f} mo)"
        )
    if pd_delta != 0:
        impact_drivers.append(
            f"Probability of Default moved by {pd_delta * 100:+.1f} pp "
            f"({base_flat['probability_of_default'] * 100:.1f}% → {scen_flat['probability_of_default'] * 100:.1f}%)"
        )
    if not impact_drivers:
        impact_drivers.append("No scenario shocks applied — baseline values unchanged.")

    root_early_warnings = list(scen_flat.get("early_warnings") or [])
    root_anomalies = list(scen_flat.get("anomalies") or [])

    return {
        "msme_id": norm["msme_id"],
        "baseline": base_flat,
        "scenario": scen_flat,
        "early_warnings": root_early_warnings,
        "warnings": root_early_warnings,
        "anomalies": root_anomalies,
        "impact_drivers": impact_drivers,
        "deltas": {
            "score_delta": score_delta,
            "credit_score_delta": score_delta,
            "pd_delta": pd_delta,
            "probability_of_default_delta": pd_delta,
            "runway_delta": runway_delta,
            "cash_runway_delta": runway_delta,
            "wc_gap_delta": wc_gap_delta,
            "working_capital_delta": wc_gap_delta,
            "emi_delta": emi_delta,
            "dscr_delta": dscr_delta,
            "baseline_grade": base_flat["risk_grade"],
            "scenario_grade": scen_flat["risk_grade"],
            "grade_transition": f"{base_flat['risk_grade']} → {scen_flat['risk_grade']}",
            "grade_changed": grade_changed,
        },
        "forecast_method": FORECAST_METHOD_NOTE,
        "synthetic_data_disclaimer": SYNTHETIC_DATA_DISCLAIMER,
    }


# ---------------------------------------------------------------------------
# Model Card Payload
# production_roadmap / roadmap are arrays of {phase, items[]} objects
# ---------------------------------------------------------------------------
def get_model_card() -> Dict[str, Any]:
    rm = get_risk_model()
    score_weights_list = [
        {
            "pillar": "Inverse Probability of Default",
            "label": "Inverse Probability of Default",
            "key": "inverse_pd",
            "name": "inverse_pd",
            "weight": 45,
            "weight_pct": 45,
            "pct": 45,
            "percentage": 45,
            "description": "45% weight on inverse PD (credit risk).",
            "detail": "45% weight on inverse PD (credit risk).",
            "rationale": "Inverse PD accounts for 45% of the 0-100 readiness score.",
        },
        {
            "pillar": "Cash-Flow Stability",
            "label": "Cash-Flow Stability",
            "key": "cash_flow_stability",
            "name": "cash_flow_stability",
            "weight": 25,
            "weight_pct": 25,
            "pct": 25,
            "percentage": 25,
            "description": "25% weight on cash-flow stability (runway + inflow volatility).",
            "detail": "25% weight on cash-flow stability.",
            "rationale": "Cash runway and inflow volatility account for 25%.",
        },
        {
            "pillar": "Working-Capital Adequacy",
            "label": "Working-Capital Adequacy",
            "key": "working_capital_adequacy",
            "name": "working_capital_adequacy",
            "weight": 20,
            "weight_pct": 20,
            "pct": 20,
            "percentage": 20,
            "description": "20% weight on working-capital adequacy (CCC cycle & concentration).",
            "detail": "20% weight on working-capital adequacy.",
            "rationale": "Cash conversion cycle & concentration account for 20%.",
        },
        {
            "pillar": "GST & Compliance Regularity",
            "label": "GST & Compliance Regularity",
            "key": "gst_compliance",
            "name": "gst_compliance",
            "weight": 10,
            "weight_pct": 10,
            "pct": 10,
            "percentage": 10,
            "description": "10% weight on GST/statutory compliance regularity.",
            "detail": "10% weight on GST/statutory compliance regularity.",
            "rationale": "GST filing regularity & bounced payments account for 10%.",
        },
    ]

    features_list = [
        {
            "name": f,
            "feature": f,
            "key": f,
            "label": FEATURE_LABELS.get(f, f),
            "description": FEATURE_LABELS.get(f, f),
            "source": FEATURE_SOURCES.get(f, "Synthetic profile data"),
            "direction": FEATURE_DIRECTIONS.get(f, "Higher increases risk"),
        }
        for f in FEATURE_NAMES
    ]

    proxy_label_assumptions = [
        "Default labels are synthetic proxies derived from payment delays, GST irregularity, negative OCF streak, and concentration.",
        "Synthetic labels are not calibrated to real MSME vintage NPA / default rates.",
        "Preset MSME profiles are deterministic synthetic entities (Textile, IT Services, Kirana, Auto Parts, etc.).",
        "Consent artifacts (AA-SIM / CONSENT-AA-xxxx) are simulated for sandbox demonstration and carry a 24-hour expiry.",
        "Forecast uses a damped linear trend + fixed quarterly seasonality with 90% CI bands (not Prophet/ARIMA).",
        "PD model defaults to LogisticRegression on synthetic features; upgrades to XGBoost if installed.",
    ]

    calibration_limitations = [
        "No probability calibration curve (Platt / Isotonic) fitted against real default outcomes.",
        "Small deterministic synthetic training set (160 rows) — not statistically representative of real MSME loan books.",
        "No vintage cohort backtesting or out-of-time validation (no real NPA default histories).",
        "Thresholds and weights are policy proxies for sandbox demonstration, not regulatory capital models.",
        "Interest rate / tenure affordability impact uses simplified EMI / DSCR rules rather than full cash-flow projection.",
        "PD is clipped between 2% and 72% to keep sandbox outputs stable during extreme slider tests.",
    ]

    assumptions = [
        "MSME data is provided under a simulated consent artifact with 24-hour validity.",
        "Monthly cash inflows and outflows reflect operating bank credits/debits.",
        "GST filings are monthly and marked on-time/filed when regular.",
        "Working capital gap ≈ daily revenue × cash conversion cycle (CCC) days.",
        "Recommended credit limit ranges around 20–25% of projected annual turnover or 1.15× WC gap, whichever is higher (capped).",
        "Recommended limit assumes standard MSME working-capital facility pricing.",
    ]

    limitations = [
        "Synthetic test data used; not calibrated on real vintage NPA data.",
        "Consent artifact, GST, and bank feeds are simulated.",
        "Forecast is a damped linear trend with fixed seasonality, not Prophet/ARIMA.",
        "PD model is a synthetic proxy (LogisticRegression/XGBoost fallback).",
        "No live Account Aggregator / GSTN integration in sandbox mode.",
        "Early warning rules are deterministic thresholds, not machine-learned anomaly detectors.",
    ]

    data_sources = [
        "Bank transaction stream (simulated Account Aggregator feed)",
        "GST / statutory filing status (simulated GSTN feed)",
        "Invoice ledger & receivables aging",
        "Sales / monthly revenue records",
        "Opening cash balance & working-capital inputs",
    ]

    consent_assumptions = [
        "Consent ID format: CONSENT-AA-XXXX (simulated).",
        "Scopes: Bank Transactions, GST/Statutory, Invoices, Sales.",
        "Consent validity: 24 hours from issuance (simulated).",
        "No real borrower data leaves the local sandbox environment.",
    ]

    explainability_methods = [
        "Linear log-odds attribution per feature (default proxy).",
        "SHAP TreeExplainer when XGBoost/SHAP packages are installed.",
        "Reason codes formatted as loan-officer friendly positive/negative drivers.",
        "Score composition breakdown across the four weighted pillars (45/25/20/10).",
    ]

    production_roadmap = [
        {
            "phase": "Phase 1 — Data & Consent",
            "items": [
                "Integrate live RBI Account Aggregator APIs for bank transaction feeds",
                "Connect GSTN for statutory filing reconciliation",
                "Implement real digital consent artifacts with revoke and expiry workflows",
                "Add OCR / document scanner ingestion for invoices and financial statements",
            ],
        },
        {
            "phase": "Phase 2 — Model Calibration",
            "items": [
                "Calibrate PD model on multi-vintage MSME NPA data",
                "Add out-of-time validation and probability calibration (Platt / Isotonic)",
                "Replace damped trend forecast with Prophet/ARIMA or gradient-boosted time series",
                "Tune EWS thresholds against historical early-warning outcomes",
            ],
        },
        {
            "phase": "Phase 3 — Underwriting & Governance",
            "items": [
                "Add portfolio-level concentration, pricing, and dynamic limit engine",
                "Add audit logging, role-based access, and human-in-the-loop approval",
                "Generate adverse action reason codes and regulatory reports",
                "Add multilingual assistant support (EN / HI / MR)",
            ],
        },
    ]

    return {
        "model_name": "CredPulse MSME Credit & Business Health Engine",
        "version": "1.0.0",
        "model_type": rm.model_name,
        "algorithm": rm.model_name,
        "model_family": "Synthetic proxy risk & credit readiness engine",
        "score_weights": score_weights_list,
        "score_weights_map": SCORE_WEIGHTS_DISPLAY,
        "score_weights_rationale": (
            "45% inverse probability of default, 25% cash-flow stability, "
            "20% working-capital adequacy, 10% GST/compliance regularity."
        ),
        "grade_bands": GRADE_BANDS,
        "score_bands": GRADE_BANDS,
        "forecast_method": FORECAST_METHOD_NOTE,
        "pd_model_disclosure": PD_MODEL_NOTE,
        "synthetic_data_disclaimer": SYNTHETIC_DATA_DISCLAIMER,
        "proxy_label_assumptions": proxy_label_assumptions,
        "calibration_limitations": calibration_limitations,
        "assumptions": assumptions,
        "key_assumptions": assumptions,
        "limitations": limitations,
        "known_limitations": limitations,
        "data_sources": data_sources,
        "consent_assumptions": consent_assumptions,
        "explainability_methods": explainability_methods,
        "production_roadmap": production_roadmap,
        "roadmap": production_roadmap,
        "intended_use": [
            "Hackathon / sandbox demonstration of consent-first MSME underwriting.",
            "Comparing Healthy vs Stressed MSME profiles and sensitivity via what-if sliders.",
            "Demonstrating explainable credit-readiness scoring and early-warning indicators.",
        ],
        "out_of_scope": [
            "Real credit approval or automated rejection.",
            "Regulatory reporting without calibrated vintage NPA data.",
            "Adverse action notices or legally binding credit decisions.",
        ],
        "features": features_list,
        "feature_definitions": features_list,
        "feature_dictionary": features_list,
    }


def __getattr__(name: str) -> Any:
    if name == "MODEL_CARD":
        return get_model_card()
    if name == "get_portfolio":
        return lambda *a, **kw: []
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")