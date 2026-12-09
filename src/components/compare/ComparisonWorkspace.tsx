// src/components/compare/ComparisonWorkspace.tsx
"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Share2, Check, Plus, X } from "lucide-react";
import { calculateSmartphoneScore, DEFAULT_WEIGHTS, ScoreWeights, ScoringInput } from "@/lib/scoring/engine";
import { generateComparisonVerdict } from "@/lib/scoring/verdict";
import { usePreferences } from "@/components/providers";
import { WeightSliders } from "@/components/scoring/WeightSliders";
import { ComparisonRadarChart } from "@/components/charts/ComparisonRadarChart";
import { SizeVisualizer } from "@/components/compare/SizeVisualizer";

export interface SerializedComparisonPhone {
  id: string;
  slug: string;
  fullName: string;
  brand: string;
  releaseDateIso: string;
  currentPriceGbp: number | null;
  launchPriceGbp: number | null;
  chipsetName: string;
  processNodeNm: number;
  cpuLayout: string;
  gpuName: string;
  ramLabel: string;
  storageLabel: string;
  displaySummary: string;
  brightnessLabel: string;
  pwmLabel: string;
  cameraMain: string;
  cameraZoom: string;
  batteryLabel: string;
  chargingLabel: string;
  connectivityLabel: string;
  usbLabel: string;
  buildLabel: string;
  softwareLabel: string;
  dimensions: { heightMm: number; widthMm: number; thicknessMm: number; weightGrams: number };
  benchmarks: Record<string, { score: number; version: string; unit: string }>;
  scoringInput: Omit<ScoringInput, "releaseDate"> & { releaseDateIso: string; softwareEolIso?: string };
}

interface SpecRow {
  section: string;
  label: string;
  getValue: (p: SerializedComparisonPhone) => string;
  getNumeric?: (p: SerializedComparisonPhone) => number | null;
  lowerIsBetter?: boolean;
}

const SPEC_ROWS: SpecRow[] = [
  { section: "Performance", label: "Chipset & Process", getValue: (p) => `${p.chipsetName} (${p.processNodeNm}nm)` },
  { section: "Performance", label: "CPU Architecture", getValue: (p) => p.cpuLayout },
  { section: "Performance", label: "GPU", getValue: (p) => p.gpuName },
  { section: "Performance", label: "RAM / Storage", getValue: (p) => `${p.ramLabel} · ${p.storageLabel}` },
  { section: "Performance", label: "Geekbench 6 Single", getValue: (p) => p.benchmarks.GEEKBENCH_6_SINGLE ? `${p.benchmarks.GEEKBENCH_6_SINGLE.score}` : "Unavailable", getNumeric: (p) => p.benchmarks.GEEKBENCH_6_SINGLE?.score ?? null },
  { section: "Performance", label: "Geekbench 6 Multi", getValue: (p) => p.benchmarks.GEEKBENCH_6_MULTI ? `${p.benchmarks.GEEKBENCH_6_MULTI.score}` : "Unavailable", getNumeric: (p) => p.benchmarks.GEEKBENCH_6_MULTI?.score ?? null },
  { section: "Performance", label: "3DMark Wild Life Extreme", getValue: (p) => p.benchmarks.THREEDMARK_WILDLIFE_EXTREME ? `${p.benchmarks.THREEDMARK_WILDLIFE_EXTREME.score}` : "Unavailable", getNumeric: (p) => p.benchmarks.THREEDMARK_WILDLIFE_EXTREME?.score ?? null },
  { section: "Performance", label: "Thermal Stability", getValue: (p) => p.benchmarks.WILDLIFE_STABILITY_PCT ? `${p.benchmarks.WILDLIFE_STABILITY_PCT.score}%` : "Unavailable", getNumeric: (p) => p.benchmarks.WILDLIFE_STABILITY_PCT?.score ?? null },
  { section: "Display", label: "Panel & Refresh", getValue: (p) => p.displaySummary },
  { section: "Display", label: "Brightness (HBM / Peak)", getValue: (p) => p.brightnessLabel },
  { section: "Display", label: "PWM Dimming", getValue: (p) => p.pwmLabel },
  { section: "Camera", label: "Main Sensor", getValue: (p) => p.cameraMain },
  { section: "Camera", label: "Telephoto / Optical Zoom", getValue: (p) => p.cameraZoom },
  { section: "Battery", label: "Capacity & Chemistry", getValue: (p) => p.batteryLabel },
  { section: "Battery", label: "Active Endurance", getValue: (p) => p.benchmarks.BATTERY_ACTIVE_USE_HOURS ? `${p.benchmarks.BATTERY_ACTIVE_USE_HOURS.score} hrs` : "Unavailable", getNumeric: (p) => p.benchmarks.BATTERY_ACTIVE_USE_HOURS?.score ?? null },
  { section: "Battery", label: "Charging & 0–100% Time", getValue: (p) => `${p.chargingLabel}${p.benchmarks.CHARGE_0_TO_100_MINS ? ` (${p.benchmarks.CHARGE_0_TO_100_MINS.score} min)` : ""}`, getNumeric: (p) => p.benchmarks.CHARGE_0_TO_100_MINS?.score ?? null, lowerIsBetter: true },
  { section: "Connectivity", label: "Wi-Fi / Bluetooth / Extras", getValue: (p) => p.connectivityLabel },
  { section: "Connectivity", label: "USB Port & Speed", getValue: (p) => p.usbLabel },
  { section: "Build & Software", label: "Materials & IP Rating", getValue: (p) => p.buildLabel },
  { section: "Build & Software", label: "Weight", getValue: (p) => `${p.dimensions.weightGrams} g`, getNumeric: (p) => p.dimensions.weightGrams, lowerIsBetter: true },
  { section: "Build & Software", label: "OS & Update Promise", getValue: (p) => p.softwareLabel },
];

