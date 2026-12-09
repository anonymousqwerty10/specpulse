import { z } from "zod";

export const ScoreWeightsSchema = z.object({
  cpu: z.number().min(0).max(100),
  gpu: z.number().min(0).max(100),
  gaming: z.number().min(0).max(100),
  display: z.number().min(0).max(100),
  camera: z.number().min(0).max(100),
  batteryLife: z.number().min(0).max(100),
  charging: z.number().min(0).max(100),
  buildQuality: z.number().min(0).max(100),
  connectivity: z.number().min(0).max(100),
  software: z.number().min(0).max(100),
  longevity: z.number().min(0).max(100),
  valueForMoney: z.number().min(0).max(100),
});

export type ScoreWeights = z.infer<typeof ScoreWeightsSchema>;
export type ScoreCategory = keyof ScoreWeights;

export const DEFAULT_WEIGHTS: ScoreWeights = {
  cpu: 10,
  gpu: 8,
  gaming: 7,
  display: 12,
  camera: 14,
  batteryLife: 12,
  charging: 6,
  buildQuality: 7,
  connectivity: 5,
  software: 7,
  longevity: 6,
  valueForMoney: 6,
};

export const WEIGHT_PRESETS: Record<string, { label: string; weights: ScoreWeights }> = {
  balanced: { label: "Balanced Everyday", weights: DEFAULT_WEIGHTS },
  gamer: {
    label: "Mobile Gamer",
    weights: {
      cpu: 14, gpu: 18, gaming: 20, display: 14, camera: 3, batteryLife: 10,
      charging: 8, buildQuality: 4, connectivity: 4, software: 2, longevity: 1, valueForMoney: 2,
    },
  },
  photographer: {
    label: "Photography & Video",
    weights: {
      cpu: 7, gpu: 5, gaming: 2, display: 14, camera: 32, batteryLife: 10,
      charging: 5, buildQuality: 7, connectivity: 5, software: 5, longevity: 5, valueForMoney: 3,
    },
  },
  batteryLongevity: {
    label: "Battery & Long-Term",
    weights: {
      cpu: 6, gpu: 4, gaming: 2, display: 8, camera: 8, batteryLife: 24,
      charging: 10, buildQuality: 8, connectivity: 4, software: 8, longevity: 12, valueForMoney: 6,
    },
  },
  valueHunter: {
    label: "Best Value",
    weights: {
      cpu: 8, gpu: 6, gaming: 5, display: 10, camera: 10, batteryLife: 12,
      charging: 6, buildQuality: 5, connectivity: 4, software: 6, longevity: 6, valueForMoney: 22,
    },
  },
};

export interface ScoringInput {
  releaseDate: Date;
  currentPriceGbp: number | null;
  ramGb: number;
  storageType: string;
  benchmarks: {
    geekbenchSingle?: number | null;
    geekbenchMulti?: number | null;
    antutuV10?: number | null;
    threeDMarkWildLifeExtreme?: number | null;
    thermalStabilityPct?: number | null;
    batteryActiveHours?: number | null;
    chargeFullMins?: number | null;
    charge30MinPct?: number | null;
  };
  display?: {
    ppi: number;
    refreshRateHz: number;
    isLtpo: boolean;
    hbmNits?: number | null;
    peakHdrNits?: number | null;
    pwmDimmingHz?: number | null;
    hdrStandards: string[];
    panelType: string;
  } | null;
  cameras: Array<{
    position: string;
    megapixels: number;
    aperture: number;
    opticalZoomX?: number | null;
    hasOis: boolean;
    supportsRaw: boolean;
    supportsLogVideo: boolean;
    sensorAreaMm2?: number | null;
  }>;
  battery?: {
    capacityMah: number;
    wiredChargingW: number;
    wirelessChargingW: number;
    reverseWirelessW: number;
    supportsBypassCharge: boolean;
    qi2Magnetic: boolean;
  } | null;
  build?: {
    frameMaterial: string;
    ipRating?: string | null;
    protectionGlass?: string;
    repairabilityScore?: number | null;
  } | null;
  connectivity?: {
    has5g: boolean;
    wifiVersion: string;
    bluetoothVersion: string;
    hasUwb: boolean;
    usbSpeedGbps: number;
    hasSatellite: boolean;
    esimSupport: boolean;
  } | null;
  software?: {
    guaranteedOsUpgrades: number;
    securityYears: number;
    eolEstimatedDate: Date;
    bootloaderUnlockable: boolean;
    hasDesktopMode: boolean;
  } | null;
}

