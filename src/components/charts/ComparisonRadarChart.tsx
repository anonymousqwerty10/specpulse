"use client";

import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Legend, Tooltip } from "recharts";
import { ScoreCategory, SmartphoneScorecard } from "@/lib/scoring/engine";

const PALETTE = ["#0ea5e9", "#f97316", "#10b981", "#a855f7"];

const AXES: Array<{ key: ScoreCategory; label: string }> = [
  { key: "cpu", label: "CPU" },
  { key: "gpu", label: "GPU" },
  { key: "gaming", label: "Gaming" },
  { key: "display", label: "Display" },
  { key: "camera", label: "Camera" },
  { key: "batteryLife", label: "Battery" },
  { key: "charging", label: "Charging" },
  { key: "buildQuality", label: "Build" },
  { key: "longevity", label: "Longevity" },
  { key: "valueForMoney", label: "Value" },
];

export function ComparisonRadarChart({
  devices,
}: {
  devices: Array<{ slug: string; fullName: string; scorecard: SmartphoneScorecard }>;
}) {
  const data = AXES.map((axis) => {
    const row: Record<string, string | number> = { metric: axis.label };
    for (const d of devices) {
      row[d.slug] = d.scorecard.categories[axis.key].score ?? 0;
    }
    return row;
  });

  return (
    <div className="h-[360px] w-full rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="74%">
          <PolarGrid strokeOpacity={0.25} />
          <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11, fill: "currentColor" }} />
          <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              border: "1px solid rgba(113,113,122,0.3)",
              backgroundColor: "rgba(24,24,27,0.92)",
              color: "#fff",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          {devices.map((d, idx) => (
            <Radar
              key={d.slug}
              name={d.fullName}
              dataKey={d.slug}
              stroke={PALETTE[idx % PALETTE.length]}
              fill={PALETTE[idx % PALETTE.length]}
              fillOpacity={0.18}
              strokeWidth={2}
            />
          ))}
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}

