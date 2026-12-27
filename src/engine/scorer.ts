import type {
  DataLayerCoverage,
  FrictionFlag,
  ServiceRecord,
  VerticalSlug,
} from "@/schema/service";
import type {
  CompiledServiceEntry,
  CRRatingTier,
  CriterionBreakdown,
  DimensionId,
  DimensionScore,
  EcosystemSummary,
  Grade,
  HardCapApplied,
  RemediationAction,
  ScoreResult,
  VerticalBenchmarkSummary,
} from "@/schema/score";

export const GRADE_THRESHOLDS: ReadonlyArray<{
  min: number;
  grade: Grade;
  crTier: CRRatingTier;
  label: string;
}> = [
  { min: 85, grade: "A", crTier: 5, label: "Exemplary Portability" },
  { min: 70, grade: "B", crTier: 4, label: "Good / Usable" },
  { min: 55, grade: "C", crTier: 3, label: "Compliant but Friction-Heavy" },
  { min: 40, grade: "D", crTier: 2, label: "Hostile / Bare-Minimum Compliance" },
  { min: 0, grade: "F", crTier: 1, label: "Broken or Non-Compliant" },
];

export const FRICTION_FLAG_META: Record<
  FrictionFlag,
  { label: string; shortLabel: string; description: string; severity: "high" | "medium" }
> = {
  CONFIRMATION_EMAIL_TRAP: {
    label: "Confirmation Email Trap",
    shortLabel: "Confirm Email Trap",
    description:
      "Request silently stalls until a delayed secondary confirmation link sent via email is clicked.",
    severity: "high",
  },
  SHORT_LINK_EXPIRY: {
    label: "Short Link Expiry",
    shortLabel: "Short Expiry",
    description:
      "Download link expires within 24 hours, forcing users to restart the entire request if missed.",
    severity: "medium",
  },
  CA_RESIDENTS_ONLY: {
    label: "State-Gated Access",
    shortLabel: "CA/State Gated",
    description:
      "Restricts self-service takeout strictly to users attesting California or covered-state residency.",
    severity: "high",
  },
  GOV_ID_REQUIRED: {
    label: "Government ID Required",
    shortLabel: "Gov ID Gate",
    description:
      "Demands uploading a government photo ID scan even when signed into an authenticated account.",
    severity: "high",
  },
  TRUNCATED_HISTORY: {
    label: "Truncated History",
    shortLabel: "Truncated History",
    description:
      "Artificially caps exported transaction, message, or activity logs instead of full account history.",
    severity: "medium",
  },
  PDF_FLAT_DUMP: {
    label: "Flat PDF Dump",
    shortLabel: "PDF Dump",
    description:
      "Delivers tabular records trapped inside static, non-parseable PDF documents.",
    severity: "high",
  },
  NO_SELECTIVE_EXPORT: {
    label: "No Selective Export",
    shortLabel: "All-or-Nothing",
    description:
      "Forces a monolithic archive download without letting users pick specific categories or date ranges.",
    severity: "medium",
  },
  OMITS_INFERRED_DATA: {
    label: "Omits Inferred / AI Data",
    shortLabel: "Omits Inferences",
    description:
      "Withholds algorithmic ad profiles, preference inferences, or saved AI assistant memories.",
    severity: "medium",
  },
};

export function scoreToGrade(score: number): Grade {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  for (const tier of GRADE_THRESHOLDS) {
    if (clamped >= tier.min) return tier.grade;
  }
  return "F";
}

export function scoreToCrTier(score: number): CRRatingTier {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  for (const tier of GRADE_THRESHOLDS) {
    if (clamped >= tier.min) return tier.crTier;
  }
  return 1;
}

export function gradeToLabel(grade: Grade): string {
  const found = GRADE_THRESHOLDS.find((t) => t.grade === grade);
  return found ? found.label : "Broken or Non-Compliant";
}

