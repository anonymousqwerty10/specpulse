"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type CurrencyCode = "GBP" | "USD" | "EUR";
export type ThemeMode = "light" | "dark" | "system";

interface AppPreferencesContextValue {
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
  formatPrice: (gbpAmount: number | null | undefined) => string;
  favorites: string[];
  toggleFavorite: (slug: string) => void;
  recentlyViewed: string[];
  recordView: (slug: string) => void;
  theme: ThemeMode;
  resolvedTheme: "light" | "dark";
  setTheme: (t: ThemeMode) => void;
}

const FX_RATES: Record<CurrencyCode, number> = { GBP: 1, USD: 1.27, EUR: 1.19 };
const SYMBOLS: Record<CurrencyCode, string> = { GBP: "£", USD: "$", EUR: "€" };

const AppPreferencesContext = createContext<AppPreferencesContextValue | null>(null);

export function Providers({ children }: { children: React.ReactNode }) {
  const [currency, setCurrency] = useState<CurrencyCode>("GBP");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>([]);
  const [theme, setThemeState] = useState<ThemeMode>("system");
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    try {
      const savedCurr = localStorage.getItem("specpulse_currency") as CurrencyCode | null;
      if (savedCurr && FX_RATES[savedCurr]) setCurrency(savedCurr);
      const savedFavs = JSON.parse(localStorage.getItem("specpulse_favorites") ?? "[]");
      if (Array.isArray(savedFavs)) setFavorites(savedFavs);
      const savedRecent = JSON.parse(localStorage.getItem("specpulse_recent") ?? "[]");
      if (Array.isArray(savedRecent)) setRecentlyViewed(savedRecent);
      const savedTheme = localStorage.getItem("specpulse_theme") as ThemeMode | null;
      if (savedTheme === "light" || savedTheme === "dark" || savedTheme === "system") {
        setThemeState(savedTheme);
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = () => {
      const active = theme === "system" ? (media.matches ? "dark" : "light") : theme;
      setResolvedTheme(active);
      document.documentElement.classList.toggle("dark", active === "dark");
    };
    applyTheme();
    media.addEventListener("change", applyTheme);
    return () => media.removeEventListener("change", applyTheme);
  }, [theme]);

  const setTheme = (t: ThemeMode) => {
    setThemeState(t);
    try { localStorage.setItem("specpulse_theme", t); } catch {}
  };

  const updateCurrency = (c: CurrencyCode) => {
    setCurrency(c);
    try { localStorage.setItem("specpulse_currency", c); } catch {}
  };

  const toggleFavorite = (slug: string) => {
    setFavorites((prev) => {
      const next = prev.includes(slug) ? prev.filter((s) => s !== slug) : [slug, ...prev].slice(0, 30);
      try { localStorage.setItem("specpulse_favorites", JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const recordView = (slug: string) => {
    setRecentlyViewed((prev) => {
      const next = [slug, ...prev.filter((s) => s !== slug)].slice(0, 8);
      try { localStorage.setItem("specpulse_recent", JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const formatPrice = (gbpAmount: number | null | undefined) => {
    if (gbpAmount == null) return "Unavailable";
    const converted = Math.round(gbpAmount * FX_RATES[currency]);
    return `${SYMBOLS[currency]}${converted.toLocaleString("en-GB")}`;
  };

  return (
    <AppPreferencesContext.Provider
      value={{
        currency,
        setCurrency: updateCurrency,
        formatPrice,
        favorites,
        toggleFavorite,
        recentlyViewed,
        recordView,
        theme,
        resolvedTheme,
        setTheme,
      }}
    >
      {children}
    </AppPreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(AppPreferencesContext);
  if (!ctx) throw new Error("usePreferences must be used within Providers");
  return ctx;
}

