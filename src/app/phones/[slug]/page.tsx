import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { calculateSmartphoneScore, ScoreCategory } from "@/lib/scoring/engine";
import { FULL_PHONE_INCLUDE, toScoringInput } from "@/lib/scoring/mapper";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const phone = await prisma.smartphone.findUnique({ where: { slug }, include: { chipset: true } });
  if (!phone) return { title: "Device Not Found" };
  return {
    title: `${phone.fullName} Specs, Benchmarks & Score`,
    description: `Full verified technical specifications, ${phone.chipset.name} benchmarks, camera sensors, battery endurance, and UK pricing for the ${phone.fullName}.`,
  };
}

export default async function SmartphoneDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const phone = await prisma.smartphone.findUnique({ where: { slug }, include: FULL_PHONE_INCLUDE });
  if (!phone) notFound();

  const scorecard = calculateSmartphoneScore(toScoringInput(phone));
  const alternatives = await prisma.smartphone.findMany({
    where: { priceTier: phone.priceTier, slug: { not: phone.slug } },
    take: 4,
    orderBy: { releaseDate: "desc" },
  });

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-start justify-between gap-6 rounded-3xl border border-zinc-200 bg-white p-8 dark:border-zinc-800 dark:bg-zinc-900/60">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-medium text-zinc-500">
            <span>{phone.manufacturer.name}</span>
            <span>·</span>
            <span>Released {phone.releaseDate.toISOString().slice(0, 10)}</span>
            <span>·</span>
            <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
              {phone.dataStatus}
            </span>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{phone.fullName}</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {phone.chipset.name} ({phone.chipset.processNodeNm}nm) · {phone.baseRamGb}GB {phone.ramType} · {phone.baseStorageGb}GB {phone.storageType}
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            {alternatives[0] && (
              <Link href={`/compare/${phone.slug}/${alternatives[0].slug}`} className="rounded-xl bg-zinc-950 px-4 py-2 text-xs font-semibold text-white dark:bg-white dark:text-zinc-950">
                Compare with {alternatives[0].fullName}
              </Link>
            )}
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="text-right">
            <div className="text-xs text-zinc-500">UK Street Price</div>
            <div className="text-2xl font-bold">£{phone.currentPriceGbp ?? "—"}</div>
            <div className="text-xs text-zinc-400">Launch MSRP: £{phone.launchPriceGbp ?? "—"}</div>
          </div>
          <div className="flex h-20 w-20 flex-col items-center justify-center rounded-2xl bg-zinc-950 text-white dark:bg-white dark:text-zinc-950">
            <span className="text-2xl font-bold tabular-nums">{scorecard.overallScore ?? "—"}</span>
            <span className="text-[10px] uppercase tracking-wider opacity-75">Score</span>
          </div>
        </div>
      </section>

      {/* 12-Category Score Breakdown with Explanations */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(Object.keys(scorecard.categories) as ScoreCategory[]).map((cat) => {
          const detail = scorecard.categories[cat];
          return (
            <div key={cat} className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">{cat}</span>
                <span className="text-sm font-bold">{detail.score != null ? `${detail.score}/100` : "Insufficient data"}</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                <div className="h-full rounded-full bg-zinc-900 dark:bg-zinc-100" style={{ width: `${detail.score ?? 0}%` }} />
              </div>
              <p className="mt-2 text-xs text-zinc-500">{detail.drivers.join(" · ")}</p>
            </div>
          );
        })}
      </section>

      {/* Source Attributions & Verification Audit */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/60">
        <h2 className="text-base font-semibold">Data Sources & Verification Audit</h2>
        <ul className="mt-3 space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
          {phone.attributions.map((attr) => (
            <li key={attr.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-2 dark:border-zinc-800">
              <span>
                <strong className="text-zinc-900 dark:text-zinc-200">{attr.category}</strong> — {attr.source.name} ({attr.source.licenseType})
              </span>
              <span>Verified: {attr.verifiedAt.toISOString().slice(0, 10)}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Comparable Alternatives */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold">Related Comparisons</h2>
        <div className="flex flex-wrap gap-2">
          {alternatives.map((alt) => (
            <Link
              key={alt.slug}
              href={`/compare/${phone.slug}/${alt.slug}`}
              className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-medium hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900"
            >
              {phone.fullName} vs {alt.fullName}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