export function ComparisonWorkspace({
  phones,
  allPhoneOptions,
}: {
  phones: SerializedComparisonPhone[];
  allPhoneOptions: Array<{ slug: string; fullName: string }>;
}) {
  const router = useRouter();
  const { formatPrice } = usePreferences();
  const [weights, setWeights] = useState<ScoreWeights>(DEFAULT_WEIGHTS);
  const [onlyDiffs, setOnlyDiffs] = useState(false);
  const [copied, setCopied] = useState(false);

  // Live recalculation of all 12 scores and automated verdict when weights change
  const computed = useMemo(() => {
    const evaluated = phones.map((p) => {
      const input: ScoringInput = {
        ...p.scoringInput,
        releaseDate: new Date(p.scoringInput.releaseDateIso),
        software: p.scoringInput.software && p.scoringInput.softwareEolIso
          ? { ...p.scoringInput.software, eolEstimatedDate: new Date(p.scoringInput.softwareEolIso) }
          : null,
      };
      const scorecard = calculateSmartphoneScore(input, weights);
      return { phone: p, scorecard };
    });

    const verdict = generateComparisonVerdict(
      evaluated.map(({ phone, scorecard }) => ({
        id: phone.id,
        slug: phone.slug,
        fullName: phone.fullName,
        currentPriceGbp: phone.currentPriceGbp,
        releaseDate: new Date(phone.releaseDateIso),
        scorecard,
        benchmarks: phone.benchmarks,
        highlights: {
          activeBatteryHours: phone.benchmarks.BATTERY_ACTIVE_USE_HOURS?.score ?? null,
          chargeMins: phone.benchmarks.CHARGE_0_TO_100_MINS?.score ?? null,
          weightGrams: phone.dimensions.weightGrams,
          securityYears: phone.scoringInput.software?.securityYears ?? null,
        },
      }))
    );

    return { evaluated, verdict };
  }, [phones, weights]);

  const addPhone = (slug: string) => {
    if (!slug || phones.length >= 4 || phones.some((p) => p.slug === slug)) return;
    router.push(`/compare/${[...phones.map((p) => p.slug), slug].join("/")}`);
  };

  const removePhone = (slug: string) => {
    const remaining = phones.filter((p) => p.slug !== slug).map((p) => p.slug);
    if (remaining.length >= 2) router.push(`/compare/${remaining.join("/")}`);
  };

  const shareLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadReport = () => {
    const lines = [
      `# SpecPulse Comparison Report: ${phones.map((p) => p.fullName).join(" vs ")}`,
      `Generated: ${new Date().toISOString()}`,
      "",
      "## Overall Weighted Scores",
      ...computed.evaluated.map((e) => `- ${e.phone.fullName}: ${e.scorecard.overallScore ?? "N/A"}/100 (${formatPrice(e.phone.currentPriceGbp)})`),
      "",
      "## Price Justification",
      computed.verdict.priceJustification,
      "",
      "## Persona Recommendations",
      ...computed.verdict.personaRecommendations.map((r) => `- ${r.persona}: ${r.recommendedName} — ${r.reason}`),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `specpulse-comparison-${phones.map((p) => p.slug).join("-vs-")}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const visibleRows = SPEC_ROWS.filter((row) => {
    if (!onlyDiffs) return true;
    const vals = new Set(phones.map((p) => row.getValue(p)));
    return vals.size > 1;
  });

  return (
    <div className="space-y-8">
      {/* Header Bar & Device Slot Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {phones.map((p) => p.fullName).join(" vs ")}
          </h1>
          <p className="mt-1 text-xs text-zinc-500">
            Comparing {phones.length} devices · Benchmark rows tagged DEMO_DATA are strictly version-matched
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {phones.length < 4 && (
            <div className="flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 dark:border-zinc-800 dark:bg-zinc-900">
              <Plus className="h-3.5 w-3.5 text-zinc-400" />
              <select
                aria-label="Add smartphone to comparison"
                defaultValue=""
                onChange={(e) => addPhone(e.target.value)}
                className="bg-transparent text-xs font-medium outline-none"
              >
                <option value="" disabled>Add phone (up to 4)...</option>
                {allPhoneOptions
                  .filter((o) => !phones.some((p) => p.slug === o.slug))
                  .map((o) => <option key={o.slug} value={o.slug}>{o.fullName}</option>)}
              </select>
            </div>
          )}
          <button type="button" onClick={shareLink} className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900">
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Share2 className="h-3.5 w-3.5" />}
            {copied ? "Link Copied" : "Share"}
          </button>
          <button type="button" onClick={downloadReport} className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 px-3.5 py-2 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950">
            <Download className="h-3.5 w-3.5" /> Export Report
          </button>
        </div>
      </div>

      {/* Top Score Cards */}
      <div className={`grid gap-4 ${phones.length === 2 ? "sm:grid-cols-2" : phones.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-4"}`}>
        {computed.evaluated.map(({ phone, scorecard }) => (
          <div key={phone.slug} className="relative rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70">
            {phones.length > 2 && (
              <button
                type="button"
                aria-label={`Remove ${phone.fullName}`}
                onClick={() => removePhone(phone.slug)}
                className="absolute right-3 top-3 rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <div className="text-xs font-medium text-zinc-500">{phone.brand}</div>
            <div className="text-lg font-semibold">{phone.fullName}</div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-3xl font-bold tabular-nums">{scorecard.overallScore ?? "—"}</span>
              <span className="text-sm font-semibold text-zinc-600 dark:text-zinc-300">
                {formatPrice(phone.currentPriceGbp)}
              </span>
            </div>
            <div className="mt-1 text-[11px] text-zinc-500">
              Data completeness: {scorecard.dataCompletenessPct}% · Value/£: {scorecard.categories.valueForMoney.score ?? "N/A"}/100
            </div>
          </div>
        ))}
      </div>

      {/* Weight Sliders */}
      <WeightSliders weights={weights} onChange={setWeights} />

      {/* Radar Chart & Proportional Size */}
      <div className="grid gap-6 lg:grid-cols-2">
        <ComparisonRadarChart
          devices={computed.evaluated.map((e) => ({
            slug: e.phone.slug,
            fullName: e.phone.fullName,
            scorecard: e.scorecard,
          }))}
        />
        <SizeVisualizer devices={phones.map((p) => ({ slug: p.slug, fullName: p.fullName, ...p.dimensions }))} />
      </div>

      {/* Automated Comparison Verdict */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-6 dark:border-zinc-800 dark:bg-zinc-900/60">
        <div>
          <h2 className="text-xl font-semibold">Automated Verdict</h2>
          <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">{computed.verdict.priceJustification}</p>
        </div>

        {computed.verdict.upgradeAssessment && (
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
            <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Upgrade Calculator ({computed.verdict.upgradeAssessment.verdict.replace("_", " ")})
            </div>
            <p className="mt-1 text-sm">{computed.verdict.upgradeAssessment.explanation}</p>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {computed.verdict.personaRecommendations.map((rec) => (
            <div key={rec.persona} className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
              <div className="text-xs font-semibold text-zinc-500">{rec.persona}</div>
              <div className="mt-1 text-sm font-semibold">{rec.recommendedName}</div>
              <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">{rec.reason}</p>
            </div>
          ))}
        </div>

        {/* Benchmark Percentage Deltas */}
        {computed.verdict.benchmarkDeltas.length > 0 && (
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Version-Matched Benchmark Differences
            </h3>
            <div className="flex flex-wrap gap-2">
              {computed.verdict.benchmarkDeltas.map((d) => (
                <div key={d.suite} className="rounded-xl border border-zinc-200 px-3 py-2 text-xs dark:border-zinc-800">
                  <span className="font-semibold">{d.suite}</span>{" "}
                  <span className="text-zinc-500">(v{d.version})</span>:{" "}
                  {d.comparable ? (
                    <span className="font-medium text-emerald-600 dark:text-emerald-400">
                      {d.leaderName} +{d.pctDifference}% vs {d.runnerUpName}
                    </span>
                  ) : (
                    <span className="text-amber-600">{d.note}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Side-by-Side Specification Matrix */}
      <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/60">
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4 dark:border-zinc-800">
          <h2 className="text-lg font-semibold">Detailed Specification Matrix</h2>
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={onlyDiffs}
              onChange={(e) => setOnlyDiffs(e.target.checked)}
              className="h-4 w-4 rounded accent-zinc-950 dark:accent-white"
            />
            Show only differences
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950">
              <tr>
                <th className="px-6 py-3">Specification</th>
                {phones.map((p) => (
                  <th key={p.slug} className="px-6 py-3 font-semibold text-zinc-900 dark:text-zinc-100">
                    {p.fullName}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {visibleRows.map((row) => {
                const nums = row.getNumeric ? phones.map((p) => row.getNumeric!(p)) : [];
                const validNums = nums.filter((n): n is number => n !== null);
                const bestVal = validNums.length >= 2
                  ? (row.lowerIsBetter ? Math.min(...validNums) : Math.max(...validNums))
                  : null;

                return (
                  <tr key={`${row.section}-${row.label}`} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30">
                    <td className="px-6 py-3.5 font-medium text-zinc-600 dark:text-zinc-400">
                      <span className="block text-[10px] uppercase tracking-wider text-zinc-400">{row.section}</span>
                      {row.label}
                    </td>
                    {phones.map((p, idx) => {
                      const num = nums[idx];
                      const isWinner = bestVal !== null && num === bestVal && new Set(validNums).size > 1;
                      return (
                        <td
                          key={p.slug}
                          className={`px-6 py-3.5 ${
                            isWinner
                              ? "bg-emerald-50/60 font-semibold text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"
                              : "text-zinc-800 dark:text-zinc-200"
                          }`}
                        >
                          {row.getValue(p)}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

