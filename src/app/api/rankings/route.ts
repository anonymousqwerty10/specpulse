import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { calculateSmartphoneScore, ScoreCategory } from "@/lib/scoring/engine";
import { FULL_PHONE_INCLUDE, toScoringInput } from "@/lib/scoring/mapper";

const RANKING_MAP: Record<string, ScoreCategory | "overall"> = {
  overall: "overall",
  cpu: "cpu",
  gpu: "gpu",
  gaming: "gaming",
  camera: "camera",
  battery: "batteryLife",
  charging: "charging",
  display: "display",
  software: "software",
  value: "valueForMoney",
};

export async function GET(req: NextRequest) {
  const categoryParam = req.nextUrl.searchParams.get("category") ?? "overall";
  const metric = RANKING_MAP[categoryParam] ?? "overall";

  const phones = await prisma.smartphone.findMany({ include: FULL_PHONE_INCLUDE });

  const scored = phones
    .map((p) => {
      const sc = calculateSmartphoneScore(toScoringInput(p));
      const rankScore = metric === "overall" ? sc.overallScore : sc.categories[metric].score;
      const activeHrs = p.benchmarks.find((b) => b.suite === "BATTERY_ACTIVE_USE_HOURS")?.score ?? null;
      return {
        slug: p.slug,
        fullName: p.fullName,
        brand: p.manufacturer.name,
        tier: p.priceTier,
        chipset: p.chipset.name,
        priceGbp: p.currentPriceGbp,
        weightGrams: p.build?.weightGrams ?? null,
        activeBatteryHours: activeHrs,
        rankScore,
        overallScore: sc.overallScore,
        dataCompletenessPct: sc.dataCompletenessPct,
      };
    })
    .filter((x) => x.rankScore !== null)
    .sort((a, b) => (b.rankScore ?? 0) - (a.rankScore ?? 0));

  return NextResponse.json({
    category: categoryParam,
    leaderboard: scored,
    scatter: {
      priceVsPerformance: scored
        .filter((s) => s.priceGbp && s.overallScore)
        .map((s) => ({ name: s.fullName, slug: s.slug, priceGbp: s.priceGbp, score: s.overallScore, tier: s.tier })),
      batteryVsWeight: scored
        .filter((s) => s.weightGrams && s.activeBatteryHours)
        .map((s) => ({ name: s.fullName, slug: s.slug, weightGrams: s.weightGrams, activeHours: s.activeBatteryHours, tier: s.tier })),
    },
  });
}

