"use client";

import { ScoreCategory, ScoreWeights, WEIGHT_PRESETS } from "@/lib/scoring/engine";

const LABELS: Record<ScoreCategory, string> = {
  cpu: "CPU", gpu: "GPU", gaming: "Gaming", display: "Display",
  camera: "Camera", batteryLife: "Battery Life", charging: "Charging",
  buildQuality: "Build", connectivity: "Connectivity", software: "Software",
  longevity: "Longevity", valueForMoney: "Value",
};

export function WeightSliders({
  weights,
  onChange,
}: {
  weights: ScoreWeights;
  onChange: (next: ScoreWeights) => void;
}) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/60">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">Customise Score Priorities</h3>
          <p className="text-xs text-zinc-500">Rankings and comparison verdicts recalculate instantly as you move sliders.</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(WEIGHT_PRESETS).map(([key, preset]) => (
            <button
              key={key}
              type="button"
              onClick={() => onChange(preset.weights)}
              className="rounded-full border border-zinc-200 px-3 py-1 text-xs font-medium text-zinc-700 transition hover:border-zinc-900 hover:text-zinc-950 dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-zinc-300"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
        {(Object.keys(LABELS) as ScoreCategory[]).map((cat) => (
          <label key={cat} className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-zinc-700 dark:text-zinc-300">{LABELS[cat]}</span>
              <span className="tabular-nums text-zinc-500">{weights[cat]}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={40}
              value={weights[cat]}
              onChange={(e) => onChange({ ...weights, [cat]: Number(e.target.value) })}
              className="w-full accent-zinc-950 dark:accent-white"
            />
          </label>
        ))}
      </div>
    </div>
  );
}

