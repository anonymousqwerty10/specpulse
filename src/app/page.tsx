// src/app/page.tsx
import { prisma } from "@/lib/db";
import { calculateSmartphoneScore } from "@/lib/scoring/engine";
import { FULL_PHONE_INCLUDE, toScoringInput } from "@/lib/scoring/mapper";
import { HomeExplorer, PhoneCardItem } from "@/components/home/HomeExplorer";

export const dynamic = "force-dynamic";
export default async function HomePage() {
  const phones = await prisma.smartphone.findMany({
    include: FULL_PHONE_INCLUDE,
    orderBy: { releaseDate: "desc" },
  });

  const items: PhoneCardItem[] = phones.map((p) => {
    const sc = calculateSmartphoneScore(toScoringInput(p));
    return {
      slug: p.slug,
      fullName: p.fullName,
      brand: p.manufacturer.name,
      tier: p.priceTier,
      os: p.software?.os ?? "ANDROID",
      releaseYear: p.releaseDate.getFullYear(),
      chipsetName: p.chipset.name,
      currentPriceGbp: p.currentPriceGbp,
      overallScore: sc.overallScore,
      categoryScores: {
        gaming: sc.categories.gaming.score,
        camera: sc.categories.camera.score,
        batteryLife: sc.categories.batteryLife.score,
        valueForMoney: sc.categories.valueForMoney.score,
      },
    };
  });

  return <HomeExplorer phones={items} />;
}

