from __future__ import annotations

import csv
import io
import json
import logging
import random
import time
from datetime import datetime, timezone
from typing import Any, Optional

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .engines import (
    FEATURE_LABELS,
    FEATURE_ORDER,
    RISK_MODEL,
    assess_msme,
    build_consent_record,
    simulate_scenario,
)
from .schemas import (
    AssessRequest,
    AssessResponse,
    ConsentRecord,
    ConsentRequest,
    PortfolioItem,
    SimulateRequest,
    SimulateResponse,
)
from .storage import (
    get_consent,
    get_custom_profile,
    init_db,
    list_custom_profiles,
    save_consent,
    save_custom_profile,
)
from .synthetic_data import PRESET_INDEX, PRESET_MSMES

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger("ft06.api")

app = FastAPI(
    title="FT-06 — MSME Underwriting Sandbox API",
    version="0.1.0",
    description=(
        "Consent-based MSME financial health, credit readiness scoring, explainability, "
        "revenue forecasting, and what-if simulation sandbox. Synthetic data only."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup() -> None:
    init_db()
    logger.info("FT-06 backend initialized | model=%s", RISK_MODEL.model_name)


@app.middleware("http")
async def request_timer(request: Request, call_next):
    t0 = time.perf_counter()
    response = await call_next(request)
    elapsed_ms = (time.perf_counter() - t0) * 1000
    response.headers["X-Process-Time-Ms"] = f"{elapsed_ms:.1f}"
    logger.info("%s %s -> %d (%.1fms)", request.method, request.url.path, response.status_code, elapsed_ms)
    return response


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled error on %s: %s", request.url.path, exc)
    return JSONResponse(
        status_code=500,
        content={
            "error": "internal_server_error",
            "message": "An unexpected error occurred while processing the underwriting request.",
            "detail": str(exc),
        },
    )


def _resolve_profile(msme_id: str) -> dict[str, Any]:
    if msme_id in PRESET_INDEX:
        return PRESET_INDEX[msme_id]
    custom = get_custom_profile(msme_id)
    if custom:
        return custom
    raise HTTPException(
        status_code=404,
        detail=f"MSME profile '{msme_id}' not found. Choose a valid preset ID from /api/portfolio or upload data via /api/upload.",
    )


def _resolve_or_create_consent(consent_id: Optional[str], msme_id: str) -> ConsentRecord:
    if consent_id:
        existing = get_consent(consent_id)
        if existing:
            return ConsentRecord(**existing)
        # Accept well-formed client-side simulated consent IDs seamlessly
        rec = build_consent_record(consent_id, msme_id=msme_id)
        save_consent(rec.consent_id, msme_id, rec.model_dump(), rec.created_at)
        return rec

    # Deterministic default consent ID for MSME-1042 demo alignment
    if msme_id == "MSME-1042":
        cid = "CONSENT-AA-8831"
    else:
        suffix = abs(hash(msme_id)) % 9000 + 1000
        cid = f"CONSENT-AA-{suffix}"
    existing = get_consent(cid)
    if existing:
        return ConsentRecord(**existing)
    rec = build_consent_record(cid, msme_id=msme_id)
    save_consent(rec.consent_id, msme_id, rec.model_dump(), rec.created_at)
    return rec


def _normalize_uploaded_payload(
    raw_bytes: bytes,
    filename: str,
    name_override: Optional[str],
    sector_override: Optional[str],
    loan_override: Optional[int],
) -> dict[str, Any]:
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    lower = (filename or "").lower()
    text = raw_bytes.decode("utf-8-sig", errors="replace").strip()
    if not text:
        raise HTTPException(status_code=400, detail="Uploaded file contains no readable text.")

    series: list[dict[str, Any]] = []
    meta: dict[str, Any] = {}

    if lower.endswith(".json") or text.startswith("{") or text.startswith("["):
        try:
            parsed = json.loads(text)
        except json.JSONDecodeError as exc:
            raise HTTPException(status_code=400, detail=f"Invalid JSON syntax: {exc.msg} (line {exc.lineno}).")

        if isinstance(parsed, dict):
            meta = parsed.get("profile", parsed)
            raw_series = parsed.get("monthly_series") or parsed.get("records") or parsed.get("data") or []
            if not isinstance(raw_series, list) or len(raw_series) == 0:
                raise HTTPException(
                    status_code=400,
                    detail="JSON must contain a non-empty 'monthly_series' (or 'records' / 'data') array with monthly revenue, inflow, and outflow.",
                )
            rows = raw_series
        elif isinstance(parsed, list):
            if len(parsed) == 0:
                raise HTTPException(status_code=400, detail="JSON array is empty.")
            rows = parsed
        else:
            raise HTTPException(status_code=400, detail="Unsupported JSON structure. Expected an object or array of monthly rows.")
    elif lower.endswith(".csv") or "," in text.splitlines()[0]:
        reader = csv.DictReader(io.StringIO(text))
        if not reader.fieldnames:
            raise HTTPException(status_code=400, detail="CSV is missing a header row.")
        rows = list(reader)
        if not rows:
            raise HTTPException(status_code=400, detail="CSV contains headers but zero data rows.")
    else:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file format. Please upload a valid .csv or .json file.",
        )

    def _num(row: dict[str, Any], keys: list[str], default: float | None = None) -> float:
        for k in keys:
            for rk, rv in row.items():
                if rk and rk.strip().lower() == k.lower() and rv not in (None, ""):
                    try:
                        cleaned = str(rv).replace(",", "").replace("₹", "").replace("$", "").strip()
                        return float(cleaned)
                    except ValueError:
                        raise HTTPException(
                            status_code=400,
                            detail=f"Invalid numeric value '{rv}' in column '{rk}'.",
                        )
        if default is not None:
            return default
        raise HTTPException(
            status_code=400,
            detail=f"Missing required field (expected one of: {', '.join(keys)}).",
        )

    for idx, row in enumerate(rows[:24]):
        if not isinstance(row, dict):
            raise HTTPException(status_code=400, detail=f"Row {idx + 1} is not a valid object.")
        month = (
            row.get("month")
            or row.get("Month")
            or row.get("period")
            or f"2025-{(idx % 12) + 1:02d}"
        )
        rev = _num(row, ["revenue", "sales", "monthly_revenue", "turnover"])
        inflow = _num(row, ["inflow", "bank_inflow", "credits", "cash_inflow"], default=rev * 0.96)
        outflow = _num(row, ["outflow", "bank_outflow", "debits", "cash_outflow"], default=inflow * 0.84)
        gst = _num(row, ["gst_declared", "gst", "gstr3b", "gst_sales"], default=rev * 0.98)
        bounced = int(round(_num(row, ["bounced_count", "bounces", "cheque_returns"], default=0)))
        if rev < 0 or inflow < 0 or outflow < 0:
            raise HTTPException(status_code=400, detail=f"Row {idx + 1} contains negative revenue/cashflow values.")
        series.append(
            {
                "month": str(month).strip(),
                "revenue": rev,
                "inflow": inflow,
                "outflow": outflow,
                "gst_declared": gst,
                "bounced_count": max(0, bounced),
            }
        )

    if len(series) < 2:
        raise HTTPException(
            status_code=400,
            detail="Please provide at least 2 months of data to compute trend, volatility, and forecast intervals.",
        )

    avg_rev = sum(r["revenue"] for r in series) / len(series)
    avg_gst = sum(r["gst_declared"] for r in series) / len(series)
    avg_inflow = sum(r["inflow"] for r in series) / len(series)
    gst_var = abs(avg_gst - avg_inflow) / max(avg_inflow, 1.0) * 100.0

    raw_metrics = meta.get("metrics", {}) if isinstance(meta.get("metrics"), dict) else {}
    msme_id = f"MSME-U{random.randint(1000, 9999)}"
    name = (name_override or meta.get("name") or f"Uploaded Entity ({filename})").strip()
    sector = (sector_override or meta.get("sector") or "General Trading").strip()
    loan_requested = int(loan_override or meta.get("loan_requested") or max(500000, round(avg_rev * 0.75 / 10000) * 10000))

    return {
        "msme_id": msme_id,
        "name": name,
        "sector": sector,
        "location": meta.get("location") or "Uploaded Dataset",
        "years_in_business": int(meta.get("years_in_business") or 4),
        "employees": int(meta.get("employees") or 25),
        "gstin_masked": meta.get("gstin_masked") or "SIMUL••••U1Z0",
        "loan_requested": loan_requested,
        "featured_demo": False,
        "summary": f"Normalized from uploaded file '{filename}' ({len(series)} monthly periods).",
        "monthly_series": series,
        "metrics": {
            "cash_balance": float(raw_metrics.get("cash_balance", avg_rev * 0.65)),
            "dio_days": int(raw_metrics.get("dio_days", 26)),
            "dso_days": int(raw_metrics.get("dso_days", 38)),
            "dpo_days": int(raw_metrics.get("dpo_days", 24)),
            "top_customer_share_pct": float(raw_metrics.get("top_customer_share_pct", 34.0)),
            "top_buyer_delay_days": int(raw_metrics.get("top_buyer_delay_days", 12)),
            "overdue_ratio_pct": float(raw_metrics.get("overdue_ratio_pct", 10.5)),
            "aged_60_plus_pct": float(raw_metrics.get("aged_60_plus_pct", 4.2)),
            "gst_ontime_ratio": float(raw_metrics.get("gst_ontime_ratio", 0.92)),
            "gst_bank_variance_pct": float(raw_metrics.get("gst_bank_variance_pct", round(gst_var, 1))),
            "existing_debt_monthly": float(raw_metrics.get("existing_debt_monthly", avg_rev * 0.04)),
            "inventory_trend_days_delta": int(raw_metrics.get("inventory_trend_days_delta", 3)),
        },
    }


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/portfolio", response_model=list[PortfolioItem])
def get_portfolio() -> list[PortfolioItem]:
    items: list[PortfolioItem] = []
    all_profiles = list(PRESET_MSMES) + list_custom_profiles()
    for p in all_profiles:
        consent = build_consent_record("CONSENT-AA-PORT", p["msme_id"])
        assessed = assess_msme(p, consent)
        warns = assessed.assessment.early_warnings
        items.append(
            PortfolioItem(
                msme_id=p["msme_id"],
                name=p["name"],
                sector=p["sector"],
                location=p.get("location", "India"),
                loan_requested=int(p["loan_requested"]),
                health_state=assessed.health_state,
                credit_readiness_score=assessed.assessment.credit_readiness_score,
                risk_grade=assessed.assessment.risk_grade,
                probability_of_default=assessed.assessment.probability_of_default,
                net_monthly_cashflow=assessed.assessment.cash_flow.net_monthly_cashflow,
                cash_runway_months=assessed.assessment.cash_flow.cash_runway_months,
                early_warning_count=sum(1 for w in warns if w.severity != "LOW"),
                high_severity_count=sum(1 for w in warns if w.severity == "HIGH"),
                featured_demo=bool(p.get("featured_demo", False)),
                summary=p.get("summary", ""),
            )
        )
    return items


@app.post("/api/consent", response_model=ConsentRecord)
def create_consent(req: ConsentRequest) -> ConsentRecord:
    if req.msme_id == "MSME-1042":
        cid = "CONSENT-AA-8831"
    else:
        cid = f"CONSENT-AA-{random.randint(1000, 9999)}"
    rec = build_consent_record(
        consent_id=cid,
        msme_id=req.msme_id,
        purpose=req.purpose,
        expiry_hours=req.expiry_hours,
        scopes=req.scopes,
    )
    save_consent(rec.consent_id, req.msme_id, rec.model_dump(), rec.created_at)
    return rec


@app.get("/api/consent/{consent_id}", response_model=ConsentRecord)
def fetch_consent(consent_id: str) -> ConsentRecord:
    found = get_consent(consent_id)
    if not found:
        raise HTTPException(status_code=404, detail=f"Consent '{consent_id}' not found.")
    return ConsentRecord(**found)


@app.post("/api/upload")
async def upload_data(
    file: Optional[UploadFile] = File(default=None),
    msme_id: Optional[str] = Form(default=None),
    name: Optional[str] = Form(default=None),
    sector: Optional[str] = Form(default=None),
    loan_requested: Optional[int] = Form(default=None),
) -> dict[str, Any]:
    if file is not None:
        raw = await file.read()
        profile = _normalize_uploaded_payload(
            raw_bytes=raw,
            filename=file.filename or "upload.csv",
            name_override=name,
            sector_override=sector,
            loan_override=loan_requested,
        )
        now = datetime.now(timezone.utc).isoformat()
        save_custom_profile(profile["msme_id"], profile["name"], profile["sector"], profile, now)
        consent = build_consent_record(
            consent_id=f"CONSENT-AA-{random.randint(1000, 9999)}",
            msme_id=profile["msme_id"],
        )
        save_consent(consent.consent_id, profile["msme_id"], consent.model_dump(), consent.created_at)
        return {
            "status": "validated",
            "source": "upload",
            "msme_id": profile["msme_id"],
            "name": profile["name"],
            "sector": profile["sector"],
            "months_ingested": len(profile["monthly_series"]),
            "consent": consent.model_dump(),
            "warnings": [],
        }

    if msme_id:
        profile = _resolve_profile(msme_id)
        consent = _resolve_or_create_consent(None, msme_id)
        return {
            "status": "validated",
            "source": "preset",
            "msme_id": profile["msme_id"],
            "name": profile["name"],
            "sector": profile["sector"],
            "months_ingested": len(profile["monthly_series"]),
            "consent": consent.model_dump(),
            "warnings": [],
        }

    raise HTTPException(
        status_code=400,
        detail="Provide either a CSV/JSON file upload or a preset 'msme_id'.",
    )


@app.post("/api/assess", response_model=AssessResponse)
def run_assessment(req: AssessRequest) -> AssessResponse:
    profile = _resolve_profile(req.msme_id)
    consent = _resolve_or_create_consent(req.consent_id, req.msme_id)
    return assess_msme(profile, consent)


@app.post("/api/simulate", response_model=SimulateResponse)
def run_simulation(req: SimulateRequest) -> SimulateResponse:
    profile = _resolve_profile(req.msme_id)
    return simulate_scenario(profile, req)


@app.get("/api/model-card")
def model_card() -> dict[str, Any]:
    return {
        "model_name": "FT-06 MSME Credit Readiness & PD Sandbox",
        "version": "0.1.0-mvp",
        "engine": RISK_MODEL.model_name,
        "explainability_method": RISK_MODEL.explain_method,
        "disclaimer": (
            "Synthetic test data used; production requires calibrated vintage NPA data "
            "and live GST/AA APIs."
        ),
        "intended_use": (
            "Prototype underwriting workbench demonstrating consent-first MSME cash-flow "
            "analysis, explainable default-risk scoring, and stress-testing simulations."
        ),
        "not_intended_for": (
            "Automated real-world credit approval, rejection, pricing, or regulatory reporting."
        ),
        "features": [
            {"name": key, "label": FEATURE_LABELS[key], "direction": "Risk driver" if key in {"dso_days", "overdue_ratio_pct", "inflow_cv", "gst_bank_variance_pct", "top_customer_share_pct", "bounced_count_6m"} else "Protective factor"}
            for key in FEATURE_ORDER
        ],
        "score_weights": [
            {"pillar": "Default Risk (PD Model)", "weight_pct": 40, "description": "Inverse probability of default mapped from the calibrated classifier."},
            {"pillar": "Cash-Flow Stability", "weight_pct": 25, "description": "Net operating margin, monthly inflow CV, cash runway, and negative OCF streak."},
            {"pillar": "Working Capital Adequacy", "weight_pct": 20, "description": "Cash Conversion Cycle (DIO + DSO − DPO) and overdue invoice share."},
            {"pillar": "GST & Banking Compliance", "weight_pct": 15, "description": "GSTR-3B filing timeliness, GST-vs-bank variance, and bounced payments."},
        ],
        "grade_bands": [
            {"grade": "A", "score_range": "85–100", "band": "Prime"},
            {"grade": "A-", "score_range": "80–84", "band": "Strong"},
            {"grade": "B+", "score_range": "70–79", "band": "Acceptable"},
            {"grade": "B", "score_range": "60–69", "band": "Watchlist"},
            {"grade": "C+", "score_range": "50–59", "band": "Elevated Risk"},
            {"grade": "C", "score_range": "40–49", "band": "Stressed"},
            {"grade": "D", "score_range": "< 40", "band": "High Risk"},
        ],
        "proxy_label_assumptions": [
            "Training corpus consists of 600 deterministically generated synthetic MSME records (seed=42).",
            "Binary default labels are drawn from a logistic proxy combining receivable aging, inflow volatility, GST discipline, bounces, concentration, runway, and margin.",
            "No bureau CIBIL/Experian history or 12-month realized NPA outcomes are included.",
        ],
        "calibration_limitations": [
            "Predicted PD values are ordinal demo estimates and are not Platt/isotonic calibrated against bank vintage NPA cohorts.",
            "Revenue forecasts use damped linear trend + synthetic quarterly seasonality over 6 monthly points rather than multi-year Prophet/SARIMA histories.",
            "Sector-specific working capital norms (e.g., IT Services vs Manufacturing vs Kirana) share a unified scoring baseline in v0.1.",
        ],
        "production_roadmap": [
            {"phase": "Phase 1 — Live Data Rails", "items": ["RBI Account Aggregator (AA) FIP integration", "GSTN GSTR-1 / 3B & e-invoice verification APIs", "Encrypted consent ledger with webhook revocation"]},
            {"phase": "Phase 2 — Calibrated Risk Models", "items": ["Train XGBoost/LightGBM on 24M+ vintage NPA cohorts", "Out-of-time validation (KS, Gini, PSI drift monitoring)", "Sector-specific scorecards & bureau fusion"]},
            {"phase": "Phase 3 — Governance & Controls", "items": ["RBAC, SSO & maker-checker underwriting workflow", "Immutable decision & adverse-action audit logs", "Fairness & disparate-impact monitoring"]},
        ],
    }
