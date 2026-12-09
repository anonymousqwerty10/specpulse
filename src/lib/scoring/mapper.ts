import { Prisma } from "@prisma/client";
import { ScoringInput } from "./engine";

export const FULL_PHONE_INCLUDE = {
  manufacturer: true,
  chipset: { include: { cpu: true, gpu: true } },
  display: true,
  cameras: { include: { sensor: true } },
  battery: true,
  connectivity: true,
  build: true,
  software: true,
  benchmarks: { include: { source: true } },
  prices: { orderBy: { recordedAt: "desc" as const } },
  attributions: { include: { source: true } },
} satisfies Prisma.SmartphoneInclude;

export type FullSmartphone = Prisma.SmartphoneGetPayload<{ include: typeof FULL_PHONE_INCLUDE }>;

export function toScoringInput(phone: FullSmartphone): ScoringInput {
  const findBench = (suite: string) =>
    phone.benchmarks.find((b) => b.suite === suite)?.score ?? null;

  return {
    releaseDate: phone.releaseDate,
    currentPriceGbp: phone.currentPriceGbp,
    ramGb: phone.baseRamGb,
    storageType: phone.storageType,
    benchmarks: {
      geekbenchSingle: findBench("GEEKBENCH_6_SINGLE"),
      geekbenchMulti: findBench("GEEKBENCH_6_MULTI"),
      antutuV10: findBench("ANTUTU_V10"),
      threeDMarkWildLifeExtreme: findBench("THREEDMARK_WILDLIFE_EXTREME"),
      thermalStabilityPct: findBench("WILDLIFE_STABILITY_PCT"),
      batteryActiveHours: findBench("BATTERY_ACTIVE_USE_HOURS"),
      chargeFullMins: findBench("CHARGE_0_TO_100_MINS"),
    },
    display: phone.display,
    cameras: phone.cameras.map((c) => ({
      position: c.position,
      megapixels: c.megapixels,
      aperture: c.aperture,
      opticalZoomX: c.opticalZoomX,
      hasOis: c.hasOis,
      supportsRaw: c.supportsRaw,
      supportsLogVideo: c.supportsLogVideo,
      sensorAreaMm2: c.sensor?.sensorAreaMm2 ?? (c.megapixels >= 200 ? 71.7 : c.megapixels >= 48 ? 55 : 36),
    })),
    battery: phone.battery,
    build: phone.build,
    connectivity: phone.connectivity,
    software: phone.software,
  };
}

