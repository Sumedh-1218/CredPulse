"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Moon, Sun, X } from "lucide-react";
import { useTheme } from "./theme-provider";

const NAV_LINKS = [
  { href: "/#product", label: "Product" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/model-card", label: "Model card" },
  { href: "/portfolio", label: "Portfolio" },
];

export function BrandMark({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="2.5"
        y="2.5"
        width="19"
        height="19"
        rx="4"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path
        d="M7 15.5L10.5 11.5L13.5 13.8L17 8.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="17" cy="8.5" r="1.6" fill="var(--ember)" />
    </svg>
  );
}

export function SiteHeader() {
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header
      className="sticky top-0 z-30 border-b border-[var(--border)] backdrop-blur-md"
      style={{ backgroundColor: "var(--nav-glass)" }}
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-[var(--fg)] hover:opacity-85 transition-opacity"
        >
          <BrandMark className="w-5 h-5" />
          <span className="font-mono text-sm tracking-[0.14em] uppercase font-medium">
            FT-06
          </span>
          <span className="hidden md:inline-block h-3.5 w-px bg-[var(--border-strong)]" />
          <span className="hidden md:inline-block text-xs text-[var(--fg-muted)]">
            Underwriting Sandbox
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-[13px] text-[var(--fg-muted)]">
          {NAV_LINKS.map((link) => {
            const active =
              link.href !== "/" &&
              !link.href.startsWith("/#") &&
              pathname?.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`transition-colors hover:text-[var(--fg)] ${
                  active ? "text-[var(--fg)] font-medium" : ""
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="h-9 w-9 rounded-full border border-[var(--border)] flex items-center justify-center text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
          >
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <Link
            href="/onboarding"
            className="hidden sm:inline-flex items-center justify-center h-9 px-4 rounded-full text-[13px] font-medium transition-opacity hover:opacity-90"
            style={{ backgroundColor: "var(--cta-bg)", color: "var(--cta-fg)" }}
          >
            Open sandbox
          </Link>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="md:hidden h-9 w-9 rounded-full border border-[var(--border)] flex items-center justify-center text-[var(--fg)]"
          >
            {open ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden border-t border-[var(--border)] bg-[var(--panel)] px-5 py-4 space-y-3">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="block py-1.5 text-sm text-[var(--fg-muted)] hover:text-[var(--fg)]"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/onboarding"
            onClick={() => setOpen(false)}
            className="mt-2 inline-flex w-full items-center justify-center h-10 rounded-full text-sm font-medium"
            style={{ backgroundColor: "var(--cta-bg)", color: "var(--cta-fg)" }}
          >
            Open sandbox
          </Link>
        </div>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="relative z-10 border-t border-[var(--border)] mt-20">
      <div className="mx-auto max-w-6xl px-5 sm:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-[var(--border)]">
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <BrandMark className="w-4 h-4" />
              <span className="font-mono text-xs tracking-[0.14em] uppercase">
                FT-06 — MSME Underwriting Sandbox
              </span>
            </div>
            <p className="text-xs leading-relaxed text-[var(--fg-muted)] max-w-sm">
              Editorial prototype for consent-based MSME credit readiness, cash-flow
              diagnostics, explainable default scoring, and working-capital stress testing.
            </p>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--fg-subtle)]">
              Product
            </p>
            <div className="flex flex-col gap-2 text-xs text-[var(--fg-muted)]">
              <Link href="/onboarding" className="hover:text-[var(--fg)] transition-colors">
                Consent & Upload
              </Link>
              <Link href="/portfolio" className="hover:text-[var(--fg)] transition-colors">
                MSME Portfolio
              </Link>
              <Link href="/dashboard/MSME-1042" className="hover:text-[var(--fg)] transition-colors">
                Apex Textiles Demo
              </Link>
              <Link href="/simulate/MSME-1042" className="hover:text-[var(--fg)] transition-colors">
                What-if Simulator
              </Link>
            </div>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--fg-subtle)]">
              Docs
            </p>
            <div className="flex flex-col gap-2 text-xs text-[var(--fg-muted)]">
              <Link href="/model-card" className="hover:text-[var(--fg)] transition-colors">
                Model Card
              </Link>
              <Link href="/explain/MSME-1042" className="hover:text-[var(--fg)] transition-colors">
                Explainability
              </Link>
              <a
                href="http://localhost:8000/docs"
                target="_blank"
                rel="noreferrer"
                className="hover:text-[var(--fg)] transition-colors"
              >
                FastAPI Swagger
              </a>
            </div>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--fg-subtle)]">
              Disclosure
            </p>
            <p className="text-xs leading-relaxed text-[var(--fg-muted)]">
              Synthetic test data used; production requires calibrated vintage NPA data
              and live GST/AA APIs. Not a real lending decision.
            </p>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[11px] font-mono text-[var(--fg-subtle)]">
          <span>CONSENT ARTIFACT: AA-SIM-8831 • SIMULATED SANDBOX</span>
          <span>FT-06 v0.1 MVP — DEMO ONLY</span>
        </div>
      </div>
    </footer>
  );
}
