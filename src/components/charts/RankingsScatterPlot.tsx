// src/components/charts/RankingsScatterPlot.tsx
"use client";

import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ZAxis } from "recharts";

export function RankingsScatterPlot({
  data,
  xKey,
  yKey,
  xLabel,
  yLabel,
  title,
}: {
  data: Array<Record<string, string | number | null>>;
  xKey: string;
  yKey: string;
  xLabel: string;
  yLabel: string;
  title: string;
}) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/60">
      <h3 className="mb-4 text-sm font-semibold">{title}</h3>
      <div className="h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 10, right: 20, bottom: 20, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
            <XAxis type="number" dataKey={xKey} name={xLabel} tick={{ fontSize: 11 }} label={{ value: xLabel, position: "insideBottom", offset: -10, fontSize: 11 }} />
            <YAxis type="number" dataKey={yKey} name={yLabel} domain={["auto", "auto"]} tick={{ fontSize: 11 }} />
            <ZAxis range={[60, 60]} />
            <Tooltip
              cursor={{ strokeDasharray: "3 3" }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const pt = payload[0].payload;
                return (
                  <div className="rounded-xl border border-zinc-700 bg-zinc-950/95 px-3 py-2 text-xs text-white shadow-lg">
                    <div className="font-semibold">{pt.name}</div>
                    <div className="text-zinc-300">{xLabel}: {pt[xKey]} · {yLabel}: {pt[yKey]}</div>
                  </div>
                );
              }}
            />
            <Scatter data={data} fill="#0ea5e9" />
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

