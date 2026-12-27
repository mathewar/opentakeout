import { z } from "zod";

/**
 * Phase 2 Crowdsourced Telemetry Schemas
 * Mirrors `supabase/migrations/001_user_reports.sql`.
 */

export const ReportScopeEnum = z.enum(["full_archive", "selective_category"]);

export const ReportOutcomeEnum = z.enum([
  "delivered",
  "stalled_over_45d",
  "rejected_state_gate",
  "broken_portal",
  "incomplete_data",
  "confirm_email_missed",
  "link_expired",
]);

export const ZipManifestSummarySchema = z.object({
  fileCount: z.number().int().nonnegative(),
  totalBytes: z.number().int().nonnegative(),
  extensions: z.record(z.string(), z.number().int().nonnegative()),
  topLevelEntries: z.array(z.string()).max(100),
  structuralHash: z.string().min(8),
  inspectedLocallyAt: z.string().datetime(),
});

export type ZipManifestSummary = z.infer<typeof ZipManifestSummarySchema>;

export const UserExportReportInputSchema = z.object({
  service_slug: z.string().regex(/^[a-z0-9-]+$/),
  request_scope: ReportScopeEnum,
  user_us_state: z
    .string()
    .regex(/^[A-Z]{2}$/)
    .nullable()
    .optional(),
  outcome: ReportOutcomeEnum,
  turnaround_hours: z.number().nonnegative().max(4380).nullable(),
  observed_formats: z.array(z.string()).default([]),
  satisfaction_rating: z.number().int().min(1).max(5).optional(),
  client_zip_manifest_verified: z.boolean().default(false),
  zip_manifest_summary: ZipManifestSummarySchema.nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
});

export type UserExportReportInput = z.infer<typeof UserExportReportInputSchema>;

export interface UserExportReportRecord extends UserExportReportInput {
  id: string;
  submitted_at: string;
  trust_weight: number;
}

export interface CommunitySlaSummary {
  serviceSlug: string;
  reportCount60d: number;
  medianTurnaroundHours: number | null;
  failureRatePct: number;
  averageSatisfaction: number | null;
  slaDriftAlert: boolean;
  driftReason: string | null;
}

/**
 * Computes Phase 2 SLA drift alert status from verified reports in a 60-day window.
 * Triggers when >= 10 reports show median turnaround above the static ceiling OR > 25% failure rate.
 */
export function computeSlaDrift(
  serviceSlug: string,
  reports: UserExportReportRecord[],
  staticTypicalMaxHours: number
): CommunitySlaSummary {
  const count = reports.length;
  if (count === 0) {
    return {
      serviceSlug,
      reportCount60d: 0,
      medianTurnaroundHours: null,
      failureRatePct: 0,
      averageSatisfaction: null,
      slaDriftAlert: false,
      driftReason: null,
    };
  }

  const deliveredHours = reports
    .filter((r) => r.outcome === "delivered" && typeof r.turnaround_hours === "number")
    .map((r) => r.turnaround_hours as number)
    .sort((a, b) => a - b);

  let medianHours: number | null = null;
  if (deliveredHours.length > 0) {
    const mid = Math.floor(deliveredHours.length / 2);
    medianHours =
      deliveredHours.length % 2 === 0
        ? Math.round(((deliveredHours[mid - 1] + deliveredHours[mid]) / 2) * 10) / 10
        : deliveredHours[mid];
  }

  const failures = reports.filter((r) => r.outcome !== "delivered").length;
  const failureRatePct = Math.round((failures / count) * 100);

  const rated = reports.filter((r) => typeof r.satisfaction_rating === "number");
  const averageSatisfaction =
    rated.length > 0
      ? Math.round(
          (rated.reduce((sum, r) => sum + (r.satisfaction_rating ?? 0), 0) / rated.length) *
            10
        ) / 10
      : null;

  let slaDriftAlert = false;
  let driftReason: string | null = null;

  if (count >= 10) {
    if (failureRatePct > 25) {
      slaDriftAlert = true;
      driftReason = `${failureRatePct}% of recent community requests failed or stalled`;
    } else if (medianHours !== null && medianHours > staticTypicalMaxHours * 1.25) {
      slaDriftAlert = true;
      driftReason = `Community median turnaround (${medianHours}h) exceeds documented ceiling (${staticTypicalMaxHours}h)`;
    }
  }

  return {
    serviceSlug,
    reportCount60d: count,
    medianTurnaroundHours: medianHours,
    failureRatePct,
    averageSatisfaction,
    slaDriftAlert,
    driftReason,
  };
}
