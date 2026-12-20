"use client";

import * as React from "react";
import Link from "next/link";
import { Activity, ArrowUpRight, Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme-provider";

export function SiteHeader() {
  const { toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-md">
      <style>{`
        [data-theme="dark"] .theme-icon-sun { display: inline-block; }
        [data-theme="dark"] .theme-icon-moon { display: none; }
        [data-theme="light"] .theme-icon-sun { display: none; }
        [data-theme="light"] .theme-icon-moon { display: inline-block; }
      `}</style>

      <div className="mx-auto max-w-6xl px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-sm font-medium tracking-tight text-[var(--fg)]"
        >
          <span className="h-7 w-7 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] flex items-center justify-center">
            <Activity className="w-3.5 h-3.5 text-[var(--ember)]" />
          </span>
          <span className="font-mono text-xs tracking-[0.18em] uppercase">
            CredPulse
          </span>
          <span className="text-[var(--border-strong)]">|</span>
          <span className="text-[var(--fg-muted)] font-normal">
            Underwriting Sandbox
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm text-[var(--fg-muted)]">
          <Link
            href="/#product"
            className="hover:text-[var(--fg)] transition-colors"
          >
            Product
          </Link>
          <Link
            href="/#how-it-works"
            className="hover:text-[var(--fg)] transition-colors"
          >
            How it works
          </Link>
          <Link
            href="/model-card"
            className="hover:text-[var(--fg)] transition-colors"
          >
            Model card
          </Link>
          <Link
            href="/portfolio"
            className="hover:text-[var(--fg)] transition-colors"
          >
            Portfolio
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            suppressHydrationWarning
            className="h-9 w-9 rounded-full border border-[var(--border)] flex items-center justify-center text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
          >
            <Sun className="theme-icon-sun w-4 h-4" />
            <Moon className="theme-icon-moon w-4 h-4" />
          </button>

          <Link
            href="/onboarding"
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--fg)] text-[var(--bg)] px-4 py-2 text-sm font-medium hover:opacity-90 transition-opacity"
          >
            Open sandbox
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--border)] mt-20">
      <div className="mx-auto max-w-6xl px-5 sm:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[var(--fg-subtle)]">
        <div className="space-y-1">
          <p className="font-mono uppercase tracking-[0.14em] text-[var(--fg-muted)]">
            CredPulse — MSME Underwriting Sandbox
          </p>
          <p>
            Synthetic test data used; production requires calibrated vintage NPA
            data and live GST/Account Aggregator APIs.
          </p>
        </div>
        <div className="flex items-center gap-5">
          <Link href="/onboarding" className="hover:text-[var(--fg)]">
            Onboarding
          </Link>
          <Link href="/portfolio" className="hover:text-[var(--fg)]">
            Portfolio
          </Link>
          <Link href="/model-card" className="hover:text-[var(--fg)]">
            Model card
          </Link>
        </div>
      </div>
    </footer>
  );
}

export function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)]">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}

export default SiteChrome;