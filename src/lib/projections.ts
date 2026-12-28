import type {
  CompiledServiceEntry,
  CRRatingTier,
  DimensionId,
  DimensionScore,
  Grade,
} from "@/schema/score";
import type {
  DataLayerCoverage,
  FileFormat,
  FrictionFlag,
  ServiceRecord,
  VerticalMeta,
  VerticalSlug,
} from "@/schema/service";
import { getCompanyDisplayMeta } from "./companies";

/**
 * Minimal dimension shape required by RatingCircles and table sorting.
 * Structurally compatible with full `DimensionScore` while omitting verbose breakdown text.
 */
export interface LeanDimensionScore {
  id: DimensionId;
  label: string;
  points: number;
  maxPoints: number;
  normalized: number;
  crTier: CRRatingTier;
}

export interface LeanDimensions {
  format: LeanDimensionScore;
  completeness: LeanDimensionScore;
  friction: LeanDimensionScore;
  speed: LeanDimensionScore;
  governance: LeanDimensionScore;
}

/**
 * Ultra-lean projection for the homepage `/` leaderboard (~95% smaller than full CompiledServiceEntry).
 */
export interface LeaderboardServiceItem {
  slug: string;
  name: string;
  parentCompany: string;
  companySlug: string;
  companyShortName: string;
  primaryDomain: string;
  vertical: VerticalSlug;
  overallRank: number;
  grade: Grade;
  compositeScore: number;
  appliedCapMaxGrade: Grade | null;
  dimensions: LeanDimensions;
  typicalSpeedBucket: ServiceRecord["delivery_sla"]["typical_speed_bucket"];
  typicalHoursMax: number;
  statutoryMaxDays: number;
  fileFormats: FileFormat[];
  primaryTier: ServiceRecord["export_format"]["primary_tier"];
  hasDirectPortabilityApi: boolean;
  geographicParity: ServiceRecord["governance"]["geographic_parity"];
  requiresSecondaryEmailConfirmation: boolean;
  frictionFlags: FrictionFlag[];
  dsarPortalUrl: string | null;
  verificationLevel: ServiceRecord["audit_metadata"]["verification_level"];
  /** Precomputed lowercase search haystack for sub-millisecond client filtering. */
  searchText: string;
}

/**
 * Lean projection for `/compare` (~94% smaller than full CompiledServiceEntry),
 * retaining every field displayed in the matrix and exported to Comparison CSV.
 */
export interface CompareServiceItem {
  slug: string;
  name: string;
  parentCompany: string;
  primaryDomain: string;
  vertical: VerticalSlug;
  usRankTier: ServiceRecord["us_rank_tier"];
  overallRank: number;
  verticalRank: number;
  verticalTotal: number;
  grade: Grade;
  compositeScore: number;
  rawCompositeScore: number;
  crTier: CRRatingTier;
  appliedCapCodes: string[];
  dimensions: LeanDimensions;
  primaryTier: ServiceRecord["export_format"]["primary_tier"];
  containerFormat: ServiceRecord["export_format"]["container_format"];
  fileFormats: FileFormat[];
  hasDirectPortabilityApi: boolean;
  supportsSelectiveCategories: boolean;
  intakeMechanism: ServiceRecord["request_flow"]["intake_mechanism"];
  verificationMethod: ServiceRecord["request_flow"]["verification_method"];
  requiresSecondaryEmailConfirmation: boolean;
  typicalSpeedBucket: ServiceRecord["delivery_sla"]["typical_speed_bucket"];
  statutoryMaxDays: number;
  downloadLinkExpiryHours: number | null;
  layerA: DataLayerCoverage;
  layerB: DataLayerCoverage;
  layerC: DataLayerCoverage;
  layerD: DataLayerCoverage;
  geographicParity: ServiceRecord["governance"]["geographic_parity"];
  frictionFlags: FrictionFlag[];
  verificationLevel: ServiceRecord["audit_metadata"]["verification_level"];
  lastVerifiedDate: string;
  dsarPortalUrl: string | null;
  privacyPolicyUrl: string;
}

function toLeanDimension(dim: DimensionScore): LeanDimensionScore {
  return {
    id: dim.id,
    label: dim.label,
    points: dim.points,
    maxPoints: dim.maxPoints,
    normalized: dim.normalized,
    crTier: dim.crTier,
  };
}