function scoreFormatDimension(record: ServiceRecord): DimensionScore {
  const breakdown: CriterionBreakdown[] = [];
  const tierMap: Record<
    ServiceRecord["export_format"]["primary_tier"],
    { pts: number; detail: string }
  > = {
    structured_documented: {
      pts: 18,
      detail: "Documented machine-readable structured format (JSON, CSV, SQLite, or open domain standard)",
    },
    dual_undocumented: {
      pts: 12,
      detail: "Dual HTML + structured JSON/CSV toggle, but schemas are undocumented or inconsistent",
    },
    html_only: {
      pts: 6,
      detail: "Static HTML-only archive requiring scraping/parsing for machine reuse",
    },
    pdf_only: {
      pts: 2,
      detail: "Flat PDF or proprietary binary dump not readily machine-parseable",
    },
    none: {
      pts: 0,
      detail: "No digital export format provided",
    },
  };

  const primary = tierMap[record.export_format.primary_tier];
  breakdown.push({
    criterion: "Primary Export Format",
    earned: primary.pts,
    max: 18,
    detail: primary.detail,
  });

  const readmePts = record.export_format.has_data_dictionary_readme ? 2 : 0;
  breakdown.push({
    criterion: "Schema README / Data Dictionary",
    earned: readmePts,
    max: 2,
    detail: record.export_format.has_data_dictionary_readme
      ? "Includes README or data dictionary explaining exported files and fields"
      : "No machine schema documentation or README bundled with archive",
  });

  const selectivePts = record.request_flow.supports_selective_categories ? 2 : 0;
  breakdown.push({
    criterion: "Granular / Selective Export",
    earned: selectivePts,
    max: 2,
    detail: record.request_flow.supports_selective_categories
      ? "Supports selecting individual data categories or date ranges"
      : "Monolithic all-or-nothing archive export only",
  });

  const apiPts = record.export_format.has_direct_portability_api ? 3 : 0;
  breakdown.push({
    criterion: "Direct Portability API / Live Transfer",
    earned: apiPts,
    max: 3,
    detail: record.export_format.has_direct_portability_api
      ? "Offers user-authorized OAuth Data Portability API or DTI direct transfer"
      : "No direct user-authorized portability API or service-to-service transfer",
  });

  const points = primary.pts + readmePts + selectivePts + apiPts;
  const normalized = Math.round((points / 25) * 100);

  return {
    id: "format",
    label: "Format & Machine Readability",
    shortLabel: "Format",
    weightPercent: 25,
    points,
    maxPoints: 25,
    normalized,
    crTier: scoreToCrTier(normalized),
    breakdown,
  };
}

function layerPoints(
  coverage: DataLayerCoverage,
  fullPts: number,
  partialPts: number
): number | null {
  if (coverage === "not_applicable") return null;
  if (coverage === "full") return fullPts;
  if (coverage === "partial") return partialPts;
  return 0;
}

function scoreCompletenessDimension(record: ServiceRecord): DimensionScore {
  const layers: Array<{
    criterion: string;
    coverage: DataLayerCoverage;
    fullPts: number;
    partialPts: number;
    desc: Record<DataLayerCoverage, string>;
  }> = [
    {
      criterion: "Layer A — User-Provided Content & Profile",
      coverage: record.completeness.layer_a_provided_content,
      fullPts: 7,
      partialPts: 4,
      desc: {
        full: "Complete profile, authored content, and original-fidelity uploads",
        partial: "Partial content export, downsampled media, or metadata-only",
        excluded: "User-provided files or authored content omitted from archive",
        not_applicable: "Not applicable for this service category",
      },
    },
    {
      criterion: "Layer B — Transactional & Behavioral History",
      coverage: record.completeness.layer_b_transactional_history,
      fullPts: 8,
      partialPts: 4,
      desc: {
        full: "Full lifetime transaction, order, playback, or activity logs",
        partial: "Truncated lookback window (e.g., 12 months or partial activity logs)",
        excluded: "Core historical activity or transaction logs excluded",
        not_applicable: "Not applicable for this service category",
      },
    },
    {
      criterion: "Layer C — Account Graph & Operational Metadata",
      coverage: record.completeness.layer_c_metadata_graph,
      fullPts: 5,
      partialPts: 2,
      desc: {
        full: "Full social/contact graph, device sessions, and operational timestamps",
        partial: "Partial connection or session metadata exported",
        excluded: "Account graph and device/login metadata excluded",
        not_applicable: "Not applicable for this service category",
      },
    },
    {
      criterion: "Layer D — Inferred Profile, Preferences & AI Memory",
      coverage: record.completeness.layer_d_inferred_and_ai,
      fullPts: 5,
      partialPts: 2,
      desc: {
        full: "Ad targeting segments, preference profiles, or AI memories exported in structured form",
        partial: "Partially visible in account settings UI but omitted or summarized in archive",
        excluded: "Algorithmic inferences, ad profiles, or AI memories withheld",
        not_applicable: "Not applicable for this service category",
      },
    },
  ];

  let applicableEarned = 0;
  let applicableMax = 0;
  let hasNotApplicable = false;
  const breakdown: CriterionBreakdown[] = [];

  for (const layer of layers) {
    const pts = layerPoints(layer.coverage, layer.fullPts, layer.partialPts);
    if (pts === null) {
      hasNotApplicable = true;
      breakdown.push({
        criterion: layer.criterion,
        earned: 0,
        max: 0,
        detail: layer.desc.not_applicable,
      });
    } else {
      applicableEarned += pts;
      applicableMax += layer.fullPts;
      breakdown.push({
        criterion: layer.criterion,
        earned: pts,
        max: layer.fullPts,
        detail: layer.desc[layer.coverage],
      });
    }
  }

  const points =
    applicableMax === 0
      ? 0
      : hasNotApplicable
        ? Math.round((applicableEarned / applicableMax) * 25)
        : applicableEarned;
  const normalized = Math.round((points / 25) * 100);

  return {
    id: "completeness",
    label: "Data Completeness & Scope",
    shortLabel: "Completeness",
    weightPercent: 25,
    points,
    maxPoints: 25,
    normalized,
    crTier: scoreToCrTier(normalized),
    breakdown,
  };
}

