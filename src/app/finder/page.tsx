"use client";

import { useState } from "react";
import Link from "next/link";
import { Sparkles, ArrowRight } from "lucide-react";
import { usePreferences } from "@/components/providers";

interface Recommendation {
  slug: string;
  fullName: string;
  brand: string;
  priceGbp: number | null;
  screenInches?: number;
  chipset: string;
  matchScore: number;
  explanation: string;
}

export default function SmartphoneFinderPage() {
  const { formatPrice } = usePreferences();
  const [maxBudgetGbp, setMaxBudgetGbp] = useState(800);
  const [preferredOs, setPreferredOs] = useState<"ANY" | "IOS" | "ANDROID">("ANY");
  const [screenSize, setScreenSize] = useState<"ANY" | "COMPACT" | "STANDARD" | "LARGE">("ANY");
  const [gamingPriority, setGamingPriority] = useState(3);
  const [cameraPriority, setCameraPriority] = useState(4);
  const [batteryPriority, setBatteryPriority] = useState(4);
  const [performancePriority, setPerformancePriority] = useState(3);
  const [minSupportYears, setMinSupportYears] = useState(4);
  const [results, setResults] = useState<Recommendation[] | null>(null);
  const [loading, setLoading] = useState(false);

  const runFinder = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/finder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          maxBudgetGbp, preferredOs, screenSize, gamingPriority,
          cameraPriority, batteryPriority, performancePriority, minSupportYears,
        }),
      });
      const json = await res.json();
      setResults(json.recommendations ?? []);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Interactive Smartphone Finder</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Set your constraints and priorities to generate a dynamically weighted shortlist.
        </p>
      </div>

      <form onSubmit={runFinder} className="grid gap-6 rounded-3xl border border-zinc-200 bg-white p-6 sm:grid-cols-2 dark:border-zinc-800 dark:bg-zinc-900/60">
        <label className="space-y-2 sm:col-span-2">
          <div className="flex justify-between text-sm font-medium">
            <span>Maximum Budget</span>
            <span>{formatPrice(maxBudgetGbp)}</span>
          </div>
          <input type="range" min={200} max={1800} step={50} value={maxBudgetGbp} onChange={(e) => setMaxBudgetGbp(Number(e.target.value))} className="w-full accent-zinc-950 dark:accent-white" />
        </label>

        <label className="space-y-1.5 text-sm">
          <span className="font-medium">Operating System</span>
          <select value={preferredOs} onChange={(e) => setPreferredOs(e.target.value as typeof preferredOs)} className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 dark:border-zinc-800 dark:bg-zinc-950">
            <option value="ANY">No preference</option>
            <option value="ANDROID">Android</option>
            <option value="IOS">iOS (Apple)</option>
          </select>
        </label>

        <label className="space-y-1.5 text-sm">
          <span className="font-medium">Preferred Screen Size</span>
          <select value={screenSize} onChange={(e) => setScreenSize(e.target.value as typeof screenSize)} className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 dark:border-zinc-800 dark:bg-zinc-950">
            <option value="ANY">Any size</option>
            <option value="COMPACT">Compact (up to 6.35&quot;)</option>
            <option value="STANDARD">Standard (6.36&quot; – 6.72&quot;)</option>
            <option value="LARGE">Large (above 6.72&quot;)</option>
          </select>
        </label>

        {[
          { label: "Camera Importance", val: cameraPriority, set: setCameraPriority },
          { label: "Battery Endurance Importance", val: batteryPriority, set: setBatteryPriority },
          { label: "Gaming & GPU Importance", val: gamingPriority, set: setGamingPriority },
          { label: "Everyday CPU Performance", val: performancePriority, set: setPerformancePriority },
        ].map((item) => (
          <label key={item.label} className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="font-medium">{item.label}</span>
              <span className="text-zinc-500">{item.val} / 5</span>
            </div>
            <input type="range" min={1} max={5} value={item.val} onChange={(e) => item.set(Number(e.target.value))} className="w-full accent-zinc-950 dark:accent-white" />
          </label>
        ))}

        <label className="space-y-1.5 text-sm sm:col-span-2">
          <div className="flex justify-between">
            <span className="font-medium">Minimum Security Support</span>
            <span className="text-zinc-500">{minSupportYears} years</span>
          </div>
          <input type="range" min={2} max={7} value={minSupportYears} onChange={(e) => setMinSupportYears(Number(e.target.value))} className="w-full accent-zinc-950 dark:accent-white" />
        </label>

        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-zinc-950 py-3.5 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-50 dark:bg-white dark:text-zinc-950"
          >
            <Sparkles className="h-4 w-4" /> {loading ? "Calculating Matches..." : "Find My Best Smartphones"}
          </button>
        </div>
      </form>

      {results && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">
            {results.length > 0 ? `Top ${results.length} Personalised Matches` : "No devices matched those exact constraints—try raising your budget or loosening screen size."}
          </h2>
          {results.map((rec, i) => (
            <div key={rec.slug} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/60">
              <div className="max-w-2xl space-y-1">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-zinc-950 px-2 py-0.5 text-xs font-bold text-white dark:bg-white dark:text-zinc-950">#{i + 1}</span>
                  <Link href={`/phones/${rec.slug}`} className="text-base font-semibold hover:underline">{rec.fullName}</Link>
                  <span className="text-xs text-zinc-500">· {rec.screenInches}&quot; · {rec.chipset}</span>
                </div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">{rec.explanation}</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="text-lg font-bold">{rec.matchScore}/100</div>
                  <div className="text-xs font-medium text-zinc-500">{formatPrice(rec.priceGbp)}</div>
                </div>
                <Link href={`/phones/${rec.slug}`} className="rounded-xl border border-zinc-200 p-2.5 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800">
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

