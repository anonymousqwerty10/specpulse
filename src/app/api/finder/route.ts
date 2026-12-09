import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { calculateSmartphoneScore, ScoreWeights } from "@/lib/scoring/engine";
import { FULL_PHONE_INCLUDE, toScoringInput } from "@/lib/scoring/mapper";

const FinderSchema = z.object({
  maxBudgetGbp: z.number().int().min(150).max(2500),
  preferredOs: z.enum(["ANY", "IOS", "ANDROID"]).default("ANY"),
  screenSize: z.enum(["COMPACT", "STANDARD", "LARGE", "ANY"]).default("ANY"), // <6.3", 6.3-6.7", >6.7"
  gamingPriority: z.number().int().min(1).max(5).default(3),
  cameraPriority: z.number().int().min(1).max(5).default(3),
  batteryPriority: z.number().int().min(1).max(5).default(3),
  performancePriority: z.number().int().min(1).max(5).default(3),
  minSupportYears: z.number().int().min(0).max(7).default(3),
  preferredBrands: z.array(z.string()).default([]),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = FinderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid finder preferences", details: parsed.error.flatten() }, { status: 400 });
  }

  const p = parsed.data;
  const customWeights: ScoreWeights = {
    cpu: p.performancePriority * 4,
    gpu: p.gamingPriority * 4,
    gaming: p.gamingPriority * 5,
    display: 10,
    camera: p.cameraPriority * 6,
    batteryLife: p.batteryPriority * 5,
    charging: p.batteryPriority * 2,
    buildQuality: 6,
    connectivity: 5,
    software: 6,
    longevity: p.minSupportYears >= 5 ? 12 : 6,
    valueForMoney: p.maxBudgetGbp <= 500 ? 14 : 6,
  };

  const candidates = await prisma.smartphone.findMany({
    where: {
      currentPriceGbp: { lte: p.maxBudgetGbp },
      ...(p.preferredOs !== "ANY" ? { software: { os: p.preferredOs } } : {}),
      ...(p.preferredBrands.length > 0 ? { manufacturer: { slug: { in: p.preferredBrands.map((b) => b.toLowerCase()) } } } : {}),
      software: { securityYears: { gte: p.minSupportYears } },
    },
    include: FULL_PHONE_INCLUDE,
  });

  const filtered = candidates.filter((phone) => {
    const size = phone.display?.sizeInches ?? 6.5;
    if (p.screenSize === "COMPACT") return size <= 6.35;
    if (p.screenSize === "STANDARD") return size > 6.35 && size <= 6.72;
    if (p.screenSize === "LARGE") return size > 6.72;
    return true;
  });

  const ranked = filtered
    .map((phone) => {
      const scorecard = calculateSmartphoneScore(toScoringInput(phone), customWeights);
      const topTraits = (Object.entries(scorecard.categories) as Array<[string, { score: number | null }]>)
        .filter(([, v]) => v.score !== null)
        .sort((a, b) => (b[1].score ?? 0) - (a[1].score ?? 0))
        .slice(0, 3)
        .map(([k, v]) => `${k} (${v.score}/100)`);

      return {
        slug: phone.slug,
        fullName: phone.fullName,
        brand: phone.manufacturer.name,
        priceGbp: phone.currentPriceGbp,
        screenInches: phone.display?.sizeInches,
        chipset: phone.chipset.name,
        matchScore: scorecard.overallScore ?? 0,
        scorecard,
        explanation: `Fits your £${p.maxBudgetGbp} budget at £${phone.currentPriceGbp}, excelling in ${topTraits.join(", ")}.`,
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 10);

  return NextResponse.json({ totalMatched: filtered.length, recommendations: ranked });
}

