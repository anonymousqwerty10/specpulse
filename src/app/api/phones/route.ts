import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { calculateSmartphoneScore } from "@/lib/scoring/engine";
import { FULL_PHONE_INCLUDE, toScoringInput } from "@/lib/scoring/mapper";

const QuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  brand: z.string().optional(),
  tier: z.enum(["BUDGET", "MID_RANGE", "FLAGSHIP", "FOLDABLE"]).optional(),
  os: z.enum(["IOS", "ANDROID", "HARMONYOS"]).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().max(5000).optional(),
  year: z.coerce.number().int().min(2020).max(2030).optional(),
  sort: z.enum(["score", "price_asc", "price_desc", "newest", "value"]).default("score"),
  limit: z.coerce.number().int().min(1).max(100).default(40),
});

export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  if (!checkRateLimit(ip).allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  const parsed = QuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid query parameters", details: parsed.error.flatten() }, { status: 400 });
  }

  const { q, brand, tier, os, minPrice, maxPrice, year, sort, limit } = parsed.data;

  const phones = await prisma.smartphone.findMany({
    where: {
      ...(q ? { OR: [{ fullName: { contains: q, mode: "insensitive" } }, { chipset: { name: { contains: q, mode: "insensitive" } } }] } : {}),
      ...(brand ? { manufacturer: { slug: brand.toLowerCase() } } : {}),
      ...(tier ? { priceTier: tier } : {}),
      ...(os ? { software: { os } } : {}),
      ...(minPrice != null || maxPrice != null ? { currentPriceGbp: { gte: minPrice, lte: maxPrice } } : {}),
      ...(year ? { releaseDate: { gte: new Date(`${year}-01-01`), lte: new Date(`${year}-12-31`) } } : {}),
    },
    include: FULL_PHONE_INCLUDE,
    take: limit,
    orderBy: { releaseDate: "desc" },
  });

  const enriched = phones.map((p) => ({
    ...p,
    scorecard: calculateSmartphoneScore(toScoringInput(p)),
  }));

  enriched.sort((a, b) => {
    if (sort === "price_asc") return (a.currentPriceGbp ?? 99999) - (b.currentPriceGbp ?? 99999);
    if (sort === "price_desc") return (b.currentPriceGbp ?? 0) - (a.currentPriceGbp ?? 0);
    if (sort === "newest") return b.releaseDate.getTime() - a.releaseDate.getTime();
    if (sort === "value") return (b.scorecard.categories.valueForMoney.score ?? 0) - (a.scorecard.categories.valueForMoney.score ?? 0);
    return (b.scorecard.overallScore ?? 0) - (a.scorecard.overallScore ?? 0);
  });

  return NextResponse.json({ count: enriched.length, phones: enriched }, {
    headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
  });
}

