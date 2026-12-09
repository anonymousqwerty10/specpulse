import { describe, it, expect } from "vitest";
import { calculateSmartphoneScore, DEFAULT_WEIGHTS, WEIGHT_PRESETS, ScoringInput } from "../lib/scoring/engine";
import { generateComparisonVerdict } from "../lib/scoring/verdict";

const FLAGSHIP_INPUT: ScoringInput = {
  releaseDate: new Date("2026-03-01"),
  currentPriceGbp: 1149,
  ramGb: 12,
  storageType: "UFS 4.0",
  benchmarks: {
    geekbenchSingle: 3753,
    geekbenchMulti: 11180,
    antutuV10: 2980000,
    threeDMarkWildLifeExtreme: 6750,
    thermalStabilityPct: 78,
    batteryActiveHours: 16.4,
    chargeFullMins: 46,
  },
  display: {
    ppi: 498, refreshRateHz: 120, isLtpo: true, hbmNits: 1950,
    peakHdrNits: 2600, pwmDimmingHz: 492, hdrStandards: ["HDR10+"], panelType: "LTPO AMOLED",
  },
  cameras: [
    { position: "MAIN", megapixels: 200, aperture: 1.4, hasOis: true, supportsRaw: true, supportsLogVideo: true, sensorAreaMm2: 71.7 },
    { position: "PERISCOPE", megapixels: 50, aperture: 2.8, opticalZoomX: 5, hasOis: true, supportsRaw: true, supportsLogVideo: true },
  ],
  battery: { capacityMah: 5000, wiredChargingW: 60, wirelessChargingW: 25, reverseWirelessW: 4.5, supportsBypassCharge: true, qi2Magnetic: true },
  build: { frameMaterial: "Aluminum", ipRating: "IP68", repairabilityScore: 6.0 },
  connectivity: { has5g: true, wifiVersion: "Wi-Fi 7", bluetoothVersion: "6.0", hasUwb: true, usbSpeedGbps: 5, hasSatellite: true, esimSupport: true },
  software: { guaranteedOsUpgrades: 7, securityYears: 7, eolEstimatedDate: new Date("2033-03-01"), bootloaderUnlockable: false, hasDesktopMode: true },
};

describe("SpecPulse Scoring Engine", () => {
  it("never fabricates scores when benchmarks are missing", () => {
    const incomplete: ScoringInput = { ...FLAGSHIP_INPUT, benchmarks: {} };
    const result = calculateSmartphoneScore(incomplete, DEFAULT_WEIGHTS);

    expect(result.categories.cpu.score).toBeNull();
    expect(result.categories.cpu.confidence).toBe("INSUFFICIENT");
    expect(result.categories.gpu.score).toBeNull();
    expect(result.dataCompletenessPct).toBeLessThan(100);
    // Remaining available weights must still normalize to ~100%
    const appliedTotal = Object.values(result.appliedWeights).reduce((a, b) => a + b, 0);
    expect(appliedTotal).toBeGreaterThan(99);
    expect(appliedTotal).toBeLessThan(101);
  });

  it("recalculates overall scores dynamically when weight presets change", () => {
    const budgetInput: ScoringInput = {
      ...FLAGSHIP_INPUT,
      currentPriceGbp: 269,
      benchmarks: { geekbenchSingle: 1100, geekbenchMulti: 2600, threeDMarkWildLifeExtreme: 1100, thermalStabilityPct: 97, batteryActiveHours: 15.6, chargeFullMins: 59 },
    };
    const gamerScore = calculateSmartphoneScore(budgetInput, WEIGHT_PRESETS.gamer.weights).overallScore!;
    const valueScore = calculateSmartphoneScore(budgetInput, WEIGHT_PRESETS.valueHunter.weights).overallScore!;
    expect(valueScore).toBeGreaterThan(gamerScore);
  });

  it("refuses benchmark percentage deltas when suite versions mismatch", () => {
    const sc = calculateSmartphoneScore(FLAGSHIP_INPUT);
    const verdict = generateComparisonVerdict([
      {
        id: "1", slug: "phone-a", fullName: "Phone A", currentPriceGbp: 900,
        releaseDate: new Date("2025-01-01"), scorecard: sc,
        benchmarks: { GEEKBENCH_6_SINGLE: { score: 3000, version: "6.2.0", unit: "points" } },
        highlights: {},
      },
      {
        id: "2", slug: "phone-b", fullName: "Phone B", currentPriceGbp: 950,
        releaseDate: new Date("2026-01-01"), scorecard: sc,
        benchmarks: { GEEKBENCH_6_SINGLE: { score: 3600, version: "6.3.0", unit: "points" } },
        highlights: {},
      },
    ]);

    const gbDelta = verdict.benchmarkDeltas.find((d) => d.suite === "Geekbench 6 Single-Core");
    expect(gbDelta?.comparable).toBe(false);
  });
});
