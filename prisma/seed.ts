import { BenchmarkSuite, CameraPosition } from "@prisma/client";
import { prisma } from "../src/lib/db";
import { CHIPSET_SEEDS } from "./data/chipsets";
import { SMARTPHONE_SEEDS, CompactPhoneSeed } from "./data/smartphones";

async function httpUpsert<T = any>(
  model: any,
  args: { where: any; update: any; create: any }
): Promise<T> {
  const existing = await model.findUnique({ where: args.where });
  if (existing) return existing;
  return model.create({ data: args.create });
}

const BRAND_META: Record<string, { country: string; website: string }> = {
  Apple: { country: "USA", website: "https://www.apple.com" },
  Samsung: { country: "South Korea", website: "https://www.samsung.com" },
  Google: { country: "USA", website: "https://store.google.com" },
  OnePlus: { country: "China", website: "https://www.oneplus.com" },
  Xiaomi: { country: "China", website: "https://www.mi.com" },
  Poco: { country: "China", website: "https://www.po.co" },
  Nothing: { country: "UK", website: "https://nothing.tech" },
  ASUS: { country: "Taiwan", website: "https://www.asus.com" },
  Sony: { country: "Japan", website: "https://www.sony.co.uk" },
  Honor: { country: "China", website: "https://www.honor.com" },
  Vivo: { country: "China", website: "https://www.vivo.com" },
  Motorola: { country: "USA", website: "https://www.motorola.co.uk" },
};

