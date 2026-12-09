// src/components/home/HomeExplorer.tsx
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Search, ArrowRightLeft, Sparkles, Battery, Camera, Gamepad2, ShieldCheck, Heart } from "lucide-react";
import { usePreferences } from "@/components/providers";

export interface PhoneCardItem {
  slug: string;
  fullName: string;
  brand: string;
  tier: string;
  os: string;
  releaseYear: number;
  chipsetName: string;
  currentPriceGbp: number | null;
  overallScore: number | null;
  categoryScores: {
    gaming: number | null;
    camera: number | null;
    batteryLife: number | null;
    valueForMoney: number | null;
  };
}

const TRENDING_PAIRS = [
  { label: "Galaxy S26 Ultra vs iPhone 17 Pro Max", slugs: ["samsung-galaxy-s26-ultra", "apple-iphone-17-pro-max"] },
  { label: "Pixel 10 Pro vs iPhone 17 Pro", slugs: ["google-pixel-10-pro", "apple-iphone-17-pro"] },
  { label: "OnePlus 13 vs Galaxy S25 Ultra", slugs: ["oneplus-13", "samsung-galaxy-s25-ultra"] },
  { label: "Pixel 9a vs Galaxy A56 vs OnePlus Nord 4", slugs: ["google-pixel-9a", "samsung-galaxy-a56", "oneplus-nord-4"] },
];

