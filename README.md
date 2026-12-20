# CredPulse (FT-06) — MSME Underwriting Sandbox

Consent-first MSME financial health, explainable credit-readiness scoring, revenue forecasting, early-warning indicators, and what-if simulation sandbox.

> **Synthetic sandbox disclaimer:** This project uses deterministic synthetic MSME data. It is a hackathon/FinTech prototype, **not** a real lending decision engine. Production requires calibrated vintage NPA data and live RBI Account Aggregator / GSTN APIs.

---

## Problem
Indian MSMEs face a ~₹30 lakh crore credit gap because their data is scattered (bank, GST, invoices, sales) and they lack formal financials or bureau history. Lenders cannot see cash-flow reality, so credit-ready small businesses are rejected by default.

## Solution — What CredPulse Does
1. **Consent & Data Input**
   - Simulated RBI Account Aggregator consent artifact: `CONSENT-AA-xxxx`, 24-hour expiry, visible in UI.
   - Supports preset MSME profiles and CSV/JSON upload.
2. **Financial Intelligence**
   - Cash-flow analysis: net monthly cash flow, cash runway, inflow volatility (CV), top-customer concentration.
   - Working capital: Cash Conversion Cycle `CCC = Inventory Days + Receivable Days − Payable Days`, working-capital gap, recommended credit limit (~20–25% projected turnover / cycle gap).
   - Revenue forecast: 6-month damped linear trend with fixed quarterly seasonality and 90% confidence interval bands.
   - Default risk: Probability of Default (PD) proxy model (LogisticRegression; auto-upgrades to XGBoost if installed).
   - Early Warning Indicators (EWS): aging >60 days, MoM credit drop >20%, bounced payments, irregular GST, 2+ consecutive negative OCF months, thin runway, high customer concentration.
3. **Credit Readiness Score (0–100) & Grades**
   - **45%** Inverse Probability of Default
   - **25%** Cash-Flow Stability
   - **20%** Working-Capital Adequacy
   - **10%** GST / Compliance Regularity
   - Strict grades: **A ≥ 80**, **B 60–79**, **C 40–59**, **D < 40**
4. **Explainability**
   - SHAP-style / linear log-odds attribution with loan-officer reason codes (`driver_details`, positive/negative drivers, score composition breakdown).
5. **What-If Simulator**
   - Sliders for payment delay (± days), revenue shock (%), top-customer loss (%), interest rate / tenure.
   - Recomputes score, PD, grade, working-capital gap, runway, EMI, DSCR in real time.

---

## Demo Profiles & Grade Flip
| MSME ID | Business | Expected Profile |
|---|---|---|
| `MSME-1001` | Veridian Cloud Systems (IT Services) | Healthy / Grade A |
| `MSME-1042` | Apex Textiles (Manufacturing) | Stressed / Grade B |

**Demo path:**
1. Open `http://localhost:3000/portfolio` — compare Healthy vs Stressed.
2. Open `http://localhost:3000/simulate/MSME-1042`.
3. Click **Demo: +15d Payment Delay** — grade flips **B → C**, PD rises, working-capital gap widens.
4. Open `http://localhost:3000/explain/MSME-1042` — see positive/negative reason codes and pillar score composition.

---

## Tech Stack (Actually Implemented)
- **Frontend:** Next.js 16 (React, TypeScript), Tailwind CSS, Recharts, Lucide icons, dark/light editorial theme.
- **Backend:** Python, FastAPI, Uvicorn, Pydantic, OpenAPI/Swagger.
- **ML / Analytics:** Scikit-learn (LogisticRegression synthetic proxy; XGBoost optional), NumPy/Pandas, linear/SHAP-style attribution, damped trend forecast + 90% CI.
- **Storage:** SQLite + JSON / in-memory fallback store; CSV/JSON upload + GST–bank reconciliation.
- **Resilience:** Local monorepo runnable; frontend offline fallback mode if backend is unavailable.

**Production roadmap (not live in sandbox):** live RBI Account Aggregator & GSTN feeds, calibrated ECL/PD on vintage NPA data, Prophet/ARIMA forecasting, OCR document scanner, PostgreSQL/VPC/SOC2 deployment.

---

## API Endpoints
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Service health + active model |
| GET | `/api/portfolio` | Assessed preset MSME profiles (JSON array) |
| POST | `/api/consent` | Create simulated consent artifact |
| GET | `/api/consent/{consent_id}` | Fetch consent record |
| POST | `/api/upload` | Upload CSV/JSON MSME data |
| POST | `/api/assess` | Run full underwriting assessment |
| POST | `/api/simulate` | Run what-if scenario simulation |
| GET | `/api/model-card` | Model card, weights, grades, assumptions, limitations, roadmap |

Swagger docs: `http://localhost:8000/docs`

---

## Local Setup

### Backend (PowerShell Tab 1)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python run.py