function scoreFrictionDimension(record: ServiceRecord): DimensionScore {
  const breakdown: CriterionBreakdown[] = [];

  const intakeMap: Record<
    ServiceRecord["request_flow"]["intake_mechanism"],
    { pts: number; detail: string }
  > = {
    self_service_direct: {
      pts: 12,
      detail: "Authenticated self-service portal with direct deep link (<= 3 clicks after sign-in)",
    },
    self_service_buried: {
      pts: 8,
      detail: "Self-service web form buried behind support articles or multi-screen deflection flows",
    },
    manual_email_or_form: {
      pts: 4,
      detail: "Manual privacy web ticket or email workflow requiring support correspondence",
    },
    phone_or_mail_only: {
      pts: 0,
      detail: "Requires phone call or physical mail intake",
    },
    none: {
      pts: 0,
      detail: "No working CCPA/CPRA data export intake flow available",
    },
  };

  const intake = intakeMap[record.request_flow.intake_mechanism];
  breakdown.push({
    criterion: "Intake Mechanism",
    earned: intake.pts,
    max: 12,
    detail: intake.detail,
  });

  const verificationMap: Record<
    ServiceRecord["request_flow"]["verification_method"],
    { pts: number; detail: string }
  > = {
    session_and_2fa: {
      pts: 5,
      detail: "Standard authenticated session + password or 2FA re-prompt",
    },
    gov_id_required: {
      pts: 2,
      detail: "Forces government photo ID upload despite an active authenticated session",
    },
    notarized_affidavit: {
      pts: 0,
      detail: "Requires signed or notarized affidavit for standard account export",
    },
  };

  const verification = verificationMap[record.request_flow.verification_method];
  breakdown.push({
    criterion: "Verification Proportionality",
    earned: verification.pts,
    max: 5,
    detail: verification.detail,
  });

  const confirmPts = record.request_flow.requires_secondary_email_confirmation ? 0 : 3;
  breakdown.push({
    criterion: "Zero Confirmation-Trap Bonus",
    earned: confirmPts,
    max: 3,
    detail: record.request_flow.requires_secondary_email_confirmation
      ? `Requires clicking a secondary confirmation email${
          record.request_flow.confirmation_window_hours
            ? ` within ${record.request_flow.confirmation_window_hours}h`
            : ""
        } before export starts`
      : "Export begins processing immediately upon submission",
  });

  const points = intake.pts + verification.pts + confirmPts;
  const normalized = Math.round((points / 20) * 100);

  return {
    id: "friction",
    label: "Request Friction & Access UX",
    shortLabel: "UX Friction",
    weightPercent: 20,
    points,
    maxPoints: 20,
    normalized,
    crTier: scoreToCrTier(normalized),
    breakdown,
  };
}

