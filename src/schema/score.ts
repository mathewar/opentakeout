import type { ServiceRecord, VerticalSlug } from "./service";

export type Grade = "A" | "B" | "C" | "D" | "F";
export type LetterGrade = Grade;

export type CRRatingTier = 1 | 2 | 3 | 4 | 5;

export type DimensionId =
  | "format"
  | "completeness"
  | "friction"
  | "speed"
  | "governance";

export interface CriterionBreakdown {
  criterion: string;
  earned: number;
  max: number;
  detail: string;
}

export interface DimensionScore {
  id: DimensionId;
  label: string;
  shortLabel: string;
  weightPercent: number;
  points: number;
  maxPoints: number;
  normalized: number;
  crTier: CRRatingTier;
  breakdown: CriterionBreakdown[];
}

export type HardCapCode =
  | "UNUSABLE_FORMAT_CAP"
  | "STATUTORY_BREACH_CAP"
  | "GOV_ID_CAP";

export interface HardCapApplied {
  code: HardCapCode;
  label: string;
  maxGrade: Grade;
  maxScore: number;
  reason: string;
}

export interface RemediationAction {
  dimension: DimensionId;
  action: string;
  pointGain: number;
  projectedScore: number;
  newGradeIfApplied: Grade;
  removesCap?: HardCapCode;
}

export interface ScoreResult {
  rawCompositeScore: number;
  compositeScore: number;
  grade: Grade;
  crTier: CRRatingTier;
  gradeLabel: string;
  appliedCaps: HardCapApplied[];
  dimensions: Record<DimensionId, DimensionScore>;
  remediationActions: RemediationAction[];
  pathToAGap: number;
}

export interface CompiledServiceEntry {
  record: ServiceRecord;
  score: ScoreResult;
  overallRank: number;
  verticalRank: number;
  verticalTotal: number;
}

export interface VerticalBenchmarkSummary {
  slug: VerticalSlug;
  count: number;
  meanScore: number;
  medianScore: number;
  medianGrade: Grade;
  gradeDistribution: Record<Grade, number>;
  machineReadablePct: number;
  frictionFlagPct: number;
  allUsParityPct: number;
  topServiceSlug: string;
  bottomServiceSlug: string;
}

export interface EcosystemSummary {
  totalServices: number;
  verifiedCount: number;
  pendingDeepAuditCount: number;
  medianScore: number;
  medianGrade: Grade;
  meanScore: number;
  machineReadablePct: number;
  frictionFlaggedPct: number;
  allUsParityPct: number;
  directApiCount: number;
  gradeDistribution: Record<Grade, number>;
}

export interface CompiledIndex {
  schemaVersion: string;
  generatedAt: string;
  license: {
    code: string;
    data: string;
  };
  summary: EcosystemSummary;
  verticalBenchmarks: VerticalBenchmarkSummary[];
  services: CompiledServiceEntry[];
}
