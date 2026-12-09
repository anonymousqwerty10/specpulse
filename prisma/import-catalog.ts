import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { PrismaClient } from "@prisma/client";
import { upsertSmartphoneFromSeed } from "./seed";
import type { CompactPhoneSeed } from "./data/smartphones";

const prisma = new PrismaClient();

const BulkImportSchema = z.array(
  z.object({
    slug: z.string().min(3),
    brand: z.string().min(2),
    model: z.string().min(1),
    tier: z.enum(["BUDGET", "MID_RANGE", "FLAGSHIP", "FOLDABLE"]),
    release: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    chipset: z.string().min(2),
    os: z.enum(["IOS", "ANDROID", "HARMONYOS"]),
    ui: z.string(),
    osUpgrades: z.number().int().min(0).max(10),
    secYears: z.number().int().min(0).max(10),
    ramGb: z.number().int().min(2),
    ramType: z.string(),
    storageGb: z.number().int().min(32),
    storageType: z.string(),
    launchGbp: z.number().int().positive(),
    streetGbp: z.number().int().positive(),
    display: z.object({
      size: z.number(), panel: z.string(), w: z.number().int(), h: z.number().int(),
      ppi: z.number().int(), hz: z.number().int(), ltpo: z.boolean(),
      hbm: z.number().int().optional(), peak: z.number().int(), pwm: z.number().int().optional(), glass: z.string(),
    }),
    cameras: z.object({
      mainMp: z.number(), mainF: z.number(), mainAreaMm2: z.number().optional(), ois: z.boolean(),
      uwMp: z.number().optional(), teleMp: z.number().optional(), teleX: z.number().optional(),
      frontMp: z.number(), log: z.boolean().optional(),
    }),
    battery: z.object({
      mah: z.number().int(), chem: z.string(), wiredW: z.number().int(), wirelessW: z.number().int(),
      revW: z.number().optional(), bypass: z.boolean().optional(), qi2: z.boolean().optional(),
    }),
    build: z.object({
      h: z.number(), w: z.number(), t: z.number(), g: z.number(),
      frame: z.string(), back: z.string(), ip: z.string(), repair: z.number().optional(),
    }),
    conn: z.object({
      wifi: z.string(), bt: z.string(), usbGbps: z.number(),
      uwb: z.boolean().optional(), sat: z.boolean().optional(), esim: z.boolean(),
      jack: z.boolean().optional(), sd: z.boolean().optional(),
    }),
    software: z.object({ unlockable: z.boolean().optional(), desktop: z.string().optional() }),
    bench: z.object({
      gbSingle: z.number().optional(), gbMulti: z.number().optional(), antutu: z.number().optional(),
      wlExtreme: z.number().optional(), stability: z.number().optional(),
      activeHrs: z.number().optional(), chargeMins: z.number().optional(),
    }),
  })
);

async function run() {
  const fileArg = process.argv[2];
  if (!fileArg) {
    console.error("Usage: npx tsx prisma/import-catalog.ts <path-to-json>");
    process.exit(1);
  }
  const raw = JSON.parse(fs.readFileSync(path.resolve(fileArg), "utf-8"));
  const validated = BulkImportSchema.parse(raw) as CompactPhoneSeed[];

  const source = await prisma.dataSource.upsert({
    where: { name: "Bulk Catalog Import" },
    update: {},
    create: { name: "Bulk Catalog Import", baseUrl: "https://specpulse.local/import", licenseType: "Verified External Feed" },
  });

  let imported = 0;
  for (const item of validated) {
    const brand = await prisma.manufacturer.upsert({
      where: { name: item.brand },
      update: {},
      create: { name: item.brand, slug: item.brand.toLowerCase().replace(/\s+/g, "-"), country: "Global" },
    });
    const chipset = await prisma.chipset.findUnique({ where: { slug: item.chipset } });
    if (!chipset) {
      console.warn(`Skipping ${item.slug}: unknown chipset slug "${item.chipset}". Add chipset first.`);
      continue;
    }
    await upsertSmartphoneFromSeed(item, brand.id, chipset.id, source.id, source.id);
    imported++;
  }

  console.log(`Bulk import complete: ${imported}/${validated.length} smartphones ingested.`);
}

run().finally(() => prisma.$disconnect());

