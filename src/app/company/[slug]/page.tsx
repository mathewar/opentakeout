import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  ChevronRight,
  ExternalLink,
  Layers,
  Scale,
} from "lucide-react";
import { serviceRepository } from "@/lib/repository";
import { formatGradeBreakdownText, GRADE_ORDER } from "@/lib/companies";
import { formatSpeedBucket } from "@/engine/scorer";
import type { LetterGrade } from "@/schema/score";
import { GradeBadge, ServiceMonogram } from "@/components/GradeBadge";
import { DimensionRatingCell } from "@/components/RatingCircles";
import { FrictionBadges } from "@/components/FrictionBadges";
import { VerificationBadge } from "@/components/VerificationBadge";

interface PageProps {
  params: Promise<{ slug: string }>;
}

const GRADE_PILL_STYLES: Record<LetterGrade, string> = {
  A: "bg-[#e7f4ed] text-[#0f5132] border-[#146c43]/30",
  B: "bg-[#edf6f0] text-[#1e5c3a] border-[#2d7a4f]/30",
  C: "bg-[#fef6e4] text-[#8a5a10] border-[#b7791f]/30",
  D: "bg-[#fdf0e8] text-[#9c4221] border-[#c05621]/30",
  F: "bg-[#fdecec] text-[#991b1b] border-[#b91c1c]/30",
};

