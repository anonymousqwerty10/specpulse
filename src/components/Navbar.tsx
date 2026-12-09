// src/components/Navbar.tsx
"use client";

import Link from "next/link";
import { useTheme } from "next-themes";
import { Moon, Sun, Smartphone, SlidersHorizontal, Trophy, Cpu, Heart } from "lucide-react";
import { usePreferences, CurrencyCode } from "./providers";

export function Navbar() {
  const { resolvedTheme, setTheme } = useTheme();
  const { currency, setCurrency, favorites } = usePreferences();

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-200/80 bg-white/80 backdrop-blur-xl dark:border-zinc-800/80 dark:bg-zinc-950/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-zinc-950">
              <Smartphone className="h-4 w-4" />
            </span>
            <span className="text-lg">SpecPulse</span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-6 text-sm font-medium text-zinc-600 md:flex dark:text-zinc-400">
            <Link href="/compare/samsung-galaxy-s26-ultra/apple-iphone-17-pro-max" className="transition hover:text-zinc-950 dark:hover:text-white">
              Compare
            </Link>
            <Link href="/rankings/overall" className="flex items-center gap-1.5 transition hover:text-zinc-950 dark:hover:text-white">
              <Trophy className="h-3.5 w-3.5" /> Rankings
            </Link>
            <Link href="/finder" className="flex items-center gap-1.5 transition hover:text-zinc-950 dark:hover:text-white">
              <SlidersHorizontal className="h-3.5 w-3.5" /> Phone Finder
            </Link>
            <Link href="/chipsets/compare" className="flex items-center gap-1.5 transition hover:text-zinc-950 dark:hover:text-white">
              <Cpu className="h-3.5 w-3.5" /> Chipsets
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <select
            aria-label="Currency selector"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-medium text-zinc-800 outline-none focus:ring-2 focus:ring-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <option value="GBP">GBP (£)</option>
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
          </select>

          <Link
            href="/phones?favorites=1"
            aria-label="Saved favourites"
            className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
          >
            <Heart className="h-4 w-4" />
            {favorites.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-zinc-950 text-[10px] font-semibold text-white dark:bg-white dark:text-zinc-950">
                {favorites.length}
              </span>
            )}
          </Link>

          <button
            type="button"
            aria-label="Toggle color theme"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
          >
            <Sun className="hidden h-4 w-4 dark:block" />
            <Moon className="block h-4 w-4 dark:hidden" />
          </button>
        </div>
      </div>
    </header>
  );
}

