import type { Metadata } from "next";
import Link from "next/link";
import { AlertOctagon, Award, Clock, FileWarning, TrendingUp } from "lucide-react";
import { serviceRepository } from "@/lib/repository";
import { formatSpeedBucket } from "@/engine/scorer";
import { GradeBadge } from "@/components/GradeBadge";
import { VerificationBadge } from "@/components/VerificationBadge";

export const metadata: Metadata = {
  title: "Category Benchmarks & Press Insights",
  description:
    "Industry vertical portability rankings across 10 US consumer sectors, plus Best in Class leaders, 45-Day Clock Riders, and the PDF Dump Hall of Shame.",
};

export default function BenchmarksPage() {
  const benchmarks = serviceRepository.getVerticalBenchmarks();
  const verticals = serviceRepository.getVerticals();
  const services = serviceRepository.getAllServices();
  const changelog = serviceRepository.getChangelog();

  const verticalMap = new Map(verticals.map((v) => [v.slug, v]));
  const serviceMap = new Map(services.map((s) => [s.record.slug, s]));

  const bestInClass = services.filter((s) => s.score.grade === "A").slice(0, 12);
  const clockRiders = services
    .filter(
      (s) =>
        s.record.delivery_sla.typical_speed_bucket === "statutory_limit_31_to_45d" ||
        s.record.delivery_sla.typical_speed_bucket === "extended_over_45d"
    )
    .sort((a, b) => a.score.compositeScore - b.score.compositeScore);
  const pdfHallOfShame = services
    .filter((s) => s.record.export_format.primary_tier === "pdf_only")
    .sort((a, b) => a.score.compositeScore - b.score.compositeScore)
    .slice(0, 15);
  const recentMoves = changelog.filter(
    (c) => c.change_type === "upgrade" || c.change_type === "downgrade" || c.change_type === "policy_clarification"
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="border-b border-[#dfdbd2] pb-6">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#0f4c5c]">
          Industry Vertical Benchmarks &amp; Accountability Insights
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#141413] sm:text-4xl">
          Which US industries respect data portability—and which lock you in?
        </h1>
        <p className="mt-2.5 max-w-3xl text-base leading-relaxed text-[#4a4843]">
          Aggregated across all {services.length} CCPA/CPRA-covered consumer products.
          Journalists, regulators, and product teams can cite these tables directly or pull
          the underlying dataset at{" "}
          <a href="/api/v1/index.csv" className="font-mono text-sm text-[#0f4c5c] underline">
            /api/v1/index.csv
          </a>
          .
        </p>
      </div>

      {/* 10-Vertical Leaderboard */}
      <section className="mt-8 rounded-sm border border-[#dfdbd2] bg-white shadow-[0_1px_2px_rgba(20,20,19,0.04)]">
        <div className="border-b border-[#ece8df] px-6 py-4">
          <h2 className="font-serif text-xl font-bold text-[#141413]">
            Industry Vertical Leaderboard (Most Portable → Most Locked-In)
          </h2>
          <p className="mt-1 text-xs text-[#6e6a62]">
            Ranked by mean deterministic composite score across each vertical&apos;s indexed
            products.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b-2 border-[#141413] bg-[#f1efe9] font-mono text-[11px] uppercase tracking-wider text-[#4a4843]">
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Industry Vertical</th>
                <th className="px-4 py-3 text-right">Services</th>
                <th className="px-4 py-3">Mean / Median</th>
                <th className="px-4 py-3">Grade Distribution (A–F)</th>
                <th className="px-4 py-3 text-right">JSON/CSV</th>
                <th className="px-4 py-3 text-right">All US Parity</th>
                <th className="px-4 py-3">Top &amp; Bottom Services</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ece8df]">
              {benchmarks.map((vb, idx) => {
                const meta = verticalMap.get(vb.slug);
                const top = serviceMap.get(vb.topServiceSlug);
                const bottom = serviceMap.get(vb.bottomServiceSlug);
                return (
                  <tr key={vb.slug} className="hover:bg-[#faf8f3]">
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#6e6a62]">
                      #{idx + 1}
                    </td>
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/?vertical=${vb.slug}`}
                        className="font-semibold text-[#141413] hover:text-[#0f4c5c] hover:underline"
                      >
                        {meta?.name ?? vb.slug}
                      </Link>
                      <p className="mt-0.5 max-w-xs text-xs text-[#6e6a62]">
                        {meta?.lockInProfile}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">
                      {vb.count}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <GradeBadge grade={vb.medianGrade} score={vb.medianScore} size="sm" />
                        <span className="font-mono text-xs text-[#6e6a62] tabular-nums">
                          mean {vb.meanScore}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex h-3 w-40 overflow-hidden rounded-xs bg-[#ece8df]">
                        {(
                          [
                            ["A", "#146c43"],
                            ["B", "#2f855a"],
                            ["C", "#b7791f"],
                            ["D", "#c05621"],
                            ["F", "#b91c1c"],
                          ] as const
                        ).map(([g, color]) => {
                          const pct = (vb.gradeDistribution[g] / vb.count) * 100;
                          if (pct === 0) return null;
                          return (
                            <div
                              key={g}
                              title={`Grade ${g}: ${vb.gradeDistribution[g]}`}
                              style={{ width: `${pct}%`, backgroundColor: color }}
                            />
                          );
                        })}
                      </div>
                      <div className="mt-1 font-mono text-[10px] text-[#6e6a62]">
                        A:{vb.gradeDistribution.A} B:{vb.gradeDistribution.B} C:
                        {vb.gradeDistribution.C} D:{vb.gradeDistribution.D} F:
                        {vb.gradeDistribution.F}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold tabular-nums text-[#146c43]">
                      {vb.machineReadablePct}%
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">
                      {vb.allUsParityPct}%
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      {top && (
                        <div>
                          <span className="font-mono text-[10px] text-[#146c43]">TOP:</span>{" "}
                          <Link
                            href={`/service/${top.record.slug}`}
                            className="font-medium hover:underline"
                          >
                            {top.record.name} ({top.score.compositeScore})
                          </Link>
                        </div>
                      )}
                      {bottom && (
                        <div className="mt-0.5">
                          <span className="font-mono text-[10px] text-[#b91c1c]">LOW:</span>{" "}
                          <Link
                            href={`/service/${bottom.record.slug}`}
                            className="text-[#57534e] hover:underline"
                          >
                            {bottom.record.name} ({bottom.score.compositeScore})
                          </Link>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Press-Ready Callout Tables Grid */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {/* Best in Class */}
        <section className="rounded-sm border border-[#146c43]/30 bg-white p-6">
          <div className="flex items-center gap-2 border-b border-[#ece8df] pb-3">
            <Award className="h-5 w-5 text-[#146c43]" />
            <div>
              <h2 className="font-serif text-xl font-bold text-[#141413]">
                Best in Class (Grade A)
              </h2>
              <p className="text-xs text-[#6e6a62]">
                Structured open formats, fast self-service turnaround, and all-US parity.
              </p>
            </div>
          </div>
          <ul className="mt-3 divide-y divide-[#ece8df] text-sm">
            {bestInClass.map((entry) => (
              <li
                key={entry.record.slug}
                className="flex items-center justify-between gap-3 py-2.5"
              >
                <div className="min-w-0">
                  <Link
                    href={`/service/${entry.record.slug}`}
                    className="font-semibold text-[#141413] hover:text-[#0f4c5c] hover:underline"
                  >
                    {entry.record.name}
                  </Link>
                  <div className="text-xs text-[#6e6a62]">
                    {verticalMap.get(entry.record.vertical)?.shortName} ·{" "}
                    {formatSpeedBucket(entry.record.delivery_sla.typical_speed_bucket)}
                  </div>
                </div>
                <GradeBadge
                  grade={entry.score.grade}
                  score={entry.score.compositeScore}
                  size="sm"
                />
              </li>
            ))}
          </ul>
          <div className="mt-4">
            <Link
              href="/?grade=A"
              className="font-mono text-xs font-semibold text-[#0f4c5c] hover:underline"
            >
              View all Grade A services →
            </Link>
          </div>
        </section>

        {/* Most Improved / Notable Policy Shifts */}
        <section className="rounded-sm border border-[#0f4c5c]/30 bg-white p-6">
          <div className="flex items-center gap-2 border-b border-[#ece8df] pb-3">
            <TrendingUp className="h-5 w-5 text-[#0f4c5c]" />
            <div>
              <h2 className="font-serif text-xl font-bold text-[#141413]">
                Most Improved &amp; Recent Policy Moves
              </h2>
              <p className="text-xs text-[#6e6a62]">
                Git-tracked changes in export formats, direct DTI transfers, and friction.
              </p>
            </div>
          </div>
          <ul className="mt-3 divide-y divide-[#ece8df] text-sm">
            {recentMoves.map((item) => (
              <li key={item.id} className="py-3">
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href={`/service/${item.service_slug}`}
                    className="font-semibold text-[#141413] hover:text-[#0f4c5c] hover:underline"
                  >
                    {item.service_name}
                  </Link>
                  <span className="font-mono text-[11px] text-[#6e6a62]">
                    {item.date}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#57534e]">
                  {item.summary}
                </p>
              </li>
            ))}
          </ul>
          <div className="mt-4">
            <Link
              href="/changelog"
              className="font-mono text-xs font-semibold text-[#0f4c5c] hover:underline"
            >
              Read full public changelog →
            </Link>
          </div>
        </section>

        {/* 45-Day Clock Riders */}
        <section className="rounded-sm border border-[#b91c1c]/30 bg-white p-6">
          <div className="flex items-center gap-2 border-b border-[#ece8df] pb-3">
            <Clock className="h-5 w-5 text-[#b91c1c]" />
            <div>
              <h2 className="font-serif text-xl font-bold text-[#141413]">
                45-Day Clock Riders ({clockRiders.length})
              </h2>
              <p className="text-xs text-[#6e6a62]">
                Services routinely pushing 31–45+ days or invoking 45-day statutory
                extensions.
              </p>
            </div>
          </div>
          <ul className="mt-3 divide-y divide-[#ece8df] text-sm">
            {clockRiders.map((entry) => (
              <li
                key={entry.record.slug}
                className="flex items-center justify-between gap-3 py-2.5"
              >
                <div className="min-w-0">
                  <Link
                    href={`/service/${entry.record.slug}`}
                    className="font-semibold text-[#141413] hover:text-[#991b1b] hover:underline"
                  >
                    {entry.record.name}
                  </Link>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#6e6a62]">
                    <span className="font-mono font-medium text-[#991b1b]">
                      {formatSpeedBucket(entry.record.delivery_sla.typical_speed_bucket)}
                    </span>
                    <VerificationBadge
                      level={entry.record.audit_metadata.verification_level}
                      compact
                    />
                  </div>
                </div>
                <GradeBadge
                  grade={entry.score.grade}
                  score={entry.score.compositeScore}
                  size="sm"
                />
              </li>
            ))}
          </ul>
          <div className="mt-4">
            <Link
              href="/?speed=slow_30_45d"
              className="font-mono text-xs font-semibold text-[#991b1b] hover:underline"
            >
              Filter all 30–45+ day services in Index →
            </Link>
          </div>
        </section>

        {/* PDF Dump Hall of Shame */}
        <section className="rounded-sm border border-[#c05621]/30 bg-white p-6">
          <div className="flex items-center gap-2 border-b border-[#ece8df] pb-3">
            <FileWarning className="h-5 w-5 text-[#c05621]" />
            <div>
              <h2 className="font-serif text-xl font-bold text-[#141413]">
                PDF Dump Hall of Shame
              </h2>
              <p className="text-xs text-[#6e6a62]">
                Services trapping tabular records inside flat PDFs (hard-capped at Grade D
                / 54 max).
              </p>
            </div>
          </div>
          <ul className="mt-3 divide-y divide-[#ece8df] text-sm">
            {pdfHallOfShame.map((entry) => (
              <li
                key={entry.record.slug}
                className="flex items-center justify-between gap-3 py-2.5"
              >
                <div className="min-w-0">
                  <Link
                    href={`/service/${entry.record.slug}`}
                    className="font-semibold text-[#141413] hover:text-[#9c4221] hover:underline"
                  >
                    {entry.record.name}
                  </Link>
                  <div className="text-xs text-[#6e6a62]">
                    {verticalMap.get(entry.record.vertical)?.shortName} ·{" "}
                    {entry.record.governance.geographic_parity === "state_gated_only"
                      ? "Also state-gated"
                      : "All US"}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-sm bg-[#fdf0e8] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#9c4221]">
                    <AlertOctagon className="h-3 w-3" />
                    PDF Cap
                  </span>
                  <GradeBadge
                    grade={entry.score.grade}
                    score={entry.score.compositeScore}
                    size="sm"
                  />
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4">
            <Link
              href="/?format=html_pdf_only"
              className="font-mono text-xs font-semibold text-[#9c4221] hover:underline"
            >
              Filter all HTML/PDF-only services in Index →
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
