import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileCode2,
  GitPullRequest,
  Globe,
  Scale,
  ShieldAlert,
} from "lucide-react";
import { serviceRepository } from "@/lib/repository";
import {
  getServiceCanonicalUrl,
  getServiceEditPrUrl,
  SITE_CONFIG,
} from "@/lib/config";
import { getCompanyDisplayMeta } from "@/lib/companies";
import {
  formatExpiryWindow,
  formatSpeedBucket,
  FRICTION_FLAG_META,
} from "@/engine/scorer";
import type { DimensionId } from "@/schema/score";
import { GradeBadge, ServiceMonogram } from "@/components/GradeBadge";
import { RatingCircleIcon } from "@/components/RatingCircles";
import { VerificationBadge } from "@/components/VerificationBadge";
import { FrictionBadges } from "@/components/FrictionBadges";
import { DataCompletenessMatrix } from "@/components/DataCompletenessMatrix";
import { PathToAnACard } from "@/components/PathToAnACard";
import { ReportExperienceDrawer } from "@/components/ReportExperienceDrawer";
import { ScorecardActions } from "@/components/ScorecardActions";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return serviceRepository.getAllServices().map((entry) => ({
    slug: entry.record.slug,
  }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const entry = serviceRepository.getServiceBySlug(slug);
  if (!entry) {
    return { title: "Service Not Found" };
  }
  const { record, score } = entry;
  const title = `${record.name} Data Portability Scorecard: Grade ${score.grade} (${score.compositeScore}/100)`;
  const description = `${record.name} (${record.parent_company}) scores ${score.compositeScore}/100 (Grade ${score.grade}) in the US Data Portability Index. Typical export turnaround: ${formatSpeedBucket(record.delivery_sla.typical_speed_bucket)}.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [
        {
          url: `/api/og/${record.slug}`,
          width: 1200,
          height: 630,
          alt: `${record.name} OpenTakeout Scorecard — Grade ${score.grade} (${score.compositeScore}/100)`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`/api/og/${record.slug}`],
    },
  };
}

const DIMENSION_ORDER: DimensionId[] = [
  "format",
  "completeness",
  "friction",
  "speed",
  "governance",
];

function renderBoldMarkdown(line: string) {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-[#141413]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export default async function ServiceScorecardPage({ params }: PageProps) {
  const { slug } = await params;
  const entry = serviceRepository.getServiceBySlug(slug);
  if (!entry) notFound();

  const { record, score } = entry;
  const totalServices = serviceRepository.getAllServices().length;
  const vertical = serviceRepository.getVerticalBySlug(record.vertical);
  const companyMeta = getCompanyDisplayMeta(record.parent_company);
  const companyRollup = serviceRepository.getCompanyBySlug(companyMeta.slug);
  const peers = serviceRepository
    .getServicesByVertical(record.vertical)
    .filter((p) => p.record.slug !== record.slug)
    .slice(0, 3);
  const comparePeersHref = `/compare?s=${[
    record.slug,
    ...peers.slice(0, 2).map((p) => p.record.slug),
  ].join(",")}`;

  const isPendingDeepAudit =
    record.audit_metadata.verification_level === "pending_deep_audit";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: record.name,
    url: `https://${record.primary_domain}`,
    applicationCategory: vertical?.name ?? record.vertical,
    publisher: {
      "@type": "Organization",
      name: record.parent_company,
    },
    review: {
      "@type": "Review",
      author: {
        "@type": "Organization",
        name: SITE_CONFIG.name,
        url: SITE_CONFIG.siteUrl,
      },
      datePublished: record.audit_metadata.last_verified_date,
      url: getServiceCanonicalUrl(record.slug),
      reviewBody: `${record.name} earns Grade ${score.grade} (${score.compositeScore}/100) in the OpenTakeout US Data Portability Index. Typical export turnaround: ${formatSpeedBucket(
        record.delivery_sla.typical_speed_bucket
      )}.`,
      reviewRating: {
        "@type": "Rating",
        ratingValue: score.compositeScore,
        bestRating: 100,
        worstRating: 0,
      },
    },
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      {/* Breadcrumb bar */}
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-[#6e6a62]">
          <Link
            href="/"
            className="inline-flex items-center gap-1 font-medium text-[#141413] hover:text-[#0f4c5c]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All {totalServices} Products
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link
            href={`/?vertical=${record.vertical}`}
            className="hover:text-[#0f4c5c] hover:underline"
          >
            {vertical?.name ?? record.vertical}
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-[#141413]">{record.name}</span>
        </div>

        <ScorecardActions
          serviceSlug={record.slug}
          serviceName={record.name}
          grade={score.grade}
          score={score.compositeScore}
        />
      </div>

      {/* 1. SCORECARD HEADER */}
      <section className="rounded-sm border border-[#dfdbd2] bg-white p-6 shadow-[0_1px_2px_rgba(20,20,19,0.04)]">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
          <div className="flex items-start gap-4">
            <ServiceMonogram
              name={record.name}
              domain={record.primary_domain}
              size="lg"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-serif text-3xl font-bold tracking-tight text-[#141413]">
                  {record.name}
                </h1>
                <VerificationBadge
                  level={record.audit_metadata.verification_level}
                  verifiedDate={record.audit_metadata.last_verified_date}
                />
              </div>
              <p className="mt-1 text-sm text-[#57534e]">
                Operated by{" "}
                <Link
                  href={`/company/${companyMeta.slug}`}
                  className="font-semibold text-[#0f4c5c] hover:underline"
                >
                  {companyMeta.displayName}
                </Link>{" "}
                · <span className="font-mono text-xs">{record.primary_domain}</span>
                {record.ccpa_scope.export_portal_name && (
                  <>
                    {" "}
                    ·{" "}
                    <span className="font-mono text-xs text-[#4a4843]">
                      Portal: {record.ccpa_scope.export_portal_name}
                    </span>
                  </>
                )}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-sm border border-[#dfdbd2] bg-[#faf9f6] px-2 py-0.5 font-mono font-semibold text-[#141413]">
                  Ranks #{entry.verticalRank} of {entry.verticalTotal} in{" "}
                  {vertical?.shortName ?? record.vertical}
                </span>
                <span className="rounded-sm border border-[#dfdbd2] bg-[#faf9f6] px-2 py-0.5 font-mono text-[#4a4843]">
                  Overall #{entry.overallRank} / {totalServices}
                </span>
                <span className="rounded-sm border border-[#dfdbd2] bg-[#faf9f6] px-2 py-0.5 font-mono text-[#4a4843]">
                  {score.gradeLabel}
                </span>
                {companyRollup && companyRollup.productCount > 1 && (
                  <Link
                    href={`/company/${companyMeta.slug}`}
                    className="rounded-sm border border-[#0f4c5c]/30 bg-[#eaf3f5] px-2 py-0.5 font-mono font-semibold text-[#0f4c5c] hover:bg-[#0f4c5c] hover:text-white transition-colors"
                  >
                    All {companyRollup.productCount} {companyMeta.shortName} Products →
                  </Link>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-start gap-2 md:items-end">
            <GradeBadge
              grade={score.grade}
              score={score.compositeScore}
              size="lg"
              showMax
            />
            {score.appliedCaps.length > 0 && (
              <span className="font-mono text-[11px] text-[#991b1b]">
                Raw score {score.rawCompositeScore}/100 capped at {score.compositeScore}
              </span>
            )}
          </div>
        </div>

        {/* Hard Cap Override Banner */}
        {score.appliedCaps.length > 0 && (
          <div className="mt-5 rounded-sm border border-[#b91c1c]/35 bg-[#fdecec] p-4">
            <div className="flex items-start gap-2.5">
              <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0 text-[#991b1b]" />
              <div>
                <h2 className="text-sm font-bold text-[#991b1b]">
                  Hard-Cap Guardrail Triggered ({score.appliedCaps.length})
                </h2>
                <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-[#7f1d1d]">
                  {score.appliedCaps.map((cap) => (
                    <li key={cap.code}>
                      <strong>{cap.label}:</strong> {cap.reason}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Quick Facts Strip */}
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#ece8df] pt-5 sm:grid-cols-4">
          <QuickFact
            icon={<Clock className="h-4 w-4 text-[#0f4c5c]" />}
            label="Typical Wait"
            value={formatSpeedBucket(record.delivery_sla.typical_speed_bucket)}
            sub={`Claims max ${record.delivery_sla.statutory_max_days_claimed}d`}
          />
          <QuickFact
            icon={<FileCode2 className="h-4 w-4 text-[#0f4c5c]" />}
            label="Archive Formats"
            value={record.export_format.file_formats
              .map((f) => (f === "MEDIA_ORIGINAL" ? "MEDIA" : f))
              .join(", ")}
            sub={`Container: ${record.export_format.container_format}`}
          />
          <QuickFact
            icon={<Globe className="h-4 w-4 text-[#0f4c5c]" />}
            label="US Parity"
            value={
              record.governance.geographic_parity === "all_us_users"
                ? "All US Users"
                : record.governance.geographic_parity === "state_gated_only"
                  ? "CA / State-Gated"
                  : "Blocked"
            }
            sub={formatExpiryWindow(record.delivery_sla.download_link_expiry_hours)}
          />
          <QuickFact
            icon={<ShieldAlert className="h-4 w-4 text-[#0f4c5c]" />}
            label="Friction Flags"
            value={
              record.friction_flags.length === 0
                ? "0 Flags"
                : `${record.friction_flags.length} Flag${record.friction_flags.length > 1 ? "s" : ""}`
            }
            sub={
              record.request_flow.supports_selective_categories
                ? "Selective categories supported"
                : "Monolithic archive only"
            }
          />
        </div>
      </section>

      <div className="mt-6 space-y-6">
        {/* 2. "HOW TO GET YOUR DATA" ACTION CARD */}
        <section className="rounded-sm border border-[#dfdbd2] bg-white p-6">
          <div className="flex flex-col justify-between gap-4 border-b border-[#ece8df] pb-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-serif text-xl font-bold text-[#141413]">
                How to Get Your Data
              </h2>
              <p className="mt-1 text-sm text-[#57534e]">
                Direct path to request your CCPA/CPRA takeout archive from {record.name}.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {record.ccpa_scope.dsar_portal_url && (
                <a
                  href={record.ccpa_scope.dsar_portal_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-sm bg-[#141413] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0f4c5c] transition-colors"
                >
                  <span>Open {record.name} Takeout Portal</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              <Link
                href={comparePeersHref}
                className="no-print inline-flex items-center gap-1.5 rounded-sm border border-[#dfdbd2] bg-white px-3 py-2.5 text-xs font-semibold text-[#141413] hover:border-[#141413]"
              >
                <Scale className="h-3.5 w-3.5" />
                Compare with Peers
              </Link>
            </div>
          </div>

          {/* Breadcrumb UI Path */}
          {record.request_flow.navigation_path.length > 0 && (
            <div className="mt-4 rounded-sm border border-[#ece8df] bg-[#faf9f6] px-4 py-3">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6e6a62]">
                Navigation Path After Sign-In
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#141413]">
                {record.request_flow.navigation_path.map((step, idx) => (
                  <span key={`${step}-${idx}`} className="inline-flex items-center gap-1.5">
                    {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-[#6e6a62]" />}
                    <span className="rounded-sm border border-[#dfdbd2] bg-white px-2 py-0.5">
                      {step}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Numbered Steps */}
          <ol className="mt-4 space-y-2.5">
            {record.request_flow.steps_markdown.map((step, idx) => (
              <li key={idx} className="flex items-start gap-3 text-sm leading-relaxed text-[#4a4843]">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-sm bg-[#141413] font-mono text-[11px] font-bold text-white">
                  {idx + 1}
                </span>
                <span>{renderBoldMarkdown(step)}</span>
              </li>
            ))}
          </ol>

          {/* "Watch Out For" Friction Callout */}
          {record.friction_flags.length > 0 && (
            <div className="mt-5 rounded-sm border border-[#c05621]/35 bg-[#fdf0e8] p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-[#9c4221]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>Watch Out For</span>
              </div>
              <div className="mt-2">
                <FrictionBadges flags={record.friction_flags} maxVisible={8} size="md" />
              </div>
              <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-[#7c2d12]">
                {record.friction_flags.map((flag) => {
                  const meta = FRICTION_FLAG_META[flag];
                  let detail = meta.description;
                  if (
                    flag === "CONFIRMATION_EMAIL_TRAP" &&
                    record.request_flow.confirmation_window_hours
                  ) {
                    const days = Math.round(
                      record.request_flow.confirmation_window_hours / 24
                    );
                    detail = `${record.name} sends a secondary confirmation email that stalls your request until clicked (window: ${days} day${days > 1 ? "s" : ""} / ${record.request_flow.confirmation_window_hours}h).`;
                  }
                  return (
                    <li key={flag}>
                      <strong>{meta.label}:</strong> {detail}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>

        {/* 3. 5-DIMENSION RUBRIC BREAKDOWN */}
        <section className="rounded-sm border border-[#dfdbd2] bg-white p-6">
          <div className="border-b border-[#ece8df] pb-4">
            <h2 className="font-serif text-xl font-bold text-[#141413]">
              5-Dimension Rubric Breakdown
            </h2>
            <p className="mt-1 text-sm text-[#57534e]">
              Deterministic 100-point scoring ledger showing exactly why {record.name} earned{" "}
              <strong className="font-mono text-[#141413]">
                {score.compositeScore} / 100 (Grade {score.grade})
              </strong>
              .
            </p>
          </div>

          <div className="mt-5 space-y-5">
            {DIMENSION_ORDER.map((dimId) => {
              const dim = score.dimensions[dimId];
              return (
                <div
                  key={dim.id}
                  className="rounded-sm border border-[#ece8df] bg-[#faf9f6] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <RatingCircleIcon tier={dim.crTier} size={22} />
                      <div>
                        <h3 className="text-sm font-bold text-[#141413]">
                          {dim.label}
                        </h3>
                        <span className="font-mono text-[11px] text-[#6e6a62]">
                          Weight: {dim.weightPercent}% of composite score
                        </span>
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <span className="text-base font-bold tabular-nums text-[#141413]">
                        {dim.points} / {dim.maxPoints} pts
                      </span>
                      <span className="ml-2 text-xs text-[#6e6a62]">
                        ({dim.normalized}%)
                      </span>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#e5e1d8]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${dim.normalized}%`,
                        backgroundColor:
                          dim.crTier >= 4
                            ? "#146c43"
                            : dim.crTier === 3
                              ? "#b7791f"
                              : dim.crTier === 2
                                ? "#c05621"
                                : "#b91c1c",
                      }}
                    />
                  </div>

                  {/* Criterion rows */}
                  <ul className="mt-3 divide-y divide-[#ece8df] text-xs">
                    {dim.breakdown.map((crit) => (
                      <li
                        key={crit.criterion}
                        className="flex flex-col justify-between gap-1 py-2 sm:flex-row sm:items-center"
                      >
                        <div>
                          <span className="font-semibold text-[#141413]">
                            {crit.criterion}:
                          </span>{" "}
                          <span className="text-[#57534e]">{crit.detail}</span>
                        </div>
                        <span className="shrink-0 font-mono font-semibold tabular-nums text-[#141413]">
                          {crit.max === 0 ? "N/A" : `${crit.earned} / ${crit.max}`}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. DATA COMPLETENESS MATRIX */}
        <DataCompletenessMatrix
          completeness={record.completeness}
          isPendingDeepAudit={isPendingDeepAudit}
        />

        {/* 5. PATH TO AN A PRESSURE CARD */}
        <PathToAnACard
          serviceSlug={record.slug}
          serviceName={record.name}
          score={score}
        />

        {/* 6. AUDIT TRAIL & CORRECTION ACTION */}
        <section className="rounded-sm border border-[#dfdbd2] bg-white p-6">
          <div className="flex flex-col justify-between gap-4 border-b border-[#ece8df] pb-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-serif text-xl font-bold text-[#141413]">
                Audit Trail &amp; Corrections
              </h2>
              <p className="mt-1 text-sm text-[#57534e]">
                Last verified on{" "}
                <span className="font-mono font-medium text-[#141413]">
                  {record.audit_metadata.last_verified_date}
                </span>{" "}
                · Source record:{" "}
                <code className="font-mono text-xs text-[#0f4c5c]">
                  data/services/{record.slug}.json
                </code>
              </p>
            </div>
            <div className="no-print flex flex-wrap items-center gap-2">
              <a
                href={getServiceEditPrUrl(record.slug)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-sm border border-[#141413] bg-white px-3 py-2 text-xs font-semibold text-[#141413] hover:bg-[#141413] hover:text-white transition-colors"
              >
                <GitPullRequest className="h-3.5 w-3.5" />
                <span>Suggest Policy Update (GitHub PR)</span>
              </a>
              <ReportExperienceDrawer
                serviceSlug={record.slug}
                serviceName={record.name}
              />
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#6e6a62]">
                Primary Documentation Sources
              </h3>
              <ul className="mt-2 space-y-1.5 text-sm">
                {record.audit_metadata.sources.map((src) => (
                  <li key={src.url}>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#0f4c5c] hover:underline"
                    >
                      <span>{src.title}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </li>
                ))}
                {record.export_format.portability_api_docs_url && (
                  <li>
                    <a
                      href={record.export_format.portability_api_docs_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#0f4c5c] hover:underline"
                    >
                      <span>Direct Portability / Developer API Docs</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </li>
                )}
              </ul>
            </div>

            <div>
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#6e6a62]">
                CCPA / CPRA Statutory Scope
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#57534e]">
                Qualifying basis:{" "}
                <span className="font-mono text-[#141413]">
                  {record.ccpa_scope.qualifying_basis.join(", ")}
                </span>
                . Privacy policy:{" "}
                <a
                  href={record.ccpa_scope.privacy_policy_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#0f4c5c] underline"
                >
                  View Notice ↗
                </a>
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function QuickFact({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="rounded-sm border border-[#ece8df] bg-[#faf9f6] p-3">
      <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6e6a62]">
        {icon}
        <span>{label}</span>
      </div>
      <div className="mt-1 text-sm font-bold text-[#141413]">{value}</div>
      <div className="mt-0.5 text-[11px] text-[#6e6a62]">{sub}</div>
    </div>
  );
}
