import { ScoreCategory, SmartphoneScorecard } from "./engine";

export interface ComparableDevice {
  id: string;
  slug: string;
  fullName: string;
  currentPriceGbp: number | null;
  releaseDate: Date;
  scorecard: SmartphoneScorecard;
  benchmarks: Record<string, { score: number; version: string; unit: string }>;
  highlights: {
    activeBatteryHours?: number | null;
    chargeMins?: number | null;
    opticalZoomX?: number | null;
    weightGrams?: number | null;
    securityYears?: number | null;
  };
}

export interface BenchmarkDelta {
  suite: string;
  version: string;
  leaderName: string;
  runnerUpName: string;
  pctDifference: number; // e.g., +24.6 means leader is 24.6% higher (or faster)
  comparable: boolean;
  note?: string;
}

export interface ComparisonVerdict {
  categoryWinners: Record<ScoreCategory, { winnerSlug: string | null; winnerName: string; margin: number; tie: boolean }>;
  benchmarkDeltas: BenchmarkDelta[];
  advantagesByDevice: Record<string, { pros: string[]; cons: string[] }>;
  priceJustification: string;
  personaRecommendations: Array<{ persona: string; recommendedSlug: string; recommendedName: string; reason: string }>;
  longTermValueWinner: { slug: string; name: string; reason: string } | null;
  upgradeAssessment?: {
    fromName: string;
    toName: string;
    verdict: "STRONG_UPGRADE" | "MODERATE_UPGRADE" | "MARGINAL_SKIP";
    explanation: string;
  };
}

const CATEGORY_LABELS: Record<ScoreCategory, string> = {
  cpu: "CPU performance",
  gpu: "GPU graphics",
  gaming: "sustained gaming",
  display: "display quality",
  camera: "camera versatility",
  batteryLife: "battery endurance",
  charging: "charging speed",
  buildQuality: "build durability",
  connectivity: "connectivity",
  software: "software ecosystem",
  longevity: "long-term support",
  valueForMoney: "value per pound",
};

