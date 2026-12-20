from __future__ import annotations

import csv
import io
import json
import logging
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, File, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from . import engines
from . import storage
from . import synthetic_data

logger = logging.getLogger("credpulse.api")
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)

app = FastAPI(
    title="CredPulse — MSME Underwriting Sandbox API",
    version="1.0.0",
    description=(
        "Consent-based MSME financial health, credit readiness scoring, "
        "explainability, revenue forecasting, and what-if simulation sandbox. "
        "Synthetic data only."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_MEM_CONSENTS: Dict[str, Dict[str, Any]] = {}
_MEM_CUSTOM_PROFILES: Dict[str, Dict[str, Any]] = {}


def _load_presets() -> List[Dict[str, Any]]:
    """Safely read preset profiles from synthetic_data.py."""
    candidates = [
        getattr(synthetic_data, "PRESET_MSMES", None),
        getattr(synthetic_data, "MSME_PRESETS", None),
        getattr(synthetic_data, "PROFILES", None),
        getattr(synthetic_data, "SAMPLES", None),
    ]
    for c in candidates:
        if isinstance(c, dict) and c:
            return [dict(v) if isinstance(v, dict) else v for v in c.values()]
        if isinstance(c, list) and c:
            return [dict(v) if isinstance(v, dict) else v for v in c]

    for fn_name in ("get_presets", "get_all_msmes", "list_profiles", "get_profiles"):
        fn = getattr(synthetic_data, fn_name, None)
        if callable(fn):
            try:
                res = fn()
                if isinstance(res, dict):
                    return list(res.values())
                if isinstance(res, list):
                    return res
            except Exception:
                pass

    found: List[Dict[str, Any]] = []
    for name in dir(synthetic_data):
        val = getattr(synthetic_data, name)
        if isinstance(val, dict) and ("msme_id" in val or "name" in val):
            found.append(val)
        elif (
            isinstance(val, list)
            and val
            and isinstance(val[0], dict)
            and ("msme_id" in val[0] or "name" in val[0])
        ):
            found.extend(val)
    return found


def _all_profiles() -> List[Dict[str, Any]]:
    merged: Dict[str, Dict[str, Any]] = {}
    for p in _load_presets():
        mid = str(engines._get(p, "msme_id", "id", default=""))
        if mid:
            merged[mid] = p
    for mid, p in _MEM_CUSTOM_PROFILES.items():
        merged[mid] = p
    return list(merged.values())


def _find_profile(msme_id: str) -> Optional[Dict[str, Any]]:
    for p in _all_profiles():
        if str(engines._get(p, "msme_id", "id", default="")) == str(msme_id):
            return p
    return None


def _save_consent_safe(record: Dict[str, Any]) -> None:
    cid = str(record.get("consent_id", ""))
    msme_id = str(record.get("msme_id", "MSME-1042"))
    created_at = str(record.get("issued_at") or datetime.now(timezone.utc).isoformat())
    _MEM_CONSENTS[cid] = record

    try:
        fn = getattr(storage, "save_consent", None)
        if not callable(fn):
            return
        try:
            fn(msme_id=msme_id, payload=record, created_at=created_at)
            return
        except TypeError:
            pass
        for args in (
            (msme_id, record, created_at),
            (cid, msme_id, record, created_at),
            (cid, record, created_at),
            (cid, record),
            (record,),
        ):
            try:
                fn(*args)
                return
            except TypeError:
                continue
    except Exception as exc:
        logger.warning("Storage save_consent skipped: %s", exc)


def _get_consent_safe(consent_id: str) -> Optional[Dict[str, Any]]:
    if consent_id in _MEM_CONSENTS:
        return _MEM_CONSENTS[consent_id]
    try:
        fn = getattr(storage, "get_consent", None) or getattr(storage, "fetch_consent", None)
        if callable(fn):
            rec = fn(consent_id)
            if rec:
                if isinstance(rec, str):
                    rec = json.loads(rec)
                return rec
    except Exception:
        pass
    return None


def _save_custom_profile_safe(profile: Dict[str, Any]) -> None:
    mid = str(engines._get(profile, "msme_id", "id", default="MSME-CUSTOM"))
    _MEM_CUSTOM_PROFILES[mid] = profile
    try:
        fn = getattr(storage, "save_profile", None) or getattr(storage, "save_msme", None)
        if callable(fn):
            for args in ((profile,), (mid, profile)):
                try:
                    fn(*args)
                    return
                except TypeError:
                    continue
    except Exception:
        pass


def _normalize_uploaded_payload(raw_text: str, filename: str = "") -> Dict[str, Any]:
    text = (raw_text or "").strip()
    if not text:
        raise HTTPException(status_code=400, detail="Empty upload payload.")

    lower_name = (filename or "").lower()
    data: Dict[str, Any] = {}

    if lower_name.endswith(".json") or text.startswith("{") or text.startswith("["):
        try:
            parsed = json.loads(text)
        except json.JSONDecodeError as exc:
            raise HTTPException(status_code=400, detail=f"Invalid JSON: {exc}")
        if isinstance(parsed, list):
            parsed = {"monthly_series": parsed}
        if not isinstance(parsed, dict):
            raise HTTPException(status_code=400, detail="JSON root must be an object.")
        data = parsed
    else:
        reader = csv.DictReader(io.StringIO(text))
        rows = list(reader)
        if not rows:
            raise HTTPException(status_code=400, detail="CSV has no data rows.")
        monthly = []
        for r in rows:
            monthly.append(
                {
                    "month": r.get("month") or r.get("period") or "2025-01",
                    "revenue": float(r.get("revenue") or r.get("sales") or 0),
                    "inflow": float(r.get("inflow") or r.get("bank_credits") or r.get("revenue") or 0),
                    "outflow": float(r.get("outflow") or r.get("bank_debits") or 0),
                    "gst_filed": str(r.get("gst_filed") or r.get("gst_status") or "true").lower()
                    in ("true", "1", "yes", "filed", "on_time"),
                    "bounced_payments": int(float(r.get("bounced_payments") or 0)),
                    "payment_delay_days": float(r.get("payment_delay_days") or 0),
                }
            )
        data = {"monthly_series": monthly}

    prof = data.get("profile") if isinstance(data.get("profile"), dict) else {}
    msme_id = str(prof.get("msme_id") or data.get("msme_id") or data.get("id") or "MSME-CUSTOM-001")
    name = str(prof.get("name") or data.get("name") or "Custom Uploaded MSME")
    sector = str(prof.get("sector") or data.get("sector") or "Manufacturing")
    loan_requested = float(prof.get("loan_requested") or data.get("loan_requested") or 1_500_000)

    monthly = (
        data.get("monthly_series")
        or data.get("monthly_data")
        or data.get("monthly")
        or data.get("months")
        or data.get("transactions")
        or []
    )
    if len(monthly) < 2:
        raise HTTPException(status_code=400, detail="Upload must contain at least 2 monthly records.")

    total_rev = sum(float(m.get("revenue", 0)) for m in monthly)
    total_inflow = sum(float(m.get("inflow", 0)) for m in monthly)
    gst_bank_variance_pct = round(abs(total_rev - total_inflow) / max(total_rev, 1.0) * 100.0, 2)

    profile = {
        "msme_id": msme_id,
        "name": name,
        "sector": sector,
        "loan_requested": loan_requested,
        "health_state": str(prof.get("health_state") or data.get("health_state") or "Watch"),
        "monthly_series": monthly,
        "gst_bank_reconciliation": {
            "total_reported_revenue": round(total_rev, 2),
            "total_bank_inflow": round(total_inflow, 2),
            "variance_pct": gst_bank_variance_pct,
        },
    }
    for key in (
        "inventory_days",
        "receivable_days",
        "payable_days",
        "aging_over_60_pct",
        "top_customer_share",
        "cash_balance",
    ):
        if key in data and data[key] is not None:
            profile[key] = data[key]
        elif key in prof and prof[key] is not None:
            profile[key] = prof[key]

    return profile


@app.on_event("startup")
def on_startup() -> None:
    rm = engines.get_risk_model()
    logger.info("CredPulse backend initialized | model=%s", rm.model_name)


@app.get("/api/health")
def health() -> Dict[str, Any]:
    return {
        "status": "ok",
        "service": "CredPulse MSME Underwriting Sandbox",
        "model": engines.get_risk_model().model_name,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


# FIX: Must return a raw JSON array directly for PortfolioPage and OnboardingPage
@app.get("/api/portfolio")
def get_portfolio() -> List[Dict[str, Any]]:
    items: List[Dict[str, Any]] = []
    for p in _all_profiles():
        try:
            assessed = engines.assess_msme(p)
            prof = assessed.get("profile", {}) or {}
            asmt = assessed.get("assessment", {}) or {}
            cf = asmt.get("cash_flow", {}) or {}
            wc = asmt.get("working_capital", {}) or {}
            health = prof.get("health_state") or asmt.get("health_state") or "Watch"
            score = asmt.get("credit_readiness_score", 0)
            grade = asmt.get("risk_grade", "C")
            pd_val = asmt.get("probability_of_default", 0.0)

            item = {
                "msme_id": assessed.get("msme_id", ""),
                "id": assessed.get("msme_id", ""),
                "name": prof.get("name", ""),
                "sector": prof.get("sector", ""),
                "loan_requested": prof.get("loan_requested", 0),
                "health_state": health,
                "credit_readiness_score": score,
                "score": score,
                "risk_grade": grade,
                "grade": grade,
                "probability_of_default": pd_val,
                "pd": pd_val,
                "cash_runway_months": cf.get("cash_runway_months", 0),
                "net_monthly_cashflow": cf.get("net_monthly_cashflow", 0),
                "working_capital_gap": wc.get("estimated_gap", 0),
                "estimated_gap": wc.get("estimated_gap", 0),
                "recommended_limit": wc.get("recommended_limit", 0),
                "cycle_days": wc.get("cycle_days", 0),
                "estimated_emi": asmt.get("estimated_emi", 0),
                "dscr": asmt.get("dscr", 0),
                "profile": prof,
                "assessment": asmt,
                "driver_details": assessed.get("driver_details", []),
                "score_composition": assessed.get("score_composition", []),
                "early_warnings": assessed.get("early_warnings", []),
                "explainability": assessed.get("explainability", {}),
                "key_ratios": assessed.get("key_ratios", {}),
                "cash_flow_history": assessed.get("cash_flow_history", []),
                "revenue_forecast": assessed.get("revenue_forecast", []),
                "anomalies": assessed.get("anomalies", []),
            }
            items.append(item)
        except Exception as exc:
            logger.warning("Skipping profile during portfolio build: %s", exc)

    return items


@app.post("/api/consent")
async def create_consent(request: Request) -> Dict[str, Any]:
    try:
        body = await request.json()
    except Exception:
        body = {}
    msme_id = str(body.get("msme_id") or "MSME-1042")
    purpose = str(body.get("purpose") or "Credit Assessment")
    scopes = body.get("scopes") or None
    expiry_hours = int(body.get("expiry_hours") or 24)

    record = engines.build_consent_record(
        msme_id=msme_id,
        purpose=purpose,
        scopes=scopes,
        expiry_hours=expiry_hours,
    )
    _save_consent_safe(record)
    return record


@app.get("/api/consent/{consent_id}")
def fetch_consent(consent_id: str) -> Dict[str, Any]:
    rec = _get_consent_safe(consent_id)
    if not rec:
        raise HTTPException(status_code=404, detail="Consent record not found.")
    return rec


@app.post("/api/upload")
async def upload_data(file: UploadFile = File(...)) -> Dict[str, Any]:
    content = await file.read()
    try:
        text = content.decode("utf-8-sig")
    except Exception:
        raise HTTPException(status_code=400, detail="File must be UTF-8 text/CSV/JSON.")

    profile = _normalize_uploaded_payload(text, filename=file.filename or "")
    _save_custom_profile_safe(profile)
    assessment = engines.assess_msme(profile)

    consent = engines.build_consent_record(msme_id=profile["msme_id"])
    _save_consent_safe(consent)
    assessment["consent"] = consent
    assessment["consent_id"] = consent["consent_id"]

    return {
        "status": "uploaded",
        "filename": file.filename,
        "msme_id": profile["msme_id"],
        "reconciliation": profile.get("gst_bank_reconciliation"),
        "assessment": assessment,
    }


@app.post("/api/assess")
async def run_assessment(request: Request) -> Dict[str, Any]:
    try:
        body = await request.json()
    except Exception:
        body = {}

    if isinstance(body, dict) and ("monthly_series" in body or "monthly_data" in body or "monthly" in body):
        profile = body.get("profile") if isinstance(body.get("profile"), dict) else body
        consent = engines.build_consent_record(
            msme_id=str(profile.get("msme_id") or "MSME-CUSTOM")
        )
        _save_consent_safe(consent)
        return engines.assess_msme(profile, consent=consent)

    msme_id = str(body.get("msme_id") or "MSME-1042")
    profile = _find_profile(msme_id)
    if not profile:
        raise HTTPException(status_code=404, detail=f"MSME {msme_id} not found.")

    consent = None
    consent_id = body.get("consent_id")
    if consent_id:
        consent = _get_consent_safe(str(consent_id))
    if not consent:
        consent = engines.build_consent_record(msme_id=msme_id)
        _save_consent_safe(consent)

    return engines.assess_msme(profile, consent=consent)


@app.post("/api/simulate")
async def run_simulation(request: Request) -> Dict[str, Any]:
    try:
        body = await request.json()
    except Exception:
        body = {}

    msme_id = str(body.get("msme_id") or "MSME-1042")
    profile = _find_profile(msme_id)
    if not profile:
        raise HTTPException(status_code=404, detail=f"MSME {msme_id} not found.")

    return engines.simulate_scenario(profile, body)


@app.get("/api/model-card")
def model_card() -> Dict[str, Any]:
    return engines.get_model_card()