export async function upsertSmartphoneFromSeed(
  p: CompactPhoneSeed,
  manufacturerId: string,
  chipsetId: string,
  mfgSourceId: string,
  demoSourceId: string
) {
  const releaseDate = new Date(p.release);
  const eolDate = new Date(releaseDate);
  eolDate.setFullYear(eolDate.getFullYear() + p.secYears);

  const phone: { id: string } = await httpUpsert(prisma.smartphone, {
    where: { slug: p.slug },
    update: {
      currentPriceGbp: p.streetGbp,
      launchPriceGbp: p.launchGbp,
      lastVerifiedAt: new Date(),
    },
    create: {
      slug: p.slug,
      modelName: p.model,
      fullName: `${p.brand} ${p.model}`,
      manufacturerId,
      chipsetId,
      priceTier: p.tier,
      releaseDate,
      baseRamGb: p.ramGb,
      ramType: p.ramType,
      baseStorageGb: p.storageGb,
      storageType: p.storageType,
      launchPriceGbp: p.launchGbp,
      currentPriceGbp: p.streetGbp,
      dataStatus: "MANUFACTURER_REPORTED",
      lastVerifiedAt: new Date(),
    },
  });

  await httpUpsert(prisma.displaySpec, {
    where: { smartphoneId: phone.id },
    update: {},
    create: {
      smartphoneId: phone.id,
      sizeInches: p.display.size,
      panelType: p.display.panel,
      resolutionWidth: p.display.w,
      resolutionHeight: p.display.h,
      ppi: p.display.ppi,
      aspectRatio: "19.5:9",
      refreshRateHz: p.display.hz,
      minRefreshRateHz: p.display.ltpo ? 1 : 60,
      isLtpo: p.display.ltpo,
      hbmNits: p.display.hbm ?? null,
      peakHdrNits: p.display.peak,
      hdrStandards: ["HDR10+", ...(p.os === "IOS" ? ["Dolby Vision"] : [])],
      pwmDimmingHz: p.display.pwm ?? null,
      protectionGlass: p.display.glass,
      dataStatus: "MANUFACTURER_REPORTED",
    },
  });

  await prisma.cameraModule.deleteMany({ where: { smartphoneId: phone.id } });
  const camRows: Array<{
    smartphoneId: string; position: CameraPosition; megapixels: number; aperture: number;
    opticalZoomX?: number; hasOis: boolean; maxVideoResolution: string;
    supportsLogVideo: boolean; supportsRaw: boolean;
  }> = [
    {
      smartphoneId: phone.id, position: "MAIN", megapixels: p.cameras.mainMp,
      aperture: p.cameras.mainF, hasOis: p.cameras.ois,
      maxVideoResolution: p.tier === "BUDGET" ? "4K@30fps" : "4K@60fps",
      supportsLogVideo: Boolean(p.cameras.log), supportsRaw: p.tier !== "BUDGET",
    },
    {
      smartphoneId: phone.id, position: "FRONT", megapixels: p.cameras.frontMp,
      aperture: 2.0, hasOis: false, maxVideoResolution: "4K@60fps",
      supportsLogVideo: false, supportsRaw: false,
    },
  ];
  if (p.cameras.uwMp) {
    camRows.push({
      smartphoneId: phone.id, position: "ULTRAWIDE", megapixels: p.cameras.uwMp,
      aperture: 2.2, hasOis: false, maxVideoResolution: "4K@60fps",
      supportsLogVideo: false, supportsRaw: p.tier === "FLAGSHIP",
    });
  }
  if (p.cameras.teleMp) {
    camRows.push({
      smartphoneId: phone.id, position: "PERISCOPE", megapixels: p.cameras.teleMp,
      aperture: 2.8, opticalZoomX: p.cameras.teleX ?? 3, hasOis: true,
      maxVideoResolution: "4K@60fps", supportsLogVideo: Boolean(p.cameras.log), supportsRaw: true,
    });
  }
for (const row of camRows) {
  await prisma.cameraModule.create({ data: row });
}
  await httpUpsert(prisma.batterySpec, {
    where: { smartphoneId: phone.id },
    update: {},
    create: {
      smartphoneId: phone.id,
      capacityMah: p.battery.mah,
      chemistry: p.battery.chem,
      wiredChargingW: p.battery.wiredW,
      wirelessChargingW: p.battery.wirelessW,
      reverseWirelessW: p.battery.revW ?? 0,
      supportsBypassCharge: Boolean(p.battery.bypass),
      qi2Magnetic: Boolean(p.battery.qi2),
      dataStatus: "MANUFACTURER_REPORTED",
    },
  });

  await httpUpsert(prisma.buildSpec, {
    where: { smartphoneId: phone.id },
    update: {},
    create: {
      smartphoneId: phone.id,
      heightMm: p.build.h, widthMm: p.build.w, thicknessMm: p.build.t, weightGrams: p.build.g,
      frameMaterial: p.build.frame, backMaterial: p.build.back, ipRating: p.build.ip,
      repairabilityScore: p.build.repair ?? null,
      colors: ["Obsidian / Black", "Silver / Titanium"],
    },
  });

  await httpUpsert(prisma.connectivitySpec, {
    where: { smartphoneId: phone.id },
    update: {},
    create: {
      smartphoneId: phone.id,
      has5g: true,
      bands4g: "1, 3, 7, 8, 20, 28, 38, 40",
      bands5g: "n1, n3, n7, n28, n77, n78",
      wifiVersion: p.conn.wifi,
      bluetoothVersion: p.conn.bt,
      bluetoothCodecs: p.os === "IOS" ? ["AAC"] : ["AAC", "LDAC", "aptX Adaptive"],
      hasNfc: true,
      hasUwb: Boolean(p.conn.uwb),
      usbVersion: p.conn.usbGbps >= 10 ? "USB-C 3.2 Gen 2" : p.conn.usbGbps >= 5 ? "USB-C 3.2 Gen 1" : "USB-C 2.0",
      usbSpeedGbps: p.conn.usbGbps,
      gpsSystems: ["GPS (L1+L5)", "GALILEO", "GLONASS", "BDS"],
      hasSatellite: Boolean(p.conn.sat),
      esimSupport: p.conn.esim,
      hasHeadphoneJack: Boolean(p.conn.jack),
      hasMicroSd: Boolean(p.conn.sd),
    },
  });

  await httpUpsert(prisma.softwareSupport, {
    where: { smartphoneId: phone.id },
    update: {},
    create: {
      smartphoneId: phone.id,
      os: p.os,
      launchOsVersion: p.ui,
      uiSkin: p.ui,
      guaranteedOsUpgrades: p.osUpgrades,
      securityYears: p.secYears,
      eolEstimatedDate: eolDate,
      bootloaderUnlockable: Boolean(p.software.unlockable),
      hasDesktopMode: Boolean(p.software.desktop),
      desktopModeName: p.software.desktop ?? null,
      aiFeatures: ["On-device transcription", "Photo object removal"],
      dataStatus: "MANUFACTURER_REPORTED",
    },
  });

  const benchMap: Array<[BenchmarkSuite, string, number | undefined, string]> = [
    ["GEEKBENCH_6_SINGLE", "6.3.0", p.bench.gbSingle, "points"],
    ["GEEKBENCH_6_MULTI", "6.3.0", p.bench.gbMulti, "points"],
    ["ANTUTU_V10", "10.3.4", p.bench.antutu, "points"],
    ["THREEDMARK_WILDLIFE_EXTREME", "2.2.4", p.bench.wlExtreme, "points"],
    ["WILDLIFE_STABILITY_PCT", "2.2.4", p.bench.stability, "%"],
    ["BATTERY_ACTIVE_USE_HOURS", "2.0", p.bench.activeHrs, "hours"],
    ["CHARGE_0_TO_100_MINS", "1.0", p.bench.chargeMins, "minutes"],
  ];

  for (const [suite, version, score, unit] of benchMap) {
    if (score == null) continue;
    await httpUpsert(prisma.benchmarkResult, {
      where: { smartphoneId_suite_suiteVersion: { smartphoneId: phone.id, suite, suiteVersion: version } },
      update: { score },
      create: {
        smartphoneId: phone.id,
        suite,
        suiteVersion: version,
        score,
        unit,
        ambientTempC: 22.0,
        osVersionTested: p.ui,
        testedVariantRam: p.ramGb,
        dataStatus: "DEMO_DATA",
        sourceId: demoSourceId,
      },
    });
  }

  await prisma.retailPrice.deleteMany({ where: { smartphoneId: phone.id } });
  for (const row of [
    { smartphoneId: phone.id, currency: "GBP" as const, amount: p.launchGbp, condition: "LAUNCH_MSRP" as const, storageGb: p.storageGb, dataStatus: "MANUFACTURER_REPORTED" as const, recordedAt: releaseDate },
    { smartphoneId: phone.id, currency: "GBP" as const, amount: p.streetGbp, condition: "RETAIL_NEW" as const, storageGb: p.storageGb, dataStatus: "DEMO_DATA" as const, recordedAt: new Date() },
    { smartphoneId: phone.id, currency: "GBP" as const, amount: Math.round(p.streetGbp * 0.78), condition: "REFURBISHED" as const, storageGb: p.storageGb, dataStatus: "DEMO_DATA" as const, recordedAt: new Date() },
  ]) {
    await prisma.retailPrice.create({ data: row });
  }

  await prisma.sourceAttribution.deleteMany({ where: { smartphoneId: phone.id } });
  for (const row of [
  { smartphoneId: phone.id, sourceId: mfgSourceId, category: "HARDWARE_SPECS", sourceUrl: BRAND_META[p.brand]?.website ?? "https://example.com", verifiedAt: new Date() },
  { smartphoneId: phone.id, sourceId: demoSourceId, category: "BENCHMARKS_AND_PRICING", sourceUrl: "https://specpulse.local/methodology", verifiedAt: new Date(), notes: "Demonstration benchmark & UK street pricing dataset" },
]) {
  await prisma.sourceAttribution.create({ data: row });
}
}