export async function generateStaticParams() {
  return serviceRepository.getAllCompanies().map((company) => ({
    slug: company.slug,
  }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const company = serviceRepository.getCompanyBySlug(slug);
  if (!company) return { title: "Company Not Found" };

  const breakdown = formatGradeBreakdownText(company.gradeDistribution);
  return {
    title: `${company.displayName} — Data Portability Product Breakdown`,
    description: `${company.displayName} owns ${company.productCount} rated product${
      company.productCount === 1 ? "" : "s"
    } in OpenTakeout (${breakdown}; score range ${company.minScore}–${company.maxScore}/100).`,
  };
}

export default async function CompanyProfilePage({ params }: PageProps) {
  const { slug } = await params;
  const company = serviceRepository.getCompanyBySlug(slug);
  if (!company) notFound();

  const verticals = serviceRepository.getVerticals();
  const verticalMap = new Map(verticals.map((v) => [v.slug, v]));

  const compareHref =
    company.productCount >= 2
      ? `/compare?s=${company.products
          .slice(0, 4)
          .map((p) => p.record.slug)
          .join(",")}`
      : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <div className="mb-5 flex flex-wrap items-center gap-2 text-xs text-[#6e6a62]">
        <Link
          href="/"
          className="inline-flex items-center gap-1 font-medium text-[#141413] hover:text-[#0f4c5c]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Products
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/companies" className="hover:text-[#0f4c5c] hover:underline">
          Companies
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-[#141413]">{company.displayName}</span>
      </div>

      {/* Company Masthead */}
      <section className="rounded-sm border border-[#dfdbd2] bg-white p-6 shadow-[0_1px_2px_rgba(20,20,19,0.04)]">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
          <div className="flex items-start gap-4">
            <ServiceMonogram
              name={company.shortName}
              domain={company.primaryDomain}
              size="lg"
            />
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0f4c5c]">
                <Building2 className="h-3.5 w-3.5" />
                <span>Parent Company Profile</span>
              </div>
              <h1 className="mt-1 font-serif text-3xl font-bold tracking-tight text-[#141413]">
                {company.displayName}
              </h1>
              {company.displayName !== company.legalName && (
                <p className="mt-1 text-sm text-[#57534e]">
                  Legal entity: <strong className="text-[#141413]">{company.legalName}</strong>
                </p>
              )}
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#57534e]">
                OpenTakeout scores each individual consumer product rather than assigning a
                single averaged company letter grade, so strong exports on one product never
                mask friction or lock-in on another.
              </p>
            </div>
          </div>

          <div className="flex flex-col items-start gap-2 md:items-end">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6e6a62]">
              Product Grade Breakdown ({company.productCount})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {GRADE_ORDER.filter((g) => company.gradeDistribution[g] > 0).map((g) => (
                <span
                  key={g}
                  className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 font-mono text-sm font-bold tabular-nums ${GRADE_PILL_STYLES[g]}`}
                >
                  <span>{company.gradeDistribution[g]}</span>
                  <span>Grade {g}</span>
                </span>
              ))}
            </div>
            <span className="font-mono text-xs text-[#6e6a62]">
              Score range:{" "}
              <strong className="text-[#141413]">
                {company.minScore === company.maxScore
                  ? `${company.maxScore}/100`
                  : `${company.minScore}–${company.maxScore}/100`}
              </strong>
            </span>
          </div>
        </div>

        {/* Summary Strip & Shared Export Portal(s) */}
        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[#ece8df] pt-5 sm:grid-cols-4">
          <div className="rounded-sm border border-[#ece8df] bg-[#faf9f6] p-3">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6e6a62]">
              Indexed Products
            </div>
            <div className="mt-1 font-serif text-2xl font-bold tabular-nums text-[#141413]">
              {company.productCount}
            </div>
            <div className="text-[11px] text-[#6e6a62]">
              Across {company.verticals.length} vertical
              {company.verticals.length === 1 ? "" : "s"}
            </div>
          </div>

          <div className="rounded-sm border border-[#ece8df] bg-[#faf9f6] p-3">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6e6a62]">
              Machine-Readable
            </div>
            <div className="mt-1 font-serif text-2xl font-bold tabular-nums text-[#141413]">
              {company.machineReadableCount} / {company.productCount}
            </div>
            <div className="text-[11px] text-[#6e6a62]">
              {company.directApiCount} with direct API / DTI
            </div>
          </div>

          <div className="rounded-sm border border-[#ece8df] bg-[#faf9f6] p-3">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6e6a62]">
              All-US Parity
            </div>
            <div className="mt-1 font-serif text-2xl font-bold tabular-nums text-[#141413]">
              {company.allUsParityCount} / {company.productCount}
            </div>
            <div className="text-[11px] text-[#6e6a62]">
              {company.frictionFlaggedCount} product
              {company.frictionFlaggedCount === 1 ? "" : "s"} with friction flags
            </div>
          </div>

          <div className="rounded-sm border border-[#ece8df] bg-[#faf9f6] p-3">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6e6a62]">
              Shared Export Portal
            </div>
            {company.sharedPortals.length > 0 ? (
              <div className="mt-1 space-y-1">
                {company.sharedPortals.map((portal) => (
                  <a
                    key={portal.name}
                    href={portal.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-bold text-[#0f4c5c] hover:underline"
                  >
                    <span>{portal.name}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                ))}
              </div>
            ) : (
              <div className="mt-1 text-xs font-medium text-[#57534e]">
                Per-product export flows
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        {compareHref && (
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#ece8df] pt-4">
            <Link
              href={compareHref}
              className="inline-flex items-center gap-1.5 rounded-sm bg-[#141413] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0f4c5c] transition-colors"
            >
              <Scale className="h-3.5 w-3.5" />
              <span>
                Compare {company.shortName} Products Side-by-Side
                {company.productCount > 4 ? " (Top 4)" : ""}
              </span>
            </Link>
            <Link
              href={`/nominate`}
              className="inline-flex items-center gap-1.5 rounded-sm border border-[#dfdbd2] bg-white px-3.5 py-2 text-xs font-semibold text-[#141413] hover:border-[#141413]"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Nominate Another {company.shortName} Product</span>
            </Link>
          </div>
        )}
      </section>

      {/* Product-by-Product Scorecard Table */}
      <section className="mt-6 rounded-sm border border-[#dfdbd2] bg-white shadow-[0_1px_2px_rgba(20,20,19,0.04)]">
        <div className="border-b border-[#ece8df] px-6 py-4">
          <h2 className="font-serif text-xl font-bold text-[#141413]">
            Individual Product Scorecards ({company.productCount})
          </h2>
          <p className="mt-1 text-xs text-[#6e6a62]">
            Click any product to open its full 5-dimension rubric breakdown, completeness
            matrix, and step-by-step export instructions.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b-2 border-[#141413] bg-[#f1efe9] font-mono text-[11px] uppercase tracking-wider text-[#4a4843]">
                <th className="px-4 py-3">Product</th>
                <th className="px-3 py-3">Grade</th>
                <th className="px-2 py-3 text-center">Format</th>
                <th className="px-2 py-3 text-center">Complete</th>
                <th className="px-2 py-3 text-center">UX</th>
                <th className="px-2 py-3 text-center">Speed</th>
                <th className="px-2 py-3 text-center">Parity</th>
                <th className="px-3 py-3">Typical Wait</th>
                <th className="px-3 py-3">Friction Flags</th>
                <th className="px-4 py-3 text-right">Portal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ece8df]">
              {company.products.map((entry) => {
                const { record, score } = entry;
                const vertical = verticalMap.get(record.vertical);
                return (
                  <tr key={record.slug} className="hover:bg-[#faf8f3]">
                    <td className="px-4 py-3.5">
                      <div className="flex items-start gap-2.5">
                        <ServiceMonogram
                          name={record.name}
                          domain={record.primary_domain}
                          size="sm"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Link
                              href={`/service/${record.slug}`}
                              className="font-semibold text-[#141413] hover:text-[#0f4c5c] hover:underline"
                            >
                              {record.name}
                            </Link>
                            {record.export_format.has_direct_portability_api && (
                              <span className="rounded-sm bg-[#0f4c5c]/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#0f4c5c]">
                                API
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#6e6a62]">
                            <span>{vertical?.shortName ?? record.vertical}</span>
                            <span>·</span>
                            <span className="font-mono">{record.primary_domain}</span>
                          </div>
                          <div className="mt-1">
                            <VerificationBadge
                              level={record.audit_metadata.verification_level}
                              compact
                            />
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3.5">
                      <GradeBadge
                        grade={score.grade}
                        score={score.compositeScore}
                        size="sm"
                      />
                    </td>
                    <td className="px-2 py-3.5 text-center">
                      <DimensionRatingCell dimension={score.dimensions.format} />
                    </td>
                    <td className="px-2 py-3.5 text-center">
                      <DimensionRatingCell dimension={score.dimensions.completeness} />
                    </td>
                    <td className="px-2 py-3.5 text-center">
                      <DimensionRatingCell dimension={score.dimensions.friction} />
                    </td>
                    <td className="px-2 py-3.5 text-center">
                      <DimensionRatingCell dimension={score.dimensions.speed} />
                    </td>
                    <td className="px-2 py-3.5 text-center">
                      <DimensionRatingCell dimension={score.dimensions.governance} />
                    </td>
                    <td className="px-3 py-3.5 font-mono text-xs text-[#4a4843]">
                      {formatSpeedBucket(record.delivery_sla.typical_speed_bucket)}
                    </td>
                    <td className="px-3 py-3.5">
                      <FrictionBadges flags={record.friction_flags} maxVisible={2} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {record.ccpa_scope.dsar_portal_url ? (
                        <a
                          href={record.ccpa_scope.dsar_portal_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-sm border border-[#dfdbd2] bg-white px-2.5 py-1 text-xs font-medium text-[#0f4c5c] hover:border-[#0f4c5c]"
                        >
                          <span>{record.ccpa_scope.export_portal_name ?? "Takeout"}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-xs text-[#6e6a62]">None</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