function scoreSpeedDimension(record: ServiceRecord): DimensionScore {
  const breakdown: CriterionBreakdown[] = [];

  const speedMap: Record<
    ServiceRecord["delivery_sla"]["typical_speed_bucket"],
    { pts: number; detail: string }
  > = {
    instant_under_15m: {
      pts: 16,
      detail: "Instant / synchronous delivery (< 15 minutes)",
    },
    same_day_under_24h: {
      pts: 13,
      detail: "Same-day asynchronous delivery (15 minutes – 24 hours)",
    },
    multi_day_1_to_7d: {
      pts: 9,
      detail: "Multi-day queue processing (1 – 7 days)",
    },
    slow_8_to_30d: {
      pts: 5,
      detail: "Slow batch fulfillment (8 – 30 days)",
    },
    statutory_limit_31_to_45d: {
      pts: 2,
      detail: "Rides the 45-day CCPA statutory ceiling (31 – 45 days)",
    },
    extended_over_45d: {
      pts: 0,
      detail: "Exceeds 45 calendar days or routinely invokes 45-day extension",
    },
  };

  const speed = speedMap[record.delivery_sla.typical_speed_bucket];
  breakdown.push({
    criterion: "Typical Delivery Time",
    earned: speed.pts,
    max: 16,
    detail: speed.detail,
  });

  const expiry = record.delivery_sla.download_link_expiry_hours;
  let expiryPts = 0;
  let expiryDetail = "";
  if (expiry === null || expiry >= 168) {
    expiryPts = 4;
    expiryDetail =
      expiry === null
        ? "Persistent dashboard download with no aggressive expiry window"
        : `Download link remains valid for ${Math.round(expiry / 24)} days (>= 7 days)`;
  } else if (expiry >= 24) {
    expiryPts = 2;
    expiryDetail = `Short download window (${expiry} hours; under 7 days)`;
  } else {
    expiryPts = 0;
    expiryDetail = `Aggressive download expiry (${expiry} hours; under 24 hours)`;
  }

  breakdown.push({
    criterion: "Download Link Availability Window",
    earned: expiryPts,
    max: 4,
    detail: expiryDetail,
  });

  const points = speed.pts + expiryPts;
  const normalized = Math.round((points / 20) * 100);

  return {
    id: "speed",
    label: "Turnaround Speed & Window",
    shortLabel: "Speed",
    weightPercent: 20,
    points,
    maxPoints: 20,
    normalized,
    crTier: scoreToCrTier(normalized),
    breakdown,
  };
}

function scoreGovernanceDimension(record: ServiceRecord): DimensionScore {
  const breakdown: CriterionBreakdown[] = [];

  const parityMap: Record<
    ServiceRecord["governance"]["geographic_parity"],
    { pts: number; detail: string }
  > = {
    all_us_users: {
      pts: 6,
      detail: "Self-service export available equally to all US users regardless of state",
    },
    state_gated_only: {
      pts: 2,
      detail: "Geo-gates export rights strictly to California or covered-state residents",
    },
    blocked: {
      pts: 0,
      detail: "Blocks or rejects consumer portability requests despite CCPA scope",
    },
  };

  const parity = parityMap[record.governance.geographic_parity];
  breakdown.push({
    criterion: "Geographic Parity",
    earned: parity.pts,
    max: 6,
    detail: parity.detail,
  });

  const disclosurePts = record.governance.clear_category_disclosure ? 2 : 0;
  breakdown.push({
    criterion: "Clear Category Disclosure",
    earned: disclosurePts,
    max: 2,
    detail: record.governance.clear_category_disclosure
      ? "Privacy center clearly enumerates exported categories and statutory rights"
      : "Vague or legalese-heavy privacy center without clear exported data inventory",
  });

  const subBrandPts = record.governance.covers_all_sub_brands ? 2 : 0;
  breakdown.push({
    criterion: "Sub-Brand & Ecosystem Coverage",
    earned: subBrandPts,
    max: 2,
    detail: record.governance.covers_all_sub_brands
      ? "Covers account ecosystem without silent subsidiary exclusions or undisclosed cutoffs"
      : "Excludes subsidiary sub-brands or enforces undisclosed retention cutoffs",
  });

  const points = parity.pts + disclosurePts + subBrandPts;
  const normalized = Math.round((points / 10) * 100);

  return {
    id: "governance",
    label: "CCPA Parity & Governance",
    shortLabel: "Parity",
    weightPercent: 10,
    points,
    maxPoints: 10,
    normalized,
    crTier: scoreToCrTier(normalized),
    breakdown,
  };
}

