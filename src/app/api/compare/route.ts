import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { calculateSmartphoneScore, DEFAULT_WEIGHTS, ScoreWeightsSchema } from "@/lib/scoring/engine";
import { FULL_PHONE_INCLUDE, toScoringInput } from "@/lib/scoring/mapper";
import { generateComparisonVerdict } from "@/lib/scoring/verdict";

const CompareRequestSchema = z.object({
  slugs: z.array(z.string().min(2)).min(2).max(4),
  weights: ScoreWeightsSchema.optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = CompareRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide 2 to 4 smartphone slugs", details: parsed.error.flatten() }, { status: 400 });
  }

  const weights = parsed.data.weights ?? DEFAULT_WEIGHTS;
  const rows = await prisma.smartphone.findMany({
    where: { slug: { in: parsed.data.slugs } },
    include: FULL_PHONE_INCLUDE,
  });

  // Preserve requested display order
  const ordered = parsed.data.slugs
    .map((slug) => rows.find((r) => r.slug === slug))
    .filter((r): r is NonNullable<typeof r> => Boolean(r));

  if (ordered.length < 2) {
    return NextResponse.json({ error: "Fewer than 2 matching smartphones found" }, { status: 404 });
  }

  const devices = ordered.map((phone) => {
    const scorecard = calculateSmartphoneScore(toScoringInput(phone), weights);
    const benchmarks = Object.fromEntries(
      phone.benchmarks.map((b) => [b.suite, { score: b.score, version: b.suiteVersion, unit: b.unit }])
    );
    return {
      phone,
      comparable: {
        id: phone.id,
        slug: phone.slug,
        fullName: phone.fullName,
        currentPriceGbp: phone.currentPriceGbp,
        releaseDate: phone.releaseDate,
        scorecard,
        benchmarks,
        highlights: {
          activeBatteryHours: benchmarks.BATTERY_ACTIVE_USE_HOURS?.score ?? null,
          chargeMins: benchmarks.CHARGE_0_TO_100_MINS?.score ?? null,
          opticalZoomX: phone.cameras.find((c) => c.opticalZoomX)?.opticalZoomX ?? null,
          weightGrams: phone.build?.weightGrams ?? null,
          securityYears: phone.software?.securityYears ?? null,
        },
      },
    };
  });

  const verdict = generateComparisonVerdict(devices.map((d) => d.comparable));

  return NextResponse.json({
    devices: devices.map((d) => ({ ...d.phone, scorecard: d.comparable.scorecard })),
    verdict,
  });
}

