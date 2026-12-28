import type { CompiledServiceEntry } from "@/schema/score";
import { formatExpiryWindow, formatSpeedBucket } from "./scorer";

export const CSV_HEADERS = [
  "overall_rank",
  "slug",
  "name",
  "parent_company",
  "primary_domain",
  "vertical",
  "vertical_rank",
  "us_rank_tier",
  "grade",
  "composite_score",
  "raw_composite_score",
  "cr_tier",
  "format_points",
  "completeness_points",
  "friction_points",
  "speed_points",
  "governance_points",
  "applied_caps",
  "primary_format_tier",
  "container_format",
  "file_formats",
  "has_direct_portability_api",
  "supports_selective_categories",
  "intake_mechanism",
  "verification_method",
  "requires_secondary_email_confirmation",
  "typical_wait",
  "statutory_max_days_claimed",
  "download_link_expiry",
  "geographic_parity",
  "friction_flags",
  "verification_level",
  "last_verified_date",
  "dsar_portal_url",
  "privacy_policy_url",
] as const;

export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function serializeEntriesToCsv(entries: CompiledServiceEntry[]): string {
  const lines: string[] = [CSV_HEADERS.join(",")];

  for (const entry of entries) {
    const { record, score } = entry;
    const row = [
      entry.overallRank,
      record.slug,
      record.name,
      record.parent_company,
      record.primary_domain,
      record.vertical,
      entry.verticalRank,
      record.us_rank_tier,
      score.grade,
      score.compositeScore,
      score.rawCompositeScore,
      score.crTier,
      score.dimensions.format.points,
      score.dimensions.completeness.points,
      score.dimensions.friction.points,
      score.dimensions.speed.points,
      score.dimensions.governance.points,
      score.appliedCaps.map((c) => c.code).join("|"),
      record.export_format.primary_tier,
      record.export_format.container_format,
      record.export_format.file_formats.join("|"),
      record.export_format.has_direct_portability_api,
      record.request_flow.supports_selective_categories,
      record.request_flow.intake_mechanism,
      record.request_flow.verification_method,
      record.request_flow.requires_secondary_email_confirmation,
      formatSpeedBucket(record.delivery_sla.typical_speed_bucket),
      record.delivery_sla.statutory_max_days_claimed,
      formatExpiryWindow(record.delivery_sla.download_link_expiry_hours),
      record.governance.geographic_parity,
      record.friction_flags.join("|"),
      record.audit_metadata.verification_level,
      record.audit_metadata.last_verified_date,
      record.ccpa_scope.dsar_portal_url ?? "",
      record.ccpa_scope.privacy_policy_url,
    ];
    lines.push(row.map(escapeCsvCell).join(","));
  }

  return `${lines.join("\n")}\n`;
}

export function serializeCompareItemsToCsv(
  items: import("@/lib/projections").CompareServiceItem[]
): string {
  const lines: string[] = [CSV_HEADERS.join(",")];

  for (const item of items) {
    const row = [
      item.overallRank,
      item.slug,
      item.name,
      item.parentCompany,
      item.primaryDomain,
      item.vertical,
      item.verticalRank,
      item.usRankTier,
      item.grade,
      item.compositeScore,
      item.rawCompositeScore,
      item.crTier,
      item.dimensions.format.points,
      item.dimensions.completeness.points,
      item.dimensions.friction.points,
      item.dimensions.speed.points,
      item.dimensions.governance.points,
      item.appliedCapCodes.join("|"),
      item.primaryTier,
      item.containerFormat,
      item.fileFormats.join("|"),
      item.hasDirectPortabilityApi,
      item.supportsSelectiveCategories,
      item.intakeMechanism,
      item.verificationMethod,
      item.requiresSecondaryEmailConfirmation,
      formatSpeedBucket(item.typicalSpeedBucket),
      item.statutoryMaxDays,
      formatExpiryWindow(item.downloadLinkExpiryHours),
      item.geographicParity,
      item.frictionFlags.join("|"),
      item.verificationLevel,
      item.lastVerifiedDate,
      item.dsarPortalUrl ?? "",
      item.privacyPolicyUrl,
    ];
    lines.push(row.map(escapeCsvCell).join(","));
  }

  return `${lines.join("\n")}\n`;
}