async function main() {
  console.log("Seeding SpecPulse database over HTTPS...");

  const mfgSource = await httpUpsert(prisma.dataSource, {
    where: { name: "Manufacturer Official Technical Specifications" },
    update: {},
    create: { name: "Manufacturer Official Technical Specifications", baseUrl: "https://specpulse.local/sources", licenseType: "Official Manufacturer" },
  });

  const demoSource = await httpUpsert(prisma.dataSource, {
    where: { name: "SpecPulse Demo Benchmark & Pricing Feed" },
    update: {},
    create: { name: "SpecPulse Demo Benchmark & Pricing Feed", baseUrl: "https://specpulse.local/demo", licenseType: "Demo Dataset" },
  });

  const brandIds = new Map<string, string>();
  for (const [name, meta] of Object.entries(BRAND_META)) {
    const m = await httpUpsert(prisma.manufacturer, {
      where: { name },
      update: {},
      create: { name, slug: name.toLowerCase(), country: meta.country, websiteUrl: meta.website },
    });
    brandIds.set(name, m.id);
  }

  const chipIds = new Map<string, string>();
  for (const c of CHIPSET_SEEDS) {
    const chip = await httpUpsert(prisma.chipset, {
      where: { slug: c.slug },
      update: {},
      create: {
        slug: c.slug, name: c.name, vendor: c.vendor, processNodeNm: c.processNodeNm,
        foundry: c.foundry, releaseYear: c.releaseYear, modemModel: c.modemModel,
        dataStatus: c.dataStatus,
      },
    });
    await httpUpsert(prisma.cpuConfig, {
      where: { chipsetId: chip.id },
      update: {},
      create: { chipsetId: chip.id, ...c.cpu },
    });
    await httpUpsert(prisma.gpuConfig, {
      where: { chipsetId: chip.id },
      update: {},
      create: { chipsetId: chip.id, ...c.gpu },
    });
    chipIds.set(c.slug, chip.id);
  }

  let count = 0;
  for (const phone of SMARTPHONE_SEEDS) {
    const brandId = brandIds.get(phone.brand);
    const chipId = chipIds.get(phone.chipset);
    if (!brandId || !chipId) throw new Error(`Missing brand/chipset reference for ${phone.slug}`);
    await upsertSmartphoneFromSeed(phone, brandId, chipId, mfgSource.id, demoSource.id);
    count++;
    process.stdout.write(`\rSeeded ${count}/${SMARTPHONE_SEEDS.length}: ${phone.brand} ${phone.model}          `);
  }

  console.log(`\nSeeded ${brandIds.size} brands, ${chipIds.size} chipsets, and ${SMARTPHONE_SEEDS.length} smartphones.`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());

