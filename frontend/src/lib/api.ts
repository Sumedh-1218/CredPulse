import {
  FALLBACK_MODEL_CARD,
  FALLBACK_PORTFOLIO,
  getFallbackAssessment,
  makeConsentFallback,
  runFallbackSimulation,
} from "./fallback-data";
import type {
  AssessResponse,
  ConsentRecord,
  ModelCardResponse,
  PortfolioItem,
  SimulateRequest,
  SimulateResponse,
} from "./types";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:8000";

async function fetchJson<T>(path: string, init?: RequestInit, timeoutMs = 2500): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
        ...(init?.headers || {}),
      },
      cache: "no-store",
    });
    if (!res.ok) {
      let detail = `Request failed (${res.status})`;
      try {
        const body = await res.json();
        detail = body?.detail || body?.message || detail;
      } catch {
        // ignore parse failure
      }
      throw new Error(detail);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function apiHealth(): Promise<boolean> {
  try {
    const res = await fetchJson<{ status: string }>("/api/health", undefined, 1200);
    return res.status === "ok";
  } catch {
    return false;
  }
}

export async function apiPortfolio(): Promise<{ items: PortfolioItem[]; live: boolean }> {
  try {
    const items = await fetchJson<PortfolioItem[]>("/api/portfolio", undefined, 2500);
    return { items, live: true };
  } catch {
    return { items: FALLBACK_PORTFOLIO, live: false };
  }
}

export async function apiCreateConsent(payload: {
  msme_id: string;
  purpose: string;
  expiry_hours: number;
  scopes: string[];
}): Promise<{ record: ConsentRecord; live: boolean }> {
  try {
    const record = await fetchJson<ConsentRecord>("/api/consent", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return { record, live: true };
  } catch {
    const cid =
      payload.msme_id === "MSME-1042"
        ? "CONSENT-AA-8831"
        : `CONSENT-AA-${Math.floor(1000 + Math.random() * 9000)}`;
    return {
      record: makeConsentFallback(
        cid,
        payload.msme_id,
        payload.purpose,
        payload.expiry_hours,
        payload.scopes
      ),
      live: false,
    };
  }
}

export async function apiUploadFile(formData: FormData): Promise<{
  status: string;
  source: string;
  msme_id: string;
  name: string;
  sector: string;
  months_ingested: number;
  consent: ConsentRecord;
}> {
  return fetchJson("/api/upload", { method: "POST", body: formData }, 6000);
}

export async function apiAssess(
  msmeId: string,
  consentId?: string
): Promise<AssessResponse> {
  try {
    const res = await fetchJson<AssessResponse>("/api/assess", {
      method: "POST",
      body: JSON.stringify({ msme_id: msmeId, consent_id: consentId }),
    });
    return { ...res, _source: "live-api" };
  } catch {
    return getFallbackAssessment(msmeId, consentId);
  }
}

export async function apiSimulate(req: SimulateRequest): Promise<SimulateResponse> {
  try {
    const res = await fetchJson<SimulateResponse>(
      "/api/simulate",
      {
        method: "POST",
        body: JSON.stringify(req),
      },
      2000
    );
    return { ...res, _source: "live-api" };
  } catch {
    return runFallbackSimulation(req);
  }
}

export async function apiModelCard(): Promise<{ data: ModelCardResponse; live: boolean }> {
  try {
    const data = await fetchJson<ModelCardResponse>("/api/model-card", undefined, 2000);
    return { data, live: true };
  } catch {
    return { data: FALLBACK_MODEL_CARD, live: false };
  }
}