function evaluateHardCaps(record: ServiceRecord): HardCapApplied[] {
  const caps: HardCapApplied[] = [];

  if (
    record.delivery_sla.typical_speed_bucket === "extended_over_45d" ||
    record.request_flow.intake_mechanism === "none" ||
    record.governance.geographic_parity === "blocked"
  ) {
    caps.push({
      code: "STATUTORY_BREACH_CAP",
      label: "Statutory Breach Cap (Max F)",
      maxGrade: "F",
      maxScore: 39,
      reason:
        record.request_flow.intake_mechanism === "none" ||
        record.governance.geographic_parity === "blocked"
          ? "No working CCPA/CPRA data export mechanism is available to consumers."
          : "Typical delivery turnaround exceeds the 45-day CCPA statutory ceiling.",
    });
  }

  if (
    record.export_format.primary_tier === "pdf_only" ||
    record.export_format.primary_tier === "none"
  ) {
    caps.push({
      code: "UNUSABLE_FORMAT_CAP",
      label: "Unusable Format Cap (Max D)",
      maxGrade: "D",
      maxScore: 54,
      reason:
        "PDF-only or absent digital exports fail machine-readable portability standards.",
    });
  }

  if (record.request_flow.verification_method === "gov_id_required") {
    caps.push({
      code: "GOV_ID_CAP",
      label: "Government ID Gate Cap (Max C)",
      maxGrade: "C",
      maxScore: 69,
      reason:
        "Requiring a government photo ID upload for logged-in account holders imposes disproportionate friction.",
    });
  }

  return caps;
}

function scoreCore(record: ServiceRecord): {
  rawCompositeScore: number;
  compositeScore: number;
  grade: Grade;
  crTier: CRRatingTier;
  gradeLabel: string;
  appliedCaps: HardCapApplied[];
  dimensions: Record<DimensionId, DimensionScore>;
} {
  const format = scoreFormatDimension(record);
  const completeness = scoreCompletenessDimension(record);
  const friction = scoreFrictionDimension(record);
  const speed = scoreSpeedDimension(record);
  const governance = scoreGovernanceDimension(record);

  const rawCompositeScore =
    format.points +
    completeness.points +
    friction.points +
    speed.points +
    governance.points;

  const appliedCaps = evaluateHardCaps(record);
  let compositeScore = rawCompositeScore;

  for (const cap of appliedCaps) {
    if (compositeScore > cap.maxScore) {
      compositeScore = cap.maxScore;
    }
  }

  const grade = scoreToGrade(compositeScore);
  const crTier = scoreToCrTier(compositeScore);

  return {
    rawCompositeScore,
    compositeScore,
    grade,
    crTier,
    gradeLabel: gradeToLabel(grade),
    appliedCaps,
    dimensions: {
      format,
      completeness,
      friction,
      speed,
      governance,
    },
  };
}

