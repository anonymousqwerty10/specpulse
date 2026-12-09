"use client";

import { useState } from "react";

interface SizeDevice {
  slug: string;
  fullName: string;
  heightMm: number;
  widthMm: number;
  thicknessMm: number;
  weightGrams: number;
}

const COLORS = ["border-sky-500 bg-sky-500/10", "border-orange-500 bg-orange-500/10", "border-emerald-500 bg-emerald-500/10", "border-purple-500 bg-purple-500/10"];

export function SizeVisualizer({ devices }: { devices: SizeDevice[] }) {
  const [overlay, setOverlay] = useState(false);
  const scale = 1.45; // 1 mm = 1.45 px

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/60">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">Proportional Size Comparison</h3>
          <p className="text-xs text-zinc-500">Rendered strictly to millimeter dimensions (Height × Width)</p>
        </div>
        <button
          type="button"
          onClick={() => setOverlay((v) => !v)}
          className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium transition hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          {overlay ? "Switch to Side-by-Side" : "Overlay Silhouettes"}
        </button>
      </div>

      {overlay ? (
        <div className="relative mx-auto flex h-[280px] items-end justify-center">
          {devices.map((d, i) => (
            <div
              key={d.slug}
              style={{ width: `${d.widthMm * scale}px`, height: `${d.heightMm * scale}px` }}
              className={`absolute bottom-0 rounded-[18px] border-2 ${COLORS[i % COLORS.length]} transition-all`}
              title={`${d.fullName}: ${d.heightMm} × ${d.widthMm} × ${d.thicknessMm} mm (${d.weightGrams}g)`}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap items-end justify-around gap-6 pt-2">
          {devices.map((d, i) => (
            <div key={d.slug} className="flex flex-col items-center gap-3">
              <div
                style={{ width: `${d.widthMm * scale}px`, height: `${d.heightMm * scale}px` }}
                className={`flex flex-col items-center justify-center rounded-[18px] border-2 p-2 text-center ${COLORS[i % COLORS.length]}`}
              >
                <span className="text-[11px] font-semibold leading-tight">{d.fullName}</span>
                <span className="mt-1 text-[10px] text-zinc-600 dark:text-zinc-300">{d.weightGrams}g</span>
              </div>
              <div className="text-center text-[11px] text-zinc-500">
                {d.heightMm} × {d.widthMm} × {d.thicknessMm} mm
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

