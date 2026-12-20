# CredPulse — MSME Underwriting Sandbox

An AI-powered MSME credit and business-health assessment MVP built with **Next.js (App Router, TypeScript, Tailwind CSS, Recharts)** and **FastAPI (Python, scikit-learn, Pandas/NumPy, SQLite)**.

> **Important Disclosure:** Synthetic test data used; production requires calibrated vintage NPA data and live GST/AA APIs. All Account Aggregator consents (`AA-SIM-xxxx`) are simulated for demonstration only. Not a real lending decision.

## Project Structure

```
credpulse-msme-sandbox/
├── backend/
│   ├── app/
│   │   ├── main.py             # FastAPI endpoints & CORS
│   │   ├── schemas.py          # Pydantic JSON contracts
│   │   ├── synthetic_data.py   # 8 deterministic MSME profiles
│   │   ├── engines.py          # PD risk model, scoring, forecast, EWS, simulator
│   │   └── storage.py          # SQLite persistence for consents & uploads
│   ├── data/
│   │   ├── sample_msme.csv     # Test upload fixture (CSV)
│   │   └── sample_msme.json    # Test upload fixture (JSON)
│   ├── requirements.txt
│   └── run.py
└── frontend/
    └── src/
        ├── app/
        │   ├── page.tsx                 # Editorial landing page
        │   ├── onboarding/page.tsx      # Consent & CSV/JSON upload
        │   ├── portfolio/page.tsx       # 8 synthetic MSME profiles
        │   ├── dashboard/[msmeId]/      # Business health & credit dashboard
        │   ├── explain/[msmeId]/        # SHAP-style drivers & anomalies
        │   ├── simulate/[msmeId]/       # Live what-if scenario simulator
        │   └── model-card/page.tsx      # Model card, assumptions & roadmap
        ├── components/                  # Theme, nav, gauge, charts, textures
        └── lib/                         # API client, types, deterministic fallback
```

## Quick Start (Local)

### 1. Start the FastAPI Backend (`http://localhost:8000`)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Interactive Swagger docs: `http://localhost:8000/docs`

### 2. Start the Next.js Frontend (`http://localhost:3000`)

```powershell
cd frontend
npm install
npm run dev
```

*(Optional)* Set `NEXT_PUBLIC_API_URL` in `frontend/.env.local` if the backend runs on another URL. Defaults to `http://localhost:8000`. If the backend is offline, the frontend automatically falls back to deterministic local mock calculations matching the exact same contract so the UI never breaks during a demo.

## Recommended 3-Minute Demo Flow

1. Open `/` to review the editorial overview, live dashboard preview, and consent artifact (`AA-SIM-xxxx`).
2. Visit `/portfolio` to contrast **Healthy Benchmark** (`Veridian Cloud Systems`, IT Services, Grade `A`) vs **Stressed Demo** (`Apex Textiles`, Manufacturing, Grade `B+`).
3. Open `/dashboard/MSME-1042` (`Apex Textiles`) — review the Score Gauge (`74 / B+`), PD (`11%`), Cash Runway (`4.2 mo`), Revenue Forecast CI band, Working Capital Gap (`₹6.2L`), Early Warnings, and inline positive/negative drivers.
4. Click **Explainability** (`/explain/MSME-1042`) for SHAP-style reason codes, score composition, and the anomaly/investigation table.
5. Click **What-if Simulator** (`/simulate/MSME-1042`) and press **Demo: +15d Payment Delay** — observe the risk grade flip live from **B+ → B** with updated PD, working-capital gap, and cash runway.
6. Upload `backend/data/sample_msme.csv` or `sample_msme.json` on `/onboarding` to test live ingestion and normalization.
7. Open `/model-card` for feature definitions, synthetic-label assumptions, calibration limits, and the production roadmap.

## Key API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Health check (`{ "status": "ok" }`) |
| `GET` | `/api/portfolio` | List of preset & uploaded MSME summaries |
| `POST` | `/api/consent` | Create simulated AA consent record (`24h`) |
| `POST` | `/api/upload` | Validate & normalize CSV/JSON or preset ID |
| `POST` | `/api/assess` | Full underwriting pipeline JSON contract |
| `POST` | `/api/simulate` | Recalculated what-if stress scenario |
| `GET` | `/api/model-card` | Model card & calibration metadata |