export interface CategoryScoreDetail {
  score: number | null;          // 0-100 or null when data is insufficient
  confidence: "HIGH" | "MEDIUM" | "LOW" | "INSUFFICIENT";
  drivers: string[];             // Human-readable explanation of what produced the score
}

export interface SmartphoneScorecard {
  overallScore: number | null;
  dataCompletenessPct: number;
  categories: Record<ScoreCategory, CategoryScoreDetail>;
  appliedWeights: Record<ScoreCategory, number>; // Normalized to 100% across available categories
}

// Reference ceilings calibrated to 2026 flagship benchmarks (clamped at 100)
const BENCHMARK_CEILINGS = {
  GEEKBENCH_SINGLE: 3600,
  GEEKBENCH_MULTI: 11200,
  ANTUTU_V10: 3000000,
  WILDLIFE_EXTREME: 6800,
  BATTERY_ACTIVE_HOURS: 18.5,
  HBM_NITS: 2200,
};

function clamp(val: number, min = 0, max = 100): number {
  return Math.round(Math.max(min, Math.min(max, val)) * 10) / 10;
}

function norm(value: number, min: number, max: number): number {
  if (max === min) return 0;
  return Math.max(0, Math.min(1, (value - min) / (max - min)));
}

export function calculateSmartphoneScore(
  input: ScoringInput,
  customWeights: ScoreWeights = DEFAULT_WEIGHTS
): SmartphoneScorecard {
  const weights = ScoreWeightsSchema.parse(customWeights);
  const b = input.benchmarks;

  // 1. CPU Performance
  const cpu = ((): CategoryScoreDetail => {
    const drivers: string[] = [];
    if (!b.geekbenchSingle && !b.geekbenchMulti) {
      return { score: null, confidence: "INSUFFICIENT", drivers: ["No verified Geekbench 6 CPU results"] };
    }
    const parts: number[] = [];
    if (b.geekbenchSingle) {
      parts.push(norm(b.geekbenchSingle, 600, BENCHMARK_CEILINGS.GEEKBENCH_SINGLE) * 100);
      drivers.push(`Geekbench 6 Single-Core: ${b.geekbenchSingle}`);
    }
    if (b.geekbenchMulti) {
      parts.push(norm(b.geekbenchMulti, 1800, BENCHMARK_CEILINGS.GEEKBENCH_MULTI) * 100);
      drivers.push(`Geekbench 6 Multi-Core: ${b.geekbenchMulti}`);
    }
    const avg = parts.reduce((a, c) => a + c, 0) / parts.length;
    return {
      score: clamp(avg),
      confidence: parts.length === 2 ? "HIGH" : "MEDIUM",
      drivers,
    };
  })();

  // 2. GPU Performance
  const gpu = ((): CategoryScoreDetail => {
    const drivers: string[] = [];
    if (!b.threeDMarkWildLifeExtreme && !b.antutuV10) {
      return { score: null, confidence: "INSUFFICIENT", drivers: ["No verified 3DMark or AnTuTu GPU metrics"] };
    }
    let score = 0;
    let weightSum = 0;
    if (b.threeDMarkWildLifeExtreme) {
      score += norm(b.threeDMarkWildLifeExtreme, 600, BENCHMARK_CEILINGS.WILDLIFE_EXTREME) * 100 * 0.75;
      weightSum += 0.75;
      drivers.push(`3DMark Wild Life Extreme: ${b.threeDMarkWildLifeExtreme}`);
    }
    if (b.antutuV10) {
      score += norm(b.antutuV10, 400000, BENCHMARK_CEILINGS.ANTUTU_V10) * 100 * 0.25;
      weightSum += 0.25;
      drivers.push(`AnTuTu v10 composite: ${b.antutuV10.toLocaleString()}`);
    }
    return {
      score: clamp(score / weightSum),
      confidence: b.threeDMarkWildLifeExtreme ? "HIGH" : "MEDIUM",
      drivers,
    };
  })();

  // 3. Gaming (GPU + Sustained Thermal Stability + High Refresh + Bypass Charging)
  const gaming = ((): CategoryScoreDetail => {
    if (gpu.score === null) {
      return { score: null, confidence: "INSUFFICIENT", drivers: ["Requires GPU benchmark baseline"] };
    }
    const drivers: string[] = [`GPU Baseline: ${gpu.score}/100`];
    let total = gpu.score * 0.55;
    let denom = 0.55;

    if (b.thermalStabilityPct != null) {
      total += norm(b.thermalStabilityPct, 45, 95) * 100 * 0.25;
      denom += 0.25;
      drivers.push(`Sustained stability: ${b.thermalStabilityPct}%`);
    }
    if (input.display) {
      const hzScore = norm(input.display.refreshRateHz, 60, 144) * 100;
      total += hzScore * 0.12;
      denom += 0.12;
      drivers.push(`${input.display.refreshRateHz}Hz display`);
    }
    const bonus = (input.battery?.supportsBypassCharge ? 5 : 0) + (input.ramGb >= 12 ? 3 : 0);
    if (input.battery?.supportsBypassCharge) drivers.push("Battery bypass charging supported");

    return {
      score: clamp(total / denom + bonus),
      confidence: b.thermalStabilityPct != null ? "HIGH" : "MEDIUM",
      drivers,
    };
  })();

  // 4. Display
  const display = ((): CategoryScoreDetail => {
    const d = input.display;
    if (!d) return { score: null, confidence: "INSUFFICIENT", drivers: ["Missing display specifications"] };
    const drivers: string[] = [];
    let pts = 0;

    // Panel & LTPO (25 pts)
    const isOled = /oled|amoled/i.test(d.panelType);
    pts += isOled ? 17 : 8;
    pts += d.isLtpo ? 8 : 0;
    drivers.push(`${d.panelType}${d.isLtpo ? " (LTPO)" : ""}`);

    // Refresh Rate (15 pts)
    pts += norm(d.refreshRateHz, 60, 120) * 15;
    drivers.push(`${d.refreshRateHz}Hz refresh rate`);

    // Sharpness PPI (15 pts)
    pts += norm(d.ppi, 320, 510) * 15;

    // Real-world brightness HBM (25 pts)
    if (d.hbmNits) {
      pts += norm(d.hbmNits, 600, BENCHMARK_CEILINGS.HBM_NITS) * 25;
      drivers.push(`${d.hbmNits} nits HBM`);
    } else if (d.peakHdrNits) {
      pts += norm(d.peakHdrNits, 1000, 4500) * 18;
      drivers.push(`${d.peakHdrNits} nits peak HDR (HBM unverified)`);
    }

    // HDR + Eye comfort PWM (20 pts)
    pts += Math.min(10, d.hdrStandards.length * 5);
    if (d.pwmDimmingHz) {
      pts += d.pwmDimmingHz >= 1920 ? 10 : d.pwmDimmingHz >= 480 ? 6 : 3;
      drivers.push(`${d.pwmDimmingHz}Hz PWM dimming`);
    } else {
      pts += 5; // Neutral baseline when PWM is undisclosed
    }

    return {
      score: clamp(pts),
      confidence: d.hbmNits ? "HIGH" : "MEDIUM",
      drivers,
    };
  })();

  // 5. Camera Hardware Capability
  const camera = ((): CategoryScoreDetail => {
    if (!input.cameras.length) {
      return { score: null, confidence: "INSUFFICIENT", drivers: ["No camera module specs available"] };
    }
    const drivers: string[] = [];
    const main = input.cameras.find((c) => c.position === "MAIN");
    const tele = input.cameras.find((c) => c.position === "TELEPHOTO" || c.position === "PERISCOPE");
    const uw = input.cameras.find((c) => c.position === "ULTRAWIDE");
    let pts = 0;

    if (main) {
      // Sensor physical area (max 35 pts — 1-inch type is ~116mm²)
      const areaPts = main.sensorAreaMm2 ? norm(main.sensorAreaMm2, 25, 116) * 35 : 18;
      const oisPts = main.hasOis ? 10 : 0;
      const aperturePts = norm(2.2 - main.aperture, 0, 0.8) * 10;
      pts += areaPts + oisPts + aperturePts;
      drivers.push(`Main: ${main.megapixels}MP f/${main.aperture}${main.hasOis ? " OIS" : ""}`);
    }
    if (tele) {
      pts += 12 + norm(tele.opticalZoomX ?? 2, 2, 5) * 10 + (tele.hasOis ? 5 : 0);
      drivers.push(`Optical zoom: ${tele.opticalZoomX ?? 2}x`);
    }
    if (uw) {
      pts += 6 + norm(uw.megapixels, 8, 50) * 6;
      drivers.push(`Ultrawide: ${uw.megapixels}MP`);
    }
    if (main?.supportsRaw) pts += 3;
    if (main?.supportsLogVideo) {
      pts += 3;
      drivers.push("Pro Log video recording");
    }

    return {
      score: clamp(pts),
      confidence: main?.sensorAreaMm2 ? "HIGH" : "MEDIUM",
      drivers,
    };
  })();

  // 6. Battery Life (Prioritises real-world active endurance over raw mAh)
  const batteryLife = ((): CategoryScoreDetail => {
    const drivers: string[] = [];
    if (b.batteryActiveHours) {
      const score = norm(b.batteryActiveHours, 7, BENCHMARK_CEILINGS.BATTERY_ACTIVE_HOURS) * 100;
      drivers.push(`Measured active use: ${b.batteryActiveHours}h`);
      if (input.battery) drivers.push(`Capacity: ${input.battery.capacityMah} mAh`);
      return { score: clamp(score), confidence: "HIGH", drivers };
    }
    if (input.battery) {
      // Fallback clearly flagged as LOW confidence when only mAh is known
      const estScore = norm(input.battery.capacityMah, 3200, 6200) * 85;
      drivers.push(`Capacity only (${input.battery.capacityMah} mAh) — active test pending`);
      return { score: clamp(estScore), confidence: "LOW", drivers };
    }
    return { score: null, confidence: "INSUFFICIENT", drivers: ["No battery data"] };
  })();

  // 7. Charging
  const charging = ((): CategoryScoreDetail => {
    const bat = input.battery;
    if (!bat) return { score: null, confidence: "INSUFFICIENT", drivers: ["No charging specs"] };
    const drivers: string[] = [];
    let pts = 0;

    if (b.chargeFullMins) {
      pts += norm(120 - b.chargeFullMins, 0, 95) * 50;
      drivers.push(`0–100% in ${b.chargeFullMins} mins`);
    } else {
      pts += norm(bat.wiredChargingW, 18, 120) * 45;
    }
    pts += norm(bat.wiredChargingW, 15, 100) * 20;
    drivers.push(`${bat.wiredChargingW}W wired`);

    if (bat.wirelessChargingW > 0) {
      pts += 12 + norm(bat.wirelessChargingW, 10, 50) * 10;
      drivers.push(`${bat.wirelessChargingW}W wireless`);
    }
    if (bat.qi2Magnetic) pts += 4;
    if (bat.reverseWirelessW > 0) pts += 4;

    return {
      score: clamp(pts),
      confidence: b.chargeFullMins ? "HIGH" : "MEDIUM",
      drivers,
    };
  })();

  // 8. Build Quality
  const buildQuality = ((): CategoryScoreDetail => {
    const bl = input.build;
    if (!bl) return { score: null, confidence: "INSUFFICIENT", drivers: ["No build specs"] };
    const drivers: string[] = [];
    let pts = 20;

    if (/titanium/i.test(bl.frameMaterial)) { pts += 30; drivers.push("Titanium frame"); }
    else if (/aluminum|aluminium|steel/i.test(bl.frameMaterial)) { pts += 24; drivers.push("Metal frame"); }
    else { pts += 12; drivers.push("Polymer frame"); }

    if (bl.ipRating === "IP69" || bl.ipRating === "IP68/IP69") { pts += 30; drivers.push(bl.ipRating); }
    else if (bl.ipRating === "IP68") { pts += 26; drivers.push("IP68 water/dust resistance"); }
    else if (bl.ipRating === "IP67") { pts += 20; drivers.push("IP67 rating"); }
    else if (bl.ipRating) { pts += 10; drivers.push(bl.ipRating); }

    if (bl.repairabilityScore) {
      pts += norm(bl.repairabilityScore, 1, 10) * 20;
      drivers.push(`Repairability: ${bl.repairabilityScore}/10`);
    } else {
      pts += 10;
    }

    return { score: clamp(pts), confidence: bl.repairabilityScore ? "HIGH" : "MEDIUM", drivers };
  })();

  // 9. Connectivity
  const connectivity = ((): CategoryScoreDetail => {
    const c = input.connectivity;
    if (!c) return { score: null, confidence: "INSUFFICIENT", drivers: ["No connectivity specs"] };
    const drivers: string[] = [];
    let pts = c.has5g ? 20 : 5;

    if (/7/.test(c.wifiVersion)) { pts += 22; drivers.push("Wi-Fi 7"); }
    else if (/6E/i.test(c.wifiVersion)) { pts += 18; drivers.push("Wi-Fi 6E"); }
    else { pts += 12; drivers.push(c.wifiVersion); }

    pts += c.usbSpeedGbps >= 10 ? 22 : c.usbSpeedGbps >= 5 ? 16 : 6;
    drivers.push(`USB ${c.usbSpeedGbps} Gbps`);

    if (c.hasUwb) { pts += 12; drivers.push("Ultra Wideband (UWB)"); }
    if (c.hasSatellite) { pts += 12; drivers.push("Satellite connectivity"); }
    if (c.esimSupport) pts += 12;

    return { score: clamp(pts), confidence: "HIGH", drivers };
  })();

  // 10. Software
  const software = ((): CategoryScoreDetail => {
    const s = input.software;
    if (!s) return { score: null, confidence: "INSUFFICIENT", drivers: ["No software specs"] };
    const drivers: string[] = [`${s.guaranteedOsUpgrades} OS upgrades`, `${s.securityYears} yrs security`];
    let pts = 35;
    pts += norm(s.guaranteedOsUpgrades, 2, 7) * 35;
    if (s.hasDesktopMode) { pts += 15; drivers.push("Desktop mode supported"); }
    if (s.bootloaderUnlockable) { pts += 15; drivers.push("Unlockable bootloader"); }
    return { score: clamp(pts), confidence: "HIGH", drivers };
  })();

  // 11. Longevity (Remaining support lifespan + storage speed + RAM headroom)
  const longevity = ((): CategoryScoreDetail => {
    const s = input.software;
    if (!s) return { score: null, confidence: "INSUFFICIENT", drivers: ["Missing EOL support dates"] };
    const now = new Date();
    const yearsRemaining = Math.max(
      0,
      (s.eolEstimatedDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24 * 365.25)
    );
    const drivers: string[] = [`~${yearsRemaining.toFixed(1)} yrs support remaining`, `${input.ramGb}GB RAM (${input.storageType})`];
    let pts = norm(yearsRemaining, 1, 7) * 65;
    pts += norm(input.ramGb, 6, 16) * 20;
    pts += /UFS 4|NVMe/i.test(input.storageType) ? 15 : 8;
    return { score: clamp(pts), confidence: "HIGH", drivers };
  })();

  // Assemble preliminary hardware/software composite to evaluate Value for Money
  const preliminaryScores = [cpu.score, gpu.score, display.score, camera.score, batteryLife.score, longevity.score]
    .filter((v): v is number => v !== null);

  // 12. Value for Money (Merit relative to Current GBP Street Price)
  const valueForMoney = ((): CategoryScoreDetail => {
    if (!input.currentPriceGbp || preliminaryScores.length < 3) {
      return { score: null, confidence: "INSUFFICIENT", drivers: ["Requires verified retail price and core metrics"] };
    }
    const qualityMean = preliminaryScores.reduce((a, c) => a + c, 0) / preliminaryScores.length;
    // Expected quality curve by GBP price (£200 -> 52pts expected, £600 -> 74pts, £1100 -> 88pts)
    const expectedQuality = 36 + 18 * Math.log2(Math.max(150, input.currentPriceGbp) / 100);
    const surplus = qualityMean - expectedQuality;
    const score = clamp(72 + surplus * 2.1);

    return {
      score,
      confidence: "HIGH",
      drivers: [
        `Current street price: £${input.currentPriceGbp}`,
        `Core merit (${qualityMean.toFixed(1)}) vs price-tier baseline (${expectedQuality.toFixed(1)})`,
      ],
    };
  })();

  const categories: Record<ScoreCategory, CategoryScoreDetail> = {
    cpu, gpu, gaming, display, camera, batteryLife,
    charging, buildQuality, connectivity, software, longevity, valueForMoney,
  };

  // Dynamic Weight Re-Normalization across available (non-null) categories
  const keys = Object.keys(categories) as ScoreCategory[];
  const availableKeys = keys.filter((k) => categories[k].score !== null);
  const dataCompletenessPct = Math.round((availableKeys.length / keys.length) * 100);

  const rawWeightSum = availableKeys.reduce((sum, k) => sum + weights[k], 0);
  const appliedWeights = {} as Record<ScoreCategory, number>;

  let overallScore: number | null = null;
  if (rawWeightSum > 0 && availableKeys.length >= 4) {
    let weightedSum = 0;
    for (const k of keys) {
      if (categories[k].score !== null) {
        const normalizedW = (weights[k] / rawWeightSum) * 100;
        appliedWeights[k] = Math.round(normalizedW * 10) / 10;
        weightedSum += (categories[k].score as number) * (weights[k] / rawWeightSum);
      } else {
        appliedWeights[k] = 0;
      }
    }
    overallScore = clamp(weightedSum);
  } else {
    for (const k of keys) appliedWeights[k] = 0;
  }

  return { overallScore, dataCompletenessPct, categories, appliedWeights };
}

