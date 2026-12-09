// src/app/compare/[...slugs]/page.tsx
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { FULL_PHONE_INCLUDE, toScoringInput } from "@/lib/scoring/mapper";
import { ComparisonWorkspace, SerializedComparisonPhone } from "@/components/compare/ComparisonWorkspace";

export default async function ComparePage({ params }: { params: Promise<{ slugs: string[] }> }) {
  const { slugs } = await params;
  const uniqueSlugs = Array.from(new Set(slugs)).slice(0, 4);
  if (uniqueSlugs.length < 2) notFound();

  const [rows, allPhoneOptions] = await Promise.all([
    prisma.smartphone.findMany({ where: { slug: { in: uniqueSlugs } }, include: FULL_PHONE_INCLUDE }),
    prisma.smartphone.findMany({ select: { slug: true, fullName: true }, orderBy: { fullName: "asc" } }),
  ]);

  const ordered = uniqueSlugs
    .map((s) => rows.find((r) => r.slug === s))
    .filter((r): r is NonNullable<typeof r> => Boolean(r));

  if (ordered.length < 2) notFound();

  const serialized: SerializedComparisonPhone[] = ordered.map((p) => {
    const mainCam = p.cameras.find((c) => c.position === "MAIN");
    const teleCam = p.cameras.find((c) => c.position === "PERISCOPE" || c.position === "TELEPHOTO");
    const scoringInput = toScoringInput(p);

    return {
      id: p.id,
      slug: p.slug,
      fullName: p.fullName,
      brand: p.manufacturer.name,
      releaseDateIso: p.releaseDate.toISOString(),
      currentPriceGbp: p.currentPriceGbp,
      launchPriceGbp: p.launchPriceGbp,
      chipsetName: p.chipset.name,
      processNodeNm: p.chipset.processNodeNm,
      cpuLayout: p.chipset.cpu?.clusterLayout ?? "Undisclosed",
      gpuName: p.chipset.gpu?.name ?? "Undisclosed",
      ramLabel: `${p.baseRamGb}GB ${p.ramType}`,
      storageLabel: `${p.baseStorageGb}GB ${p.storageType}`,
      displaySummary: p.display ? `${p.display.sizeInches}" ${p.display.panelType}, ${p.display.refreshRateHz}Hz (${p.display.ppi} ppi)` : "Unavailable",
      brightnessLabel: p.display ? `${p.display.hbmNits ?? "—"} nits HBM / ${p.display.peakHdrNits ?? "—"} nits Peak` : "Unavailable",
      pwmLabel: p.display?.pwmDimmingHz ? `${p.display.pwmDimmingHz} Hz` : "Undisclosed",
      cameraMain: mainCam ? `${mainCam.megapixels}MP f/${mainCam.aperture}${mainCam.hasOis ? " OIS" : ""}` : "Unavailable",
      cameraZoom: teleCam ? `${teleCam.megapixels}MP ${teleCam.opticalZoomX}x optical` : "No dedicated telephoto",
      batteryLabel: p.battery ? `${p.battery.capacityMah} mAh (${p.battery.chemistry})` : "Unavailable",
      chargingLabel: p.battery ? `${p.battery.wiredChargingW}W wired / ${p.battery.wirelessChargingW}W wireless` : "Unavailable",
      connectivityLabel: p.connectivity ? `${p.connectivity.wifiVersion}, BT ${p.connectivity.bluetoothVersion}${p.connectivity.hasUwb ? ", UWB" : ""}${p.connectivity.hasSatellite ? ", Satellite" : ""}` : "Unavailable",
      usbLabel: p.connectivity ? `${p.connectivity.usbVersion} (${p.connectivity.usbSpeedGbps} Gbps)` : "Unavailable",
      buildLabel: p.build ? `${p.build.frameMaterial}, ${p.build.ipRating ?? "No IP"}` : "Unavailable",
      softwareLabel: p.software ? `${p.software.uiSkin} (${p.software.guaranteedOsUpgrades} OS / ${p.software.securityYears} yr sec)` : "Unavailable",
      dimensions: {
        heightMm: p.build?.heightMm ?? 160,
        widthMm: p.build?.widthMm ?? 75,
        thicknessMm: p.build?.thicknessMm ?? 8.2,
        weightGrams: p.build?.weightGrams ?? 200,
      },
      benchmarks: Object.fromEntries(p.benchmarks.map((b) => [b.suite, { score: b.score, version: b.suiteVersion, unit: b.unit }])),
      scoringInput: {
        ...scoringInput,
        releaseDateIso: p.releaseDate.toISOString(),
        softwareEolIso: p.software?.eolEstimatedDate.toISOString(),
      },
    };
  });

  return <ComparisonWorkspace phones={serialized} allPhoneOptions={allPhoneOptions} />;
}

