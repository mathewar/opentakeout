import compiledIndexRaw from "@/generated/compiled-index.json";
import verticalsRaw from "../../data/verticals.json";
import changelogRaw from "../../data/changelog.json";
import type {
  CompiledIndex,
  CompiledServiceEntry,
  EcosystemSummary,
  VerticalBenchmarkSummary,
} from "@/schema/score";
import type { ChangelogEntry, VerticalMeta, VerticalSlug } from "@/schema/service";
import {
  computeSlaDrift,
  UserExportReportInputSchema,
  type CommunitySlaSummary,
  type UserExportReportInput,
  type UserExportReportRecord,
} from "@/schema/report";
import { SITE_CONFIG } from "./config";
import { buildCompanyRollups, type CompanyRollup } from "./companies";

/**
 * Phase 1 + Phase 2 Data Access Abstraction
 * Decouples UI pages from static build-time JSON vs. future Supabase overlays.
 */

export interface ServiceRepository {
  getCompiledIndex(): CompiledIndex;
  getAllServices(): CompiledServiceEntry[];
  getServiceBySlug(slug: string): CompiledServiceEntry | undefined;
  getServicesByVertical(vertical: VerticalSlug): CompiledServiceEntry[];
  getAllCompanies(): CompanyRollup[];
  getCompanyBySlug(slug: string): CompanyRollup | undefined;
  getVerticals(): VerticalMeta[];
  getVerticalBySlug(slug: VerticalSlug): VerticalMeta | undefined;
  getVerticalBenchmarks(): VerticalBenchmarkSummary[];
  getEcosystemSummary(): EcosystemSummary;
  getChangelog(): ChangelogEntry[];
}

export interface ReportRepository {
  readonly isEnabled: boolean;
  getCommunitySlaSummary(
    serviceSlug: string,
    staticTypicalMaxHours: number
  ): Promise<CommunitySlaSummary>;
  getRecentReports(serviceSlug: string, limit?: number): Promise<UserExportReportRecord[]>;
  submitReport(
    input: UserExportReportInput
  ): Promise<{ ok: true; reportId: string } | { ok: false; error: string }>;
}

const compiledIndex = compiledIndexRaw as unknown as CompiledIndex;
const verticals = verticalsRaw as VerticalMeta[];
const changelog = changelogRaw as ChangelogEntry[];

const serviceBySlugMap = new Map<string, CompiledServiceEntry>(
  compiledIndex.services.map((entry) => [entry.record.slug, entry])
);

const companyRollups = buildCompanyRollups(compiledIndex.services);
const companyBySlugMap = new Map<string, CompanyRollup>(
  companyRollups.map((company) => [company.slug, company])
);

const verticalBySlugMap = new Map<VerticalSlug, VerticalMeta>(
  verticals.map((v) => [v.slug, v])
);

export class StaticServiceRepository implements ServiceRepository {
  getCompiledIndex(): CompiledIndex {
    return compiledIndex;
  }

  getAllServices(): CompiledServiceEntry[] {
    return compiledIndex.services;
  }

  getServiceBySlug(slug: string): CompiledServiceEntry | undefined {
    return serviceBySlugMap.get(slug);
  }

  getServicesByVertical(vertical: VerticalSlug): CompiledServiceEntry[] {
    return compiledIndex.services.filter((s) => s.record.vertical === vertical);
  }

  getAllCompanies(): CompanyRollup[] {
    return companyRollups;
  }

  getCompanyBySlug(slug: string): CompanyRollup | undefined {
    return companyBySlugMap.get(slug);
  }

  getVerticals(): VerticalMeta[] {
    return verticals;
  }

  getVerticalBySlug(slug: VerticalSlug): VerticalMeta | undefined {
    return verticalBySlugMap.get(slug);
  }

  getVerticalBenchmarks(): VerticalBenchmarkSummary[] {
    return compiledIndex.verticalBenchmarks;
  }

  getEcosystemSummary(): EcosystemSummary {
    return compiledIndex.summary;
  }

  getChangelog(): ChangelogEntry[] {
    return [...changelog].sort((a, b) => b.date.localeCompare(a.date));
  }
}

/**
 * Phase 1 default: Zero external network calls or database dependencies during static builds.
 */