function generateRemediations(
  record: ServiceRecord,
  base: ReturnType<typeof scoreCore>
): RemediationAction[] {
  const candidates: Array<{
    dimension: DimensionId;
    action: string;
    removesCap?: HardCapApplied["code"];
    mutate: (r: ServiceRecord) => ServiceRecord;
  }> = [];

  // Format improvements
  if (record.export_format.primary_tier !== "structured_documented") {
    candidates.push({
      dimension: "format",
      action:
        record.export_format.primary_tier === "pdf_only" ||
        record.export_format.primary_tier === "none"
          ? "Replace PDF/missing output with documented JSON or CSV exports (lifts Unusable Format Cap)"
          : "Ship documented, consistently structured JSON/CSV schemas for all archive files",
      removesCap:
        record.export_format.primary_tier === "pdf_only" ||
        record.export_format.primary_tier === "none"
          ? "UNUSABLE_FORMAT_CAP"
          : undefined,
      mutate: (r) => ({
        ...r,
        export_format: {
          ...r.export_format,
          primary_tier: "structured_documented",
        },
      }),
    });
  }

  if (!record.export_format.has_data_dictionary_readme) {
    candidates.push({
      dimension: "format",
      action: "Bundle a README / data dictionary documenting archive files and column schemas",
      mutate: (r) => ({
        ...r,
        export_format: {
          ...r.export_format,
          has_data_dictionary_readme: true,
        },
      }),
    });
  }

  if (!record.request_flow.supports_selective_categories) {
    candidates.push({
      dimension: "format",
      action: "Add granular category or date-range selection to avoid monolithic archive downloads",
      mutate: (r) => ({
        ...r,
        request_flow: {
          ...r.request_flow,
          supports_selective_categories: true,
        },
      }),
    });
  }

  if (!record.export_format.has_direct_portability_api) {
    candidates.push({
      dimension: "format",
      action: "Expose an OAuth Data Portability API or DTI-aligned direct transfer connector",
      mutate: (r) => ({
        ...r,
        export_format: {
          ...r.export_format,
          has_direct_portability_api: true,
        },
      }),
    });
  }

  // Completeness improvements
  if (
    record.completeness.layer_a_provided_content !== "full" &&
    record.completeness.layer_a_provided_content !== "not_applicable"
  ) {
    candidates.push({
      dimension: "completeness",
      action: "Include complete original-fidelity user profile, posts, and uploaded files",
      mutate: (r) => ({
        ...r,
        completeness: { ...r.completeness, layer_a_provided_content: "full" },
      }),
    });
  }

  if (
    record.completeness.layer_b_transactional_history !== "full" &&
    record.completeness.layer_b_transactional_history !== "not_applicable"
  ) {
    candidates.push({
      dimension: "completeness",
      action: "Remove arbitrary lookback caps and export full lifetime transactional/activity history",
      mutate: (r) => ({
        ...r,
        completeness: { ...r.completeness, layer_b_transactional_history: "full" },
      }),
    });
  }

  if (
    record.completeness.layer_c_metadata_graph !== "full" &&
    record.completeness.layer_c_metadata_graph !== "not_applicable"
  ) {
    candidates.push({
      dimension: "completeness",
      action: "Export full account connection graph, device history, and operational timestamps",
      mutate: (r) => ({
        ...r,
        completeness: { ...r.completeness, layer_c_metadata_graph: "full" },
      }),
    });
  }

  if (
    record.completeness.layer_d_inferred_and_ai !== "full" &&
    record.completeness.layer_d_inferred_and_ai !== "not_applicable"
  ) {
    candidates.push({
      dimension: "completeness",
      action: "Export inferred preferences, ad segments, and saved AI memories as structured JSON",
      mutate: (r) => ({
        ...r,
        completeness: { ...r.completeness, layer_d_inferred_and_ai: "full" },
      }),
    });
  }

  // Friction improvements
  if (record.request_flow.intake_mechanism !== "self_service_direct") {
    candidates.push({
      dimension: "friction",
      action:
        record.request_flow.intake_mechanism === "none"
          ? "Launch an authenticated self-service takeout portal (lifts Statutory Breach Cap)"
          : "Provide a direct authenticated self-service export dashboard (<= 3 clicks after sign-in)",
      removesCap:
        record.request_flow.intake_mechanism === "none"
          ? "STATUTORY_BREACH_CAP"
          : undefined,
      mutate: (r) => ({
        ...r,
        request_flow: { ...r.request_flow, intake_mechanism: "self_service_direct" },
      }),
    });
  }

  if (record.request_flow.verification_method !== "session_and_2fa") {
    candidates.push({
      dimension: "friction",
      action:
        record.request_flow.verification_method === "gov_id_required"
          ? "Accept existing authenticated session + 2FA instead of government ID scans (lifts Max C Cap)"
          : "Replace notarized affidavit requirement with standard authenticated session + 2FA",
      removesCap:
        record.request_flow.verification_method === "gov_id_required"
          ? "GOV_ID_CAP"
          : undefined,
      mutate: (r) => ({
        ...r,
        request_flow: { ...r.request_flow, verification_method: "session_and_2fa" },
      }),
    });
  }

  if (record.request_flow.requires_secondary_email_confirmation) {
    candidates.push({
      dimension: "friction",
      action: "Remove secondary confirmation email gate so export jobs begin immediately",
      mutate: (r) => ({
        ...r,
        request_flow: {
          ...r.request_flow,
          requires_secondary_email_confirmation: false,
          confirmation_window_hours: null,
        },
      }),
    });
  }

  // Speed improvements
  if (record.delivery_sla.typical_speed_bucket !== "instant_under_15m") {
    const isBreach = record.delivery_sla.typical_speed_bucket === "extended_over_45d";
    const targetBucket =
      record.delivery_sla.typical_speed_bucket === "same_day_under_24h"
        ? "instant_under_15m"
        : "same_day_under_24h";
    candidates.push({
      dimension: "speed",
      action:
        targetBucket === "instant_under_15m"
          ? "Optimize export pipeline for synchronous / instant delivery (< 15 minutes)"
          : isBreach
            ? "Automate asynchronous fulfillment to same-day delivery (< 24h, lifts Statutory Breach Cap)"
            : "Automate export queue to deliver archives within 24 hours",
      removesCap: isBreach ? "STATUTORY_BREACH_CAP" : undefined,
      mutate: (r) => ({
        ...r,
        delivery_sla: { ...r.delivery_sla, typical_speed_bucket: targetBucket },
      }),
    });
  }

  if (
    record.delivery_sla.download_link_expiry_hours !== null &&
    record.delivery_sla.download_link_expiry_hours < 168
  ) {
    candidates.push({
      dimension: "speed",
      action: "Extend archive download link availability to at least 7 days (168 hours)",
      mutate: (r) => ({
        ...r,
        delivery_sla: { ...r.delivery_sla, download_link_expiry_hours: 168 },
      }),
    });
  }

  // Governance improvements
  if (record.governance.geographic_parity !== "all_us_users") {
    candidates.push({
      dimension: "governance",
      action: "Extend self-service export rights equally to all US users regardless of state",
      removesCap:
        record.governance.geographic_parity === "blocked"
          ? "STATUTORY_BREACH_CAP"
          : undefined,
      mutate: (r) => ({
        ...r,
        governance: { ...r.governance, geographic_parity: "all_us_users" },
      }),
    });
  }

  if (!record.governance.clear_category_disclosure) {
    candidates.push({
      dimension: "governance",
      action: "Publish a plain-language privacy center listing exact exported data categories",
      mutate: (r) => ({
        ...r,
        governance: { ...r.governance, clear_category_disclosure: true },
      }),
    });
  }

  if (!record.governance.covers_all_sub_brands) {
    candidates.push({
      dimension: "governance",
      action: "Unify subsidiary sub-brand data into the main account export without hidden cutoffs",
      mutate: (r) => ({
        ...r,
        governance: { ...r.governance, covers_all_sub_brands: true },
      }),
    });
  }

  const actions: RemediationAction[] = [];

  for (const candidate of candidates) {
    const simulated = scoreCore(candidate.mutate(record));
    const effectiveGain = simulated.compositeScore - base.compositeScore;
    const rawGain = simulated.rawCompositeScore - base.rawCompositeScore;
    const reportedGain = effectiveGain > 0 ? effectiveGain : rawGain;

    if (reportedGain > 0 || candidate.removesCap) {
      actions.push({
        dimension: candidate.dimension,
        action: candidate.action,
        pointGain: reportedGain,
        projectedScore: simulated.compositeScore,
        newGradeIfApplied: simulated.grade,
        removesCap: candidate.removesCap,
      });
    }
  }

  actions.sort((a, b) => {
    const capDiff = Number(Boolean(b.removesCap)) - Number(Boolean(a.removesCap));
    if (capDiff !== 0) return capDiff;
    if (b.pointGain !== a.pointGain) return b.pointGain - a.pointGain;
    return a.action.localeCompare(b.action);
  });

  return actions;
}