export function HomeExplorer({ phones }: { phones: PhoneCardItem[] }) {
  const router = useRouter();
  const { formatPrice, favorites, toggleFavorite, recentlyViewed } = usePreferences();

  const [query, setQuery] = useState("");
  const [compareSelection, setCompareSelection] = useState<string[]>([
    phones[0]?.slug ?? "",
    phones[1]?.slug ?? "",
  ]);
  const [brandFilter, setBrandFilter] = useState("ALL");
  const [tierFilter, setTierFilter] = useState("ALL");
  const [osFilter, setOsFilter] = useState("ALL");
  const [maxPriceGbp, setMaxPriceGbp] = useState(1800);
  const [focusTab, setFocusTab] = useState<"overall" | "gaming" | "camera" | "batteryLife" | "valueForMoney">("overall");

  const brands = useMemo(() => Array.from(new Set(phones.map((p) => p.brand))).sort(), [phones]);

  const autocompleteMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return phones
      .filter((p) => p.fullName.toLowerCase().includes(q) || p.chipsetName.toLowerCase().includes(q))
      .slice(0, 6);
  }, [phones, query]);

  const filteredPhones = useMemo(() => {
    return phones
      .filter((p) => {
        if (brandFilter !== "ALL" && p.brand !== brandFilter) return false;
        if (tierFilter !== "ALL" && p.tier !== tierFilter) return false;
        if (osFilter !== "ALL" && p.os !== osFilter) return false;
        if (p.currentPriceGbp != null && p.currentPriceGbp > maxPriceGbp) return false;
        return true;
      })
      .sort((a, b) => {
        const valA = focusTab === "overall" ? a.overallScore : a.categoryScores[focusTab];
        const valB = focusTab === "overall" ? b.overallScore : b.categoryScores[focusTab];
        return (valB ?? 0) - (valA ?? 0);
      });
  }, [phones, brandFilter, tierFilter, osFilter, maxPriceGbp, focusTab]);

  const recentPhones = useMemo(
    () => recentlyViewed.map((slug) => phones.find((p) => p.slug === slug)).filter(Boolean) as PhoneCardItem[],
    [recentlyViewed, phones]
  );

  const launchCompare = () => {
    const valid = compareSelection.filter(Boolean);
    if (valid.length >= 2) router.push(`/compare/${valid.join("/")}`);
  };

  return (
    <div className="space-y-12">
      {/* Hero & Autocomplete Search */}
      <section className="rounded-3xl border border-zinc-200 bg-white p-8 shadow-sm sm:p-12 dark:border-zinc-800 dark:bg-zinc-900/60">
        <div className="max-w-3xl space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
            Independent Hardware Intelligence
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-950 sm:text-5xl dark:text-white">
            Compare smartphones with real numbers, not marketing claims.
          </h1>
          <p className="text-base text-zinc-600 dark:text-zinc-400">
            Transparent 12-category scoring, custom weighting sliders, version-locked benchmarks, and verified hardware specs across {phones.length} devices.
          </p>
        </div>

        {/* Search Input with Autocomplete */}
        <div className="relative mt-8 max-w-2xl">
          <Search className="pointer-events-none absolute left-4 top-3.5 h-5 w-5 text-zinc-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any smartphone or chipset (e.g. Galaxy S26 Ultra, Snapdragon 8 Elite, Pixel 9a)..."
            className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 py-3.5 pl-12 pr-4 text-sm text-zinc-900 outline-none transition focus:border-zinc-400 focus:bg-white dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
          {autocompleteMatches.length > 0 && (
            <div className="absolute left-0 right-0 top-14 z-30 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
              {autocompleteMatches.map((item) => (
                <Link
                  key={item.slug}
                  href={`/phones/${item.slug}`}
                  className="flex items-center justify-between px-4 py-3 text-sm transition hover:bg-zinc-50 dark:hover:bg-zinc-800"
                >
                  <div>
                    <div className="font-medium text-zinc-950 dark:text-white">{item.fullName}</div>
                    <div className="text-xs text-zinc-500">{item.chipsetName}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                      {formatPrice(item.currentPriceGbp)}
                    </span>
                    <span className="rounded-md bg-zinc-900 px-2 py-0.5 text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
                      {item.overallScore ?? "—"}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Quick Comparison Launcher */}
        <div className="mt-8 grid gap-3 rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-4 md:grid-cols-[1fr_1fr_auto] dark:border-zinc-800 dark:bg-zinc-950/60">
          {[0, 1].map((idx) => (
            <select
              key={idx}
              aria-label={`Select smartphone ${idx + 1}`}
              value={compareSelection[idx] ?? ""}
              onChange={(e) => {
                const copy = [...compareSelection];
                copy[idx] = e.target.value;
                setCompareSelection(copy);
              }}
              className="rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm font-medium text-zinc-900 outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
            >
              {phones.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.fullName} ({formatPrice(p.currentPriceGbp)})
                </option>
              ))}
            </select>
          ))}
          <button
            type="button"
            onClick={launchCompare}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-950 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            <ArrowRightLeft className="h-4 w-4" /> Compare Now
          </button>
        </div>

        {/* Trending Comparisons */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-zinc-500">Trending:</span>
          {TRENDING_PAIRS.map((pair) => (
            <Link
              key={pair.label}
              href={`/compare/${pair.slugs.join("/")}`}
              className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-700 transition hover:border-zinc-400 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-600"
            >
              {pair.label}
            </Link>
          ))}
        </div>
      </section>

      {/* Recently Viewed */}
      {recentPhones.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500">Recently Viewed</h2>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {recentPhones.map((p) => (
              <Link
                key={p.slug}
                href={`/phones/${p.slug}`}
                className="min-w-[200px] rounded-2xl border border-zinc-200 bg-white p-4 transition hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="text-sm font-semibold">{p.fullName}</div>
                <div className="mt-1 flex items-center justify-between text-xs text-zinc-500">
                  <span>{formatPrice(p.currentPriceGbp)}</span>
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">{p.overallScore}/100</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Category Leader Tabs + Multi-Facet Filter Bar */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "overall", label: "Highest Rated", icon: Sparkles },
              { id: "gaming", label: "Best Gaming", icon: Gamepad2 },
              { id: "camera", label: "Best Camera", icon: Camera },
              { id: "batteryLife", label: "Best Battery", icon: Battery },
              { id: "valueForMoney", label: "Best Value", icon: ShieldCheck },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setFocusTab(id as typeof focusTab)}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition ${
                  focusTab === id
                    ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
                    : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select value={brandFilter} onChange={(e) => setBrandFilter(e.target.value)} className="rounded-lg border border-zinc-200 bg-white px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900">
              <option value="ALL">All Brands</option>
              {brands.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
            <select value={tierFilter} onChange={(e) => setTierFilter(e.target.value)} className="rounded-lg border border-zinc-200 bg-white px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900">
              <option value="ALL">All Tiers</option>
              <option value="FLAGSHIP">Flagship</option>
              <option value="FOLDABLE">Foldable</option>
              <option value="MID_RANGE">Mid-Range</option>
              <option value="BUDGET">Budget</option>
            </select>
            <select value={osFilter} onChange={(e) => setOsFilter(e.target.value)} className="rounded-lg border border-zinc-200 bg-white px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900">
              <option value="ALL">All OS</option>
              <option value="IOS">iOS</option>
              <option value="ANDROID">Android</option>
            </select>
            <label className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 dark:border-zinc-800 dark:bg-zinc-900">
              <span className="text-zinc-500">Max {formatPrice(maxPriceGbp)}</span>
              <input
                type="range"
                min={200}
                max={1800}
                step={50}
                value={maxPriceGbp}
                onChange={(e) => setMaxPriceGbp(Number(e.target.value))}
                className="w-24 accent-zinc-900 dark:accent-zinc-100"
              />
            </label>
          </div>
        </div>

        {/* Device Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPhones.slice(0, 18).map((phone) => {
            const activeScore = focusTab === "overall" ? phone.overallScore : phone.categoryScores[focusTab];
            const isFav = favorites.includes(phone.slug);
            return (
              <motion.article
                key={phone.slug}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="group flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 transition hover:border-zinc-400 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-zinc-600"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                        {phone.brand} · {phone.tier.replace("_", " ")}
                      </span>
                      <Link href={`/phones/${phone.slug}`} className="mt-0.5 block text-lg font-semibold text-zinc-950 hover:underline dark:text-white">
                        {phone.fullName}
                      </Link>
                    </div>
                    <button
                      type="button"
                      aria-label={`Save ${phone.fullName}`}
                      onClick={() => toggleFavorite(phone.slug)}
                      className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-rose-500 dark:hover:bg-zinc-800"
                    >
                      <Heart className={`h-4 w-4 ${isFav ? "fill-rose-500 text-rose-500" : ""}`} />
                    </button>
                  </div>

                  <p className="mt-1 text-xs text-zinc-500">{phone.chipsetName} · {phone.releaseYear}</p>

                  <div className="mt-4 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="capitalize text-zinc-500">{focusTab === "overall" ? "Overall Score" : focusTab}</span>
                      <span className="font-semibold text-zinc-950 dark:text-white">{activeScore ?? "N/A"} / 100</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                      <div
                        className="h-full rounded-full bg-zinc-950 transition-all dark:bg-zinc-100"
                        style={{ width: `${activeScore ?? 0}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-4 dark:border-zinc-800">
                  <span className="text-base font-semibold text-zinc-950 dark:text-white">
                    {formatPrice(phone.currentPriceGbp)}
                  </span>
                  <div className="flex gap-2">
                    <Link
                      href={`/phones/${phone.slug}`}
                      className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                    >
                      Specs
                    </Link>
                    <Link
                      href={`/compare/${phone.slug}/${phones[0]?.slug === phone.slug ? phones[1]?.slug : phones[0]?.slug}`}
                      className="rounded-lg bg-zinc-950 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800 dark:bg-white dark:text-zinc-950"
                    >
                      Compare
                    </Link>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