export class NoopReportRepository implements ReportRepository {
  readonly isEnabled = false;

  async getCommunitySlaSummary(
    serviceSlug: string,
    staticTypicalMaxHours: number
  ): Promise<CommunitySlaSummary> {
    return computeSlaDrift(serviceSlug, [], staticTypicalMaxHours);
  }

  async getRecentReports(): Promise<UserExportReportRecord[]> {
    return [];
  }

  async submitReport(
    input: UserExportReportInput
  ): Promise<{ ok: true; reportId: string } | { ok: false; error: string }> {
    const parsed = UserExportReportInputSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: "Invalid report payload." };
    }
    return {
      ok: false,
      error:
        "Community reporting is currently disabled in Phase 1 static mode. Set NEXT_PUBLIC_ENABLE_USER_REPORTS=true and configure Supabase to enable.",
    };
  }
}

/**
 * Phase 2 Seam: Ready-to-wire Supabase REST client adapter targeting `user_export_reports`.
 * Activated only when NEXT_PUBLIC_ENABLE_USER_REPORTS=true and Supabase env vars are provided.
 */
export class SupabaseReportRepository implements ReportRepository {
  readonly isEnabled: boolean;
  private readonly url: string;
  private readonly anonKey: string;

  constructor(url: string, anonKey: string) {
    this.url = url.replace(/\/$/, "");
    this.anonKey = anonKey;
    this.isEnabled = Boolean(this.url && this.anonKey);
  }

  async getRecentReports(
    serviceSlug: string,
    limit = 50
  ): Promise<UserExportReportRecord[]> {
    if (!this.isEnabled) return [];
    const sixtyDaysAgo = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString();
    const endpoint = `${this.url}/rest/v1/user_export_reports?service_slug=eq.${encodeURIComponent(
      serviceSlug
    )}&submitted_at=gte.${encodeURIComponent(
      sixtyDaysAgo
    )}&order=submitted_at.desc&limit=${limit}`;

    const res = await fetch(endpoint, {
      headers: {
        apikey: this.anonKey,
        Authorization: `Bearer ${this.anonKey}`,
      },
      next: { revalidate: 300 },
    });

    if (!res.ok) return [];
    return (await res.json()) as UserExportReportRecord[];
  }

  async getCommunitySlaSummary(
    serviceSlug: string,
    staticTypicalMaxHours: number
  ): Promise<CommunitySlaSummary> {
    const reports = await this.getRecentReports(serviceSlug, 100);
    return computeSlaDrift(serviceSlug, reports, staticTypicalMaxHours);
  }

  async submitReport(
    input: UserExportReportInput
  ): Promise<{ ok: true; reportId: string } | { ok: false; error: string }> {
    if (!this.isEnabled) {
      return { ok: false, error: "Supabase credentials are not configured." };
    }
    const parsed = UserExportReportInputSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues.map((i) => i.message).join("; ") };
    }

    const res = await fetch(`${this.url}/rest/v1/user_export_reports`, {
      method: "POST",
      headers: {
        apikey: this.anonKey,
        Authorization: `Bearer ${this.anonKey}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify({
        service_slug: parsed.data.service_slug,
        request_scope: parsed.data.request_scope,
        user_us_state: parsed.data.user_us_state ?? null,
        outcome: parsed.data.outcome,
        turnaround_hours: parsed.data.turnaround_hours,
        observed_formats: parsed.data.observed_formats,
        client_zip_manifest_verified: parsed.data.client_zip_manifest_verified,
        notes: parsed.data.notes ?? null,
      }),
    });

    if (!res.ok) {
      return { ok: false, error: `Failed to store report (HTTP ${res.status}).` };
    }

    const rows = (await res.json()) as Array<{ id: string }>;
    return { ok: true, reportId: rows[0]?.id ?? "submitted" };
  }
}

export const serviceRepository: ServiceRepository = new StaticServiceRepository();

export function createReportRepository(): ReportRepository {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  if (SITE_CONFIG.enableUserReports && url && anonKey) {
    return new SupabaseReportRepository(url, anonKey);
  }
  return new NoopReportRepository();
}

export const reportRepository: ReportRepository = createReportRepository();