function toLeanDimensions(dims: CompiledServiceEntry["score"]["dimensions"]): LeanDimensions {
  return {
    format: toLeanDimension(dims.format),
    completeness: toLeanDimension(dims.completeness),
    friction: toLeanDimension(dims.friction),
    speed: toLeanDimension(dims.speed),
    governance: toLeanDimension(dims.governance),
  };
}

export function toLeaderboardItem(
  entry: CompiledServiceEntry,
  verticalMap: Map<VerticalSlug, VerticalMeta>
): LeaderboardServiceItem {
  const { record, score } = entry;
  const companyMeta = getCompanyDisplayMeta(record.parent_company);
  const vertical = verticalMap.get(record.vertical);

  return {
    slug: record.slug,
    name: record.name,
    parentCompany: record.parent_company,
    companySlug: companyMeta.slug,
    companyShortName: companyMeta.shortName,
    primaryDomain: record.primary_domain,
    vertical: record.vertical,
    overallRank: entry.overallRank,
    grade: score.grade,
    compositeScore: score.compositeScore,
    appliedCapMaxGrade: score.appliedCaps[0]?.maxGrade ?? null,
    dimensions: toLeanDimensions(score.dimensions),
    typicalSpeedBucket: record.delivery_sla.typical_speed_bucket,
    typicalHoursMax: record.delivery_sla.typical_hours_max,
    statutoryMaxDays: record.delivery_sla.statutory_max_days_claimed,
    fileFormats: record.export_format.file_formats,
    primaryTier: record.export_format.primary_tier,
    hasDirectPortabilityApi: record.export_format.has_direct_portability_api,
    geographicParity: record.governance.geographic_parity,
    requiresSecondaryEmailConfirmation:
      record.request_flow.requires_secondary_email_confirmation,
    frictionFlags: record.friction_flags,
    dsarPortalUrl: record.ccpa_scope.dsar_portal_url,
    verificationLevel: record.audit_metadata.verification_level,
    searchText: [
      record.name,
      record.parent_company,
      companyMeta.shortName,
      record.primary_domain,
      record.slug,
      vertical?.shortName ?? "",
      vertical?.name ?? "",
    ]
      .join(" ")
      .toLowerCase(),
  };
}

export function toCompareItem(entry: CompiledServiceEntry): CompareServiceItem {
  const { record, score } = entry;

  return {
    slug: record.slug,
    name: record.name,
    parentCompany: record.parent_company,
    primaryDomain: record.primary_domain,
    vertical: record.vertical,
    usRankTier: record.us_rank_tier,
    overallRank: entry.overallRank,
    verticalRank: entry.verticalRank,
    verticalTotal: entry.verticalTotal,
    grade: score.grade,
    compositeScore: score.compositeScore,
    rawCompositeScore: score.rawCompositeScore,
    crTier: score.crTier,
    appliedCapCodes: score.appliedCaps.map((c) => c.code),
    dimensions: toLeanDimensions(score.dimensions),
    primaryTier: record.export_format.primary_tier,
    containerFormat: record.export_format.container_format,
    fileFormats: record.export_format.file_formats,
    hasDirectPortabilityApi: record.export_format.has_direct_portability_api,
    supportsSelectiveCategories: record.request_flow.supports_selective_categories,
    intakeMechanism: record.request_flow.intake_mechanism,
    verificationMethod: record.request_flow.verification_method,
    requiresSecondaryEmailConfirmation:
      record.request_flow.requires_secondary_email_confirmation,
    typicalSpeedBucket: record.delivery_sla.typical_speed_bucket,
    statutoryMaxDays: record.delivery_sla.statutory_max_days_claimed,
    downloadLinkExpiryHours: record.delivery_sla.download_link_expiry_hours,
    layerA: record.completeness.layer_a_provided_content,
    layerB: record.completeness.layer_b_transactional_history,
    layerC: record.completeness.layer_c_metadata_graph,
    layerD: record.completeness.layer_d_inferred_and_ai,
    geographicParity: record.governance.geographic_parity,
    frictionFlags: record.friction_flags,
    verificationLevel: record.audit_metadata.verification_level,
    lastVerifiedDate: record.audit_metadata.last_verified_date,
    dsarPortalUrl: record.ccpa_scope.dsar_portal_url,
    privacyPolicyUrl: record.ccpa_scope.privacy_policy_url,
  };
}