export function scoreService(record: ServiceRecord): ScoreResult {
  const core = scoreCore(record);
  const remediationActions = generateRemediations(record, core);
  const pathToAGap = core.compositeScore >= 85 ? 0 : 85 - core.compositeScore;

  return {
    ...core,
    remediationActions,
    pathToAGap,
  };
}

export function formatSpeedBucket(
  bucket: ServiceRecord["delivery_sla"]["typical_speed_bucket"]
): string {
  switch (bucket) {
    case "instant_under_15m":
      return "< 15 min";
    case "same_day_under_24h":
      return "< 24 hours";
    case "multi_day_1_to_7d":
      return "1 – 7 days";
    case "slow_8_to_30d":
      return "8 – 30 days";
    case "statutory_limit_31_to_45d":
      return "31 – 45 days";
    case "extended_over_45d":
      return "> 45 days";
  }
}

export function formatExpiryWindow(hours: number | null): string {
  if (hours === null) return "Persistent dashboard";
  if (hours < 24) return `${hours}h expiry`;
  if (hours < 168) return `${Math.round(hours / 24)}d (${hours}h)`;
  return `${Math.round(hours / 24)} days`;
}

export function isMachineReadable(record: ServiceRecord): boolean {
  return (
    record.export_format.primary_tier === "structured_documented" ||
    record.export_format.primary_tier === "dual_undocumented"
  );
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return Math.round((sorted[mid - 1] + sorted[mid]) / 2);
  }
  return sorted[mid];
}

