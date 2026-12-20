import type { Metadata } from "next";
import { Suspense } from "react";
import { Instrument_Serif, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: "CredPulse — MSME Underwriting Sandbox",
  description:
    "Consent-based AI MSME credit readiness, cash-flow health, explainability, and what-if underwriting sandbox.",
};

// Prevent theme flash prior to React hydration. Defaults to dark mode.
const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem('credpulse-theme');
    var theme = (stored === 'light' || stored === 'dark') ? stored : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${instrumentSerif.variable} ${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col bg-[var(--bg)] text-[var(--fg)]">
        <div className="grain-overlay" aria-hidden="true" />
        <ThemeProvider>
          <Suspense fallback={<div className="h-16 border-b border-[var(--border)]" />}>
            <SiteHeader />
          </Suspense>
          <main className="flex-1 relative z-10">{children}</main>
          <SiteFooter />
        </ThemeProvider>
      </body>
    </html>
  );
}