export function generateComparisonVerdict(devices: ComparableDevice[]): ComparisonVerdict {
  if (devices.length < 2) {
    throw new Error("At least 2 devices are required to generate a comparison verdict.");
  }

  const allCategories = Object.keys(CATEGORY_LABELS) as ScoreCategory[];
  const categoryWinners = {} as ComparisonVerdict["categoryWinners"];
  const advantagesByDevice: Record<string, { pros: string[]; cons: string[] }> = {};

  for (const d of devices) {
    advantagesByDevice[d.slug] = { pros: [], cons: [] };
  }

  // 1. Category Winners & Automatic Pros/Cons
  for (const cat of allCategories) {
    const ranked = devices
      .map((d) => ({ device: d, score: d.scorecard.categories[cat].score }))
      .filter((x): x is { device: ComparableDevice; score: number } => x.score !== null)
      .sort((a, b) => b.score - a.score);

    if (ranked.length < 2) {
      categoryWinners[cat] = { winnerSlug: null, winnerName: "Insufficient data", margin: 0, tie: true };
      continue;
    }

    const top = ranked[0];
    const second = ranked[1];
    const bottom = ranked[ranked.length - 1];
    const margin = Math.round((top.score - second.score) * 10) / 10;
    const tie = margin < 2.0;

    categoryWinners[cat] = {
      winnerSlug: tie ? null : top.device.slug,
      winnerName: tie ? "Virtual tie" : top.device.fullName,
      margin,
      tie,
    };

    if (!tie && margin >= 4.0) {
      advantagesByDevice[top.device.slug].pros.push(
        `Leads in ${CATEGORY_LABELS[cat]} (${top.score}/100, +${margin} pts ahead)`
      );
    }
    if (top.score - bottom.score >= 10) {
      advantagesByDevice[bottom.device.slug].cons.push(
        `Trails in ${CATEGORY_LABELS[cat]} (${bottom.score}/100 vs ${top.score}/100)`
      );
    }
  }

  // 2. Version-Locked Benchmark Percentage Deltas
  const suitesToCompare = [
    { key: "GEEKBENCH_6_SINGLE", label: "Geekbench 6 Single-Core", lowerIsBetter: false },
    { key: "GEEKBENCH_6_MULTI", label: "Geekbench 6 Multi-Core", lowerIsBetter: false },
    { key: "THREEDMARK_WILDLIFE_EXTREME", label: "3DMark Wild Life Extreme", lowerIsBetter: false },
    { key: "ANTUTU_V10", label: "AnTuTu v10", lowerIsBetter: false },
    { key: "BATTERY_ACTIVE_USE_HOURS", label: "Active Battery Endurance", lowerIsBetter: false },
    { key: "CHARGE_0_TO_100_MINS", label: "0–100% Charge Time", lowerIsBetter: true },
  ];

  const benchmarkDeltas: BenchmarkDelta[] = [];
  for (const s of suitesToCompare) {
    const entries = devices
      .map((d) => ({ name: d.fullName, data: d.benchmarks[s.key] }))
      .filter((x) => Boolean(x.data));

    if (entries.length < 2) continue;

    const versions = new Set(entries.map((e) => e.data.version));
    if (versions.size > 1) {
      benchmarkDeltas.push({
        suite: s.label,
        version: Array.from(versions).join(" vs "),
        leaderName: "N/A",
        runnerUpName: "N/A",
        pctDifference: 0,
        comparable: false,
        note: "Skipped percentage delta: benchmark suite versions do not match.",
      });
      continue;
    }

    entries.sort((a, b) =>
      s.lowerIsBetter ? a.data.score - b.data.score : b.data.score - a.data.score
    );
    const best = entries[0];
    const next = entries[1];
    const rawPct = s.lowerIsBetter
      ? ((next.data.score - best.data.score) / next.data.score) * 100
      : ((best.data.score - next.data.score) / next.data.score) * 100;

    benchmarkDeltas.push({
      suite: s.label,
      version: best.data.version,
      leaderName: best.name,
      runnerUpName: next.name,
      pctDifference: Math.round(rawPct * 10) / 10,
      comparable: true,
    });
  }

  // 3. Price Justification Analysis
  const priced = devices
    .filter((d) => d.currentPriceGbp !== null && d.scorecard.overallScore !== null)
    .sort((a, b) => (b.currentPriceGbp ?? 0) - (a.currentPriceGbp ?? 0));

  let priceJustification = "Insufficient verified street pricing to evaluate price-to-performance trade-offs.";
  if (priced.length >= 2) {
    const priciest = priced[0];
    const cheapest = priced[priced.length - 1];
    const priceGap = (priciest.currentPriceGbp ?? 0) - (cheapest.currentPriceGbp ?? 0);
    const scoreGap = Math.round(((priciest.scorecard.overallScore ?? 0) - (cheapest.scorecard.overallScore ?? 0)) * 10) / 10;

    if (priceGap <= 50) {
      priceJustification = `${priciest.fullName} and ${cheapest.fullName} sit within £${priceGap} of each other—choose strictly on ecosystem, camera preference, and ergonomics rather than price.`;
    } else if (scoreGap >= 7) {
      priceJustification = `Spending £${priceGap} more on the ${priciest.fullName} delivers a measurable +${scoreGap}-point overall hardware uplift—worthwhile if you rely on its leading categories.`;
    } else if (scoreGap > 0) {
      priceJustification = `The ${priciest.fullName} costs £${priceGap} more for a modest +${scoreGap}-point overall gain. Unless you specifically need its standout strengths, the ${cheapest.fullName} delivers sharper value.`;
    } else {
      priceJustification = `Despite costing £${priceGap} less, the ${cheapest.fullName} matches or outperforms the ${priciest.fullName} under your current weighting—making the extra spend hard to justify.`;
    }
  }

  // 4. Persona-Specific Recommendations (No Universal Winner)
  const pickBestFor = (cats: ScoreCategory[]) => {
    return [...devices].sort((a, b) => {
      const sumA = cats.reduce((acc, c) => acc + (a.scorecard.categories[c].score ?? 0), 0);
      const sumB = cats.reduce((acc, c) => acc + (b.scorecard.categories[c].score ?? 0), 0);
      return sumB - sumA;
    })[0];
  };

  const gamerPick = pickBestFor(["gaming", "gpu", "display"]);
  const photoPick = pickBestFor(["camera", "display"]);
  const batteryPick = pickBestFor(["batteryLife", "charging"]);
  const valuePick = pickBestFor(["valueForMoney", "longevity"]);

  const personaRecommendations = [
    {
      persona: "Mobile Gamers",
      recommendedSlug: gamerPick.slug,
      recommendedName: gamerPick.fullName,
      reason: `Strongest combination of GPU throughput (${gamerPick.scorecard.categories.gpu.score ?? "N/A"}/100) and sustained gaming score (${gamerPick.scorecard.categories.gaming.score ?? "N/A"}/100).`,
    },
    {
      persona: "Photographers & Creators",
      recommendedSlug: photoPick.slug,
      recommendedName: photoPick.fullName,
      reason: `Highest camera hardware capability (${photoPick.scorecard.categories.camera.score ?? "N/A"}/100) paired with a ${photoPick.scorecard.categories.display.score ?? "N/A"}/100 display.`,
    },
    {
      persona: "Heavy Commuters (Battery)",
      recommendedSlug: batteryPick.slug,
      recommendedName: batteryPick.fullName,
      reason: `Best endurance (${batteryPick.scorecard.categories.batteryLife.score ?? "N/A"}/100) and recharge speed (${batteryPick.scorecard.categories.charging.score ?? "N/A"}/100).`,
    },
    {
      persona: "Value-Focused Buyers",
      recommendedSlug: valuePick.slug,
      recommendedName: valuePick.fullName,
      reason: `Top balance of performance-per-pound (${valuePick.scorecard.categories.valueForMoney.score ?? "N/A"}/100) and longevity (${valuePick.scorecard.categories.longevity.score ?? "N/A"}/100).`,
    },
  ];

  // 5. Long-Term Value Winner
  const longTermWinner = pickBestFor(["longevity", "software", "buildQuality"]);
  const longTermValueWinner = {
    slug: longTermWinner.slug,
    name: longTermWinner.fullName,
    reason: `Combines a ${longTermWinner.scorecard.categories.longevity.score ?? "N/A"}/100 longevity score with ${longTermWinner.highlights.securityYears ?? "extended"} years of security updates.`,
  };

  // 6. Upgrade Worthiness Calculator (for 2-phone comparisons where one is older)
  let upgradeAssessment: ComparisonVerdict["upgradeAssessment"];
  if (devices.length === 2) {
    const [older, newer] = [...devices].sort((a, b) => a.releaseDate.getTime() - b.releaseDate.getTime());
    const delta = Math.round(((newer.scorecard.overallScore ?? 0) - (older.scorecard.overallScore ?? 0)) * 10) / 10;
    const cpuDelta = (newer.scorecard.categories.cpu.score ?? 0) - (older.scorecard.categories.cpu.score ?? 0);
    const camDelta = (newer.scorecard.categories.camera.score ?? 0) - (older.scorecard.categories.camera.score ?? 0);

    if (delta >= 12 || cpuDelta >= 20 || camDelta >= 15) {
      upgradeAssessment = {
        fromName: older.fullName,
        toName: newer.fullName,
        verdict: "STRONG_UPGRADE",
        explanation: `Upgrading from the ${older.fullName} to the ${newer.fullName} brings a substantial leap (+${delta} overall pts; CPU ${cpuDelta >= 0 ? "+" : ""}${Math.round(cpuDelta)} pts, Camera ${camDelta >= 0 ? "+" : ""}${Math.round(camDelta)} pts).`,
      };
    } else if (delta >= 5) {
      upgradeAssessment = {
        fromName: older.fullName,
        toName: newer.fullName,
        verdict: "MODERATE_UPGRADE",
        explanation: `Meaningful generational refinements (+${delta} overall pts), worthwhile mainly if your current battery has degraded or you need specific camera/display upgrades.`,
      };
    } else {
      upgradeAssessment = {
        fromName: older.fullName,
        toName: newer.fullName,
        verdict: "MARGINAL_SKIP",
        explanation: `Only a ${delta >= 0 ? "+" : ""}${delta}-point overall difference between the ${older.fullName} and ${newer.fullName}. Keep your current device unless you require a specific niche feature.`,
      };
    }
  }

  return {
    categoryWinners,
    benchmarkDeltas,
    advantagesByDevice,
    priceJustification,
    personaRecommendations,
    longTermValueWinner,
    upgradeAssessment,
  };
}

