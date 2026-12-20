"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck, SlidersHorizontal, LayoutDashboard, Sparkles, ArrowLeft } from "lucide-react";
import { healthBadgeClasses } from "@/lib/format";
import type { HealthState } from "@/lib/types";

interface MsmeHeaderBarProps {
  msmeId: string;
  name: string;
  sector: string;
  location?: string | null;
  healthState: HealthState;
  consentDisplayId: string;
  activeTab: "dashboard" | "explain" | "simulate";
  source?: "live-api" | "local-fallback";
}

export function MsmeHeaderBar({
  msmeId,
  name,
  sector,
  location,
  healthState,
  consentDisplayId,
  activeTab,
  source,
}: MsmeHeaderBarProps) {
  const tabs = [
    { key: "dashboard", label: "Dashboard", href: `/dashboard/${msmeId}`, icon: LayoutDashboard },
    { key: "explain", label: "Explainability", href: `/explain/${msmeId}`, icon: Sparkles },
    { key: "simulate", label: "What-if Simulator", href: `/simulate/${msmeId}`, icon: SlidersHorizontal },
  ] as const;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/portfolio"
          className="inline-flex items-center gap-1.5 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          All MSME profiles
        </Link>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--border)] bg-[var(--panel)] text-[var(--fg-muted)]">
            <ShieldCheck className="w-3 h-3 text-[var(--status-good)]" />
            {consentDisplayId} • Purpose: Credit Assessment • 24h
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] text-[var(--status-warn)]">
            Synthetic data — demo only
          </span>
          {source === "local-fallback" && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--border)] bg-[var(--panel)] text-[var(--fg-subtle)]">
              Local fallback mode
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-5 border-b border-[var(--border)]">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-xs text-[var(--fg-subtle)]">{msmeId}</span>
            <span className="text-[var(--border-strong)]">•</span>
            <span className="text-xs text-[var(--fg-muted)]">{sector}</span>
            {location && (
              <>
                <span className="text-[var(--border-strong)]">•</span>
                <span className="text-xs text-[var(--fg-muted)]">{location}</span>
              </>
            )}
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono border ${healthBadgeClasses(
                healthState
              )}`}
            >
              {healthState}
            </span>
          </div>
          <h1 className="font-display text-4xl sm:text-5xl text-[var(--fg)] leading-[1.04]">
            {name}
          </h1>
        </div>

        <div className="flex items-center gap-1.5 p-1 rounded-full border border-[var(--border)] bg-[var(--panel)] self-start md:self-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = tab.key === activeTab;
            return (
              <Link
                key={tab.key}
                href={tab.href}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? "bg-[var(--cta-bg)] text-[var(--cta-fg)]"
                    : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
