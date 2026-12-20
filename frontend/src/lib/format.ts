// ---------------------------------------------------------------------------
// CredPulse Formatting & Grade Helpers
// Complete export set including formatMonthShort, formatINRCompact,
// gradeAccentColor, scoreToHealth, severityBadgeClasses, and strict A/B/C/D.
// ---------------------------------------------------------------------------

export type StrictGrade = "A" | "B" | "C" | "D";
export type HealthState = "Healthy" | "Watch" | "Stressed" | "High-Risk";

export function formatINR(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

export function formatINRCompact(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_00_00_000) return `${sign}₹${(abs / 1_00_00_000).toFixed(2)} Cr`;
  if (abs >= 1_00_000) return `${sign}₹${(abs / 1_00_000).toFixed(2)} L`;
  if (abs >= 1_000) return `${sign}₹${(abs / 1_000).toFixed(1)} K`;
  return `${sign}₹${Math.round(abs)}`;
}

export const formatCompactINR = formatINRCompact;
export const formatCurrency = formatINR;

export function formatPercent(
  value: number | null | undefined,
  digits = 1
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  const pct = Math.abs(value) <= 1 && value !== 0 ? value * 100 : value;
  return `${pct.toFixed(digits)}%`;
}

export function formatNumber(
  value: number | null | undefined,
  digits = 0
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return value.toLocaleString("en-IN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatMonths(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return `${value.toFixed(1)} mo`;
}

export function formatSignedPts(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  const rounded = Math.round(value * 10) / 10;
  const sign = rounded > 0 ? "+" : "";
  return `${sign}${rounded.toFixed(1)} pts`;
}

export function formatDeltaINR(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  const sign = value > 0 ? "+" : value < 0 ? "-" : "";
  return `${sign}${formatINRCompact(Math.abs(value))}`;
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatTimeRemaining(
  expiresAt: string | null | undefined
): string {
  if (!expiresAt) return "—";
  const end = new Date(expiresAt).getTime();
  if (Number.isNaN(end)) return "—";
  const diffMs = end - Date.now();
  if (diffMs <= 0) return "Expired";
  const hours = Math.floor(diffMs / 3_600_000);
  const mins = Math.floor((diffMs % 3_600_000) / 60_000);
  if (hours > 0) return `${hours}h ${mins}m left`;
  return `${mins}m left`;
}

// ---------------------------------------------------------------------------
// Month formatting (used by forecast-chart.tsx XAxis tick)
// Handles "2026-01", "2026-01-01", or ISO dates -> "Jan '26" / "Jan 26"
// ---------------------------------------------------------------------------
const SHORT_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export function formatMonthShort(value: string | null | undefined): string {
  if (!value) return "";
  const str = String(value).trim();
  // Match YYYY-MM or YYYY-MM-DD
  const match = /^(\d{4})-(\d{1,2})/.exec(str);
  if (match) {
    const year = match[1];
    const monthIdx = parseInt(match[2], 10) - 1;
    if (monthIdx >= 0 && monthIdx < 12) {
      return `${SHORT_MONTHS[monthIdx]} '${year.slice(2)}`;
    }
  }
  // Fallback: try Date parsing
  const d = new Date(str);
  if (!Number.isNaN(d.getTime())) {
    return `${SHORT_MONTHS[d.getMonth()]} '${String(d.getFullYear()).slice(2)}`;
  }
  return str;
}

export const formatMonth = formatMonthShort;

// ---------------------------------------------------------------------------
// Strict CredPulse Grade Mapping (A / B / C / D)
// ---------------------------------------------------------------------------
export function scoreToGrade(score: number): StrictGrade {
  if (score >= 80) return "A";
  if (score >= 60) return "B";
  if (score >= 40) return "C";
  return "D";
}

export const gradeFromScore = scoreToGrade;

export function normalizeGrade(
  grade: string | null | undefined
): StrictGrade {
  const g = (grade || "").trim().toUpperCase().slice(0, 1);
  if (g === "A") return "A";
  if (g === "B") return "B";
  if (g === "C") return "C";
  return "D";
}

export function scoreToHealth(score: number): HealthState {
  if (score >= 80) return "Healthy";
  if (score >= 60) return "Watch";
  if (score >= 40) return "Stressed";
  return "High-Risk";
}

export function gradeToHealthState(
  grade: string | null | undefined
): HealthState {
  const g = normalizeGrade(grade);
  if (g === "A") return "Healthy";
  if (g === "B") return "Watch";
  if (g === "C") return "Stressed";
  return "High-Risk";
}

export const healthFromGrade = gradeToHealthState;

// ---------------------------------------------------------------------------
// Accent Colors & Badge Classes
// ---------------------------------------------------------------------------
export function gradeAccentColor(grade: string | null | undefined): string {
  const g = normalizeGrade(grade);
  if (g === "A") return "var(--status-good, #22c55e)";
  if (g === "B") return "var(--status-warn, #f59e0b)";
  if (g === "C") return "var(--status-risk, #f97316)";
  return "var(--status-critical, #ef4444)";
}

export const gradeColor = gradeAccentColor;

export function gradeBadgeClasses(grade: string | null | undefined): string {
  const g = normalizeGrade(grade);
  if (g === "A")
    return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
  if (g === "B") return "border-amber-500/30 bg-amber-500/10 text-amber-300";
  if (g === "C") return "border-orange-500/30 bg-orange-500/10 text-orange-300";
  return "border-rose-500/30 bg-rose-500/10 text-rose-300";
}

export const gradeBadgeClass = gradeBadgeClasses;

export function healthBadgeClasses(
  health: string | null | undefined
): string {
  const h = (health || "").toLowerCase();
  if (h.includes("healthy")) {
    return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
  }
  if (h.includes("moderate") || h.includes("watch")) {
    return "border-amber-500/30 bg-amber-500/10 text-amber-300";
  }
  if (h.includes("stress")) {
    return "border-orange-500/30 bg-orange-500/10 text-orange-300";
  }
  return "border-rose-500/30 bg-rose-500/10 text-rose-300";
}

export const healthBadgeClass = healthBadgeClasses;

export function healthAccentColor(health: string | null | undefined): string {
  const h = (health || "").toLowerCase();
  if (h.includes("healthy")) return "var(--status-good, #22c55e)";
  if (h.includes("moderate") || h.includes("watch")) {
    return "var(--status-warn, #f59e0b)";
  }
  if (h.includes("stress")) return "var(--status-risk, #f97316)";
  return "var(--status-critical, #ef4444)";
}

export function severityBadgeClasses(
  severity: string | null | undefined
): string {
  const s = (severity || "").toUpperCase();
  if (s === "HIGH" || s === "CRITICAL") {
    return "border-rose-500/30 bg-rose-500/10 text-rose-300";
  }
  if (s === "MEDIUM" || s === "WARN") {
    return "border-amber-500/30 bg-amber-500/10 text-amber-300";
  }
  if (s === "LOW" || s === "GOOD") {
    return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
  }
  return "border-zinc-500/30 bg-zinc-500/10 text-zinc-300";
}

export const severityBadgeClass = severityBadgeClasses;

export function severityAccentColor(
  severity: string | null | undefined
): string {
  const s = (severity || "").toUpperCase();
  if (s === "HIGH" || s === "CRITICAL") return "#ef4444";
  if (s === "MEDIUM" || s === "WARN") return "#f59e0b";
  if (s === "LOW" || s === "GOOD") return "#22c55e";
  return "#a1a1aa";
}

export function directionBadgeClasses(
  direction: string | null | undefined
): string {
  const d = (direction || "").toLowerCase();
  if (d === "positive") {
    return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
  }
  if (d === "negative") {
    return "border-rose-500/30 bg-rose-500/10 text-rose-300";
  }
  return "border-zinc-500/30 bg-zinc-500/10 text-zinc-300";
}

export function directionColor(direction: string | null | undefined): string {
  const d = (direction || "").toLowerCase();
  if (d === "positive") return "#22c55e";
  if (d === "negative") return "#ef4444";
  return "#a1a1aa";
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function titleCase(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .replace(/[_-]+/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function cn(
  ...classes: Array<string | false | null | undefined>
): string {
  return classes.filter(Boolean).join(" ");
}