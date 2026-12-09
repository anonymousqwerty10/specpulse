// src/app/rankings/[category]/page.tsx
import Link from "next/link";
import { prisma } from "@/lib/db";
import { calculateSmartphoneScore, ScoreCategory } from "@/lib/scoring/engine";
import { FULL_PHONE_INCLUDE, toScoringInput } from "@/lib/scoring/mapper";
import { RankingsScatterPlot } from "@/components/charts/RankingsScatterPlot";

const CATEGORIES: Array<{ slug: string; label: string; key: ScoreCategory | "overall" }> = [
  { slug: "overall", label: "Overall", key: "overall" },
  { slug: "cpu", label: "Fastest CPUs", key: "cpu" },
  { slug: "gpu", label: "Most Powerful GPUs", key: "gpu" },
  { slug: "gaming", label: "Best Gaming", key: "gaming" },
  { slug: "camera", label: "Best Cameras", key: "camera" },
  { slug: "battery", label: "Longest Battery", key: "batteryLife" },
  { slug: "charging", label: "Fastest Charging", key: "charging" },
  { slug: "display", label: "Best Displays", key: "display" },
  { slug: "software", label: "Best Software", key: "software" },
  { slug: "value", label: "Best Value", key: "valueForMoney" },
];

export default async function RankingsPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  const active = CATEGORIES.find((c) => c.slug === category) ?? CATEGORIES[0];

  const phones = await prisma.smartphone.findMany({ include: FULL_PHONE_INCLUDE });
  const ranked = phones
    .map((p) => {
      const sc = calculateSmartphoneScore(toScoringInput(p));
      const score = active.key === "overall" ? sc.overallScore : sc.categories[active.key].score;
      const activeHours = p.benchmarks.find((b) => b.suite === "BATTERY_ACTIVE_USE_HOURS")?.score ?? null;
      return {
        slug: p.slug,
        name: p.fullName,
        chipset: p.chipset.name,
        priceGbp: p.currentPriceGbp,
        weightGrams: p.build?.weightGrams ?? null,
        activeHours,
        score,
        overallScore: sc.overallScore,
      };
    })
    .filter((x) => x.score !== null)
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Smartphone Rankings: {active.label}</h1>
        <p className="mt-1 text-sm text-zinc-500">Devices without verified data for this category are automatically excluded rather than estimated.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <Link
            key={c.slug}
            href={`/rankings/${c.slug}`}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              c.slug === active.slug
                ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
                : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
            }`}
          >
            {c.label}
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <RankingsScatterPlot
          title="Street Price (£ GBP) vs Overall Score"
          data={ranked.filter((r) => r.priceGbp && r.overallScore)}
          xKey="priceGbp"
          yKey="overallScore"
          xLabel="Price (£)"
          yLabel="Score"
        />
        <RankingsScatterPlot
          title="Device Weight (g) vs Active Battery Life (Hours)"
          data={ranked.filter((r) => r.weightGrams && r.activeHours)}
          xKey="weightGrams"
          yKey="activeHours"
          xLabel="Weight (g)"
          yLabel="Hours"
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/60">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950">
            <tr>
              <th className="px-5 py-3">Rank</th>
              <th className="px-5 py-3">Smartphone</th>
              <th className="px-5 py-3">Chipset</th>
              <th className="px-5 py-3">Price (GBP)</th>
              <th className="px-5 py-3 text-right">{active.label} Score</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {ranked.map((item, idx) => (
              <tr key={item.slug} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/30">
                <td className="px-5 py-3.5 font-semibold text-zinc-500">#{idx + 1}</td>
                <td className="px-5 py-3.5 font-medium">
                  <Link href={`/phones/${item.slug}`} className="hover:underline">{item.name}</Link>
                </td>
                <td className="px-5 py-3.5 text-zinc-500">{item.chipset}</td>
                <td className="px-5 py-3.5">£{item.priceGbp ?? "—"}</td>
                <td className="px-5 py-3.5 text-right font-bold tabular-nums">{item.score} / 100</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

