import type { HealthState, Severity } from "./types";

export function formatINR(value: number): string {
  const abs = Math.abs(Math.round(value));
  const formatted = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(abs);
  return `${value < 0 ? "-" : ""}₹${formatted}`;
}

export function formatINRCompact(value: number): string {
  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);
  if (abs >= 1e7) {
    return `${sign}₹${(abs / 1e7).toFixed(2)}Cr`;
  }
  if (abs >= 1e5) {
    return `${sign}₹${(abs / 1e5).toFixed(abs >= 1e6 ? 1 : 2)}L`;
  }
  if (abs >= 1e3) {
    return `${sign}₹${(abs / 1e3).toFixed(1)}K`;
  }
  return `${sign}₹${Math.round(abs)}`;
}

export function formatPct(decimalOrPct: number, isDecimal = true): string {
  const val = isDecimal ? decimalOrPct * 100 : decimalOrPct;
  return `${val.toFixed(val % 1 === 0 ? 0 : 1)}%`;
}

export function formatMonthShort(ym: string): string {
  const [y, m] = ym.split("-");
  const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const idx = Math.max(0, Math.min(11, parseInt(m || "1", 10) - 1));
  return `${names[idx]} '${(y || "26").slice(-2)}`;
}

export function scoreToGrade(score: number): string {
  if (score >= 85) return "A";
  if (score >= 80) return "A-";
  if (score >= 70) return "B+";
  if (score >= 60) return "B";
  if (score >= 50) return "C+";
  if (score >= 40) return "C";
  return "D";
}

export function scoreToHealth(score: number): HealthState {
  if (score >= 78) return "Healthy";
  if (score >= 52) return "Stressed";
  return "High-Risk";
}

export function healthBadgeClasses(state: HealthState): string {
  if (state === "Healthy") {
    return "border-[var(--status-good-border)] bg-[var(--status-good-bg)] text-[var(--status-good)]";
  }
  if (state === "Stressed") {
    return "border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] text-[var(--status-warn)]";
  }
  return "border-[var(--status-risk-border)] bg-[var(--status-risk-bg)] text-[var(--status-risk)]";
}

export function severityBadgeClasses(severity: Severity): string {
  if (severity === "HIGH") {
    return "border-[var(--status-risk-border)] bg-[var(--status-risk-bg)] text-[var(--status-risk)]";
  }
  if (severity === "MEDIUM") {
    return "border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] text-[var(--status-warn)]";
  }
  return "border-[var(--status-good-border)] bg-[var(--status-good-bg)] text-[var(--status-good)]";
}

export function gradeAccentColor(grade: string): string {
  if (grade.startsWith("A")) return "var(--status-good)";
  if (grade === "B+") return "var(--fg)";
  if (grade === "B") return "var(--amber)";
  return "var(--ember)";
}