export function compileServiceEntries(records: ServiceRecord[]): {
  entries: CompiledServiceEntry[];
  summary: EcosystemSummary;
  verticalBenchmarks: VerticalBenchmarkSummary[];
} {
  const scored = records.map((record) => ({
    record,
    score: scoreService(record),
  }));

  // Deterministic ranking: compositeScore desc, rawCompositeScore desc, verified first, name asc
  const verificationPriority: Record<
    ServiceRecord["audit_metadata"]["verification_level"],
    number
  > = {
    hands_on_tested: 3,
    policy_and_docs_verified: 2,
    pending_deep_audit: 1,
  };

  scored.sort((a, b) => {
    if (b.score.compositeScore !== a.score.compositeScore) {
      return b.score.compositeScore - a.score.compositeScore;
    }
    if (b.score.rawCompositeScore !== a.score.rawCompositeScore) {
      return b.score.rawCompositeScore - a.score.rawCompositeScore;
    }
    const vDiff =
      verificationPriority[b.record.audit_metadata.verification_level] -
      verificationPriority[a.record.audit_metadata.verification_level];
    if (vDiff !== 0) return vDiff;
    return a.record.name.localeCompare(b.record.name);
  });

  const byVertical = new Map<VerticalSlug, typeof scored>();
  for (const item of scored) {
    const list = byVertical.get(item.record.vertical) ?? [];
    list.push(item);
    byVertical.set(item.record.vertical, list);
  }

  const verticalRankMap = new Map<string, { rank: number; total: number }>();
  const verticalBenchmarks: VerticalBenchmarkSummary[] = [];

  for (const [slug, items] of byVertical.entries()) {
    items.forEach((item, idx) => {
      verticalRankMap.set(item.record.slug, { rank: idx + 1, total: items.length });
    });

    const scores = items.map((i) => i.score.compositeScore);
    const meanScore =
      Math.round((scores.reduce((acc, s) => acc + s, 0) / items.length) * 10) / 10;
    const medianScore = median(scores);
    const gradeDistribution: Record<Grade, number> = { A: 0, B: 0, C: 0, D: 0, F: 0 };
    let mrCount = 0;
    let flaggedCount = 0;
    let parityCount = 0;

    for (const item of items) {
      gradeDistribution[item.score.grade] += 1;
      if (isMachineReadable(item.record)) mrCount += 1;
      if (item.record.friction_flags.length > 0) flaggedCount += 1;
      if (item.record.governance.geographic_parity === "all_us_users") parityCount += 1;
    }

    verticalBenchmarks.push({
      slug,
      count: items.length,
      meanScore,
      medianScore,
      medianGrade: scoreToGrade(medianScore),
      gradeDistribution,
      machineReadablePct: Math.round((mrCount / items.length) * 100),
      frictionFlagPct: Math.round((flaggedCount / items.length) * 100),
      allUsParityPct: Math.round((parityCount / items.length) * 100),
      topServiceSlug: items[0].record.slug,
      bottomServiceSlug: items[items.length - 1].record.slug,
    });
  }

  verticalBenchmarks.sort((a, b) => b.meanScore - a.meanScore);

  const entries: CompiledServiceEntry[] = scored.map((item, idx) => {
    const vInfo = verticalRankMap.get(item.record.slug)!;
    return {
      record: item.record,
      score: item.score,
      overallRank: idx + 1,
      verticalRank: vInfo.rank,
      verticalTotal: vInfo.total,
    };
  });

  const allScores = entries.map((e) => e.score.compositeScore);
  const medianScore = median(allScores);
  const meanScore =
    entries.length > 0
      ? Math.round((allScores.reduce((acc, s) => acc + s, 0) / entries.length) * 10) / 10
      : 0;

  const gradeDistribution: Record<Grade, number> = { A: 0, B: 0, C: 0, D: 0, F: 0 };
  let verifiedCount = 0;
  let pendingDeepAuditCount = 0;
  let machineReadableCount = 0;
  let frictionFlaggedCount = 0;
  let allUsParityCount = 0;
  let directApiCount = 0;

  for (const entry of entries) {
    gradeDistribution[entry.score.grade] += 1;
    if (entry.record.audit_metadata.verification_level === "pending_deep_audit") {
      pendingDeepAuditCount += 1;
    } else {
      verifiedCount += 1;
    }
    if (isMachineReadable(entry.record)) machineReadableCount += 1;
    if (entry.record.friction_flags.length > 0) frictionFlaggedCount += 1;
    if (entry.record.governance.geographic_parity === "all_us_users") {
      allUsParityCount += 1;
    }
    if (entry.record.export_format.has_direct_portability_api) directApiCount += 1;
  }

  const total = entries.length || 1;
  const summary: EcosystemSummary = {
    totalServices: entries.length,
    verifiedCount,
    pendingDeepAuditCount,
    medianScore,
    medianGrade: scoreToGrade(medianScore),
    meanScore,
    machineReadablePct: Math.round((machineReadableCount / total) * 100),
    frictionFlaggedPct: Math.round((frictionFlaggedCount / total) * 100),
    allUsParityPct: Math.round((allUsParityCount / total) * 100),
    directApiCount,
    gradeDistribution,
  };

  return { entries, summary, verticalBenchmarks };
}
