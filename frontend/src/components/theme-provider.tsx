"use client";

import * as React from "react";

export type Theme = "dark" | "light";

interface ThemeContextValue {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  mounted: boolean;
}

const ThemeContext = React.createContext<ThemeContextValue | undefined>(
  undefined
);

const STORAGE_KEYS = ["credpulse-theme", "theme"];

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // Always start with "dark" on both SSR and initial client render to guarantee
  // zero hydration mismatch. Sync saved theme only inside useEffect.
  const [theme, setThemeState] = React.useState<Theme>("dark");
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    let nextTheme: Theme = "dark";
    try {
      for (const key of STORAGE_KEYS) {
        const saved = window.localStorage.getItem(key);
        if (saved === "light" || saved === "dark") {
          nextTheme = saved;
          break;
        }
      }
      if (nextTheme === "dark") {
        const domTheme = document.documentElement.getAttribute("data-theme");
        if (domTheme === "light" || domTheme === "dark") {
          nextTheme = domTheme;
        }
      }
    } catch {
      // ignore storage errors
    }

    setThemeState(nextTheme);
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", nextTheme);
    }
    setMounted(true);
  }, []);

  const setTheme = React.useCallback((next: Theme) => {
    setThemeState(next);
    try {
      for (const key of STORAGE_KEYS) {
        window.localStorage.setItem(key, next);
      }
    } catch {
      // ignore
    }
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", next);
    }
  }, []);

  const toggleTheme = React.useCallback(() => {
    setThemeState((prev) => {
      const next: Theme = prev === "dark" ? "light" : "dark";
      try {
        for (const key of STORAGE_KEYS) {
          window.localStorage.setItem(key, next);
        }
      } catch {
        // ignore
      }
      if (typeof document !== "undefined") {
        document.documentElement.setAttribute("data-theme", next);
      }
      return next;
    });
  }, []);

  const value = React.useMemo(
    () => ({ theme, setTheme, toggleTheme, mounted }),
    [theme, setTheme, toggleTheme, mounted]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = React.useContext(ThemeContext);
  if (!ctx) {
    return {
      theme: "dark",
      setTheme: () => { },
      toggleTheme: () => { },
      mounted: false,
    };
  }
  return ctx;
}

export default ThemeProvider;