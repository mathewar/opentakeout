import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ServiceRecordSchema, type ServiceRecord } from "@/schema/service";
import { computeSlaDrift, type UserExportReportRecord } from "@/schema/report";
import {
  compileServiceEntries,
  scoreService,
  scoreToCrTier,
  scoreToGrade,
} from "./scorer";
import { CSV_HEADERS, escapeCsvCell, serializeEntriesToCsv } from "./csv";

function makeRecord(overrides: Partial<ServiceRecord> = {}): ServiceRecord {
  const base: ServiceRecord = {
    slug: "example-app",
    name: "Example App",
    parent_company: "Example Corp.",
    primary_domain: "example.com",
    vertical: "ecommerce-retail",
    us_rank_tier: "top_25",
    ccpa_scope: {
      in_scope: true,
      qualifying_basis: ["revenue_threshold", "consumer_count_100k"],
      privacy_policy_url: "https://example.com/privacy",
      dsar_portal_url: "https://example.com/privacy/export",
    },
    request_flow: {
      intake_mechanism: "self_service_direct",
      navigation_path: ["Account", "Privacy", "Download Your Data"],
      steps_markdown: ["Sign in and open Privacy Settings.", "Click Download Your Data."],
      verification_method: "session_and_2fa",
      requires_secondary_email_confirmation: false,
      confirmation_window_hours: null,
      supports_selective_categories: true,
    },
    delivery_sla: {
      typical_speed_bucket: "instant_under_15m",
      typical_hours_min: 0.05,
      typical_hours_max: 0.25,
      statutory_max_days_claimed: 30,
      download_link_expiry_hours: 168,
    },
    export_format: {
      primary_tier: "structured_documented",
      container_format: "ZIP",
      file_formats: ["JSON", "CSV"],
      has_data_dictionary_readme: true,
      has_direct_portability_api: true,
      portability_api_docs_url: "https://developers.example.com/portability",
    },
    completeness: {
      layer_a_provided_content: "full",
      layer_b_transactional_history: "full",
      layer_c_metadata_graph: "full",
      layer_d_inferred_and_ai: "full",
      datasets: [
        {
          category_name: "Order History",
          status: "included",
          file_formats: ["CSV"],
          example_filenames: ["Order History.csv"],
          lookback_limit: null,
        },
      ],
    },
    governance: {
      geographic_parity: "all_us_users",
      clear_category_disclosure: true,
      covers_all_sub_brands: true,
    },
    friction_flags: [],
    audit_metadata: {
      verification_level: "hands_on_tested",
      last_verified_date: "2026-12-15",
      sources: [
        {
          title: "Example Privacy Center",
          url: "https://example.com/privacy",
        },
      ],
    },
  };

  return {
    ...base,
    ...overrides,
    ccpa_scope: { ...base.ccpa_scope, ...overrides.ccpa_scope },
    request_flow: { ...base.request_flow, ...overrides.request_flow },
    delivery_sla: { ...base.delivery_sla, ...overrides.delivery_sla },
    export_format: { ...base.export_format, ...overrides.export_format },
    completeness: { ...base.completeness, ...overrides.completeness },
    governance: { ...base.governance, ...overrides.governance },
    audit_metadata: { ...base.audit_metadata, ...overrides.audit_metadata },
  };
}

describe("Deterministic Scoring Engine", () => {
  it("awards a perfect 100/100 (Grade A, 5/5 CR tier) with zero remediations for an exemplary service", () => {
    const record = makeRecord();
    expect(() => ServiceRecordSchema.parse(record)).not.toThrow();

    const result = scoreService(record);
    expect(result.rawCompositeScore).toBe(100);
    expect(result.compositeScore).toBe(100);
    expect(result.grade).toBe("A");
    expect(result.crTier).toBe(5);
    expect(result.appliedCaps).toHaveLength(0);
    expect(result.remediationActions).toHaveLength(0);
    expect(result.pathToAGap).toBe(0);
    expect(result.dimensions.format.points).toBe(25);
    expect(result.dimensions.completeness.points).toBe(25);
    expect(result.dimensions.friction.points).toBe(20);
    expect(result.dimensions.speed.points).toBe(20);
    expect(result.dimensions.governance.points).toBe(10);
  });

  it("enforces Unusable Format Cap (max Grade D / 54 pts) for PDF-only exports even if all other dimensions are perfect", () => {
    const pdfRecord = makeRecord({
      export_format: {
        primary_tier: "pdf_only",
        container_format: "PDF",
        file_formats: ["PDF"],
        has_data_dictionary_readme: false,
        has_direct_portability_api: false,
        portability_api_docs_url: null,
      },
      friction_flags: ["PDF_FLAT_DUMP"],
    });

    const result = scoreService(pdfRecord);
    // Raw: Format 4 (2 + 2 selective) + 25 + 20 + 20 + 10 = 79, but capped at 54!
    expect(result.rawCompositeScore).toBe(79);
    expect(result.compositeScore).toBe(54);
    expect(result.grade).toBe("D");
    expect(result.crTier).toBe(2);
    expect(result.appliedCaps.map((c) => c.code)).toContain("UNUSABLE_FORMAT_CAP");

    // Top remediation should lift the Unusable Format Cap and jump straight to Grade A
    const formatFix = result.remediationActions.find(
      (a) => a.removesCap === "UNUSABLE_FORMAT_CAP"
    );
    expect(formatFix).toBeDefined();
    expect(formatFix!.projectedScore).toBe(95);
    expect(formatFix!.pointGain).toBe(41);
    expect(formatFix!.newGradeIfApplied).toBe("A");
  });

  it("enforces Statutory Breach Cap (max Grade F / 39 pts) when typical delivery exceeds 45 days", () => {
    const slowRecord = makeRecord({
      delivery_sla: {
        typical_speed_bucket: "extended_over_45d",
        typical_hours_min: 1100,
        typical_hours_max: 1600,
        statutory_max_days_claimed: 90,
        download_link_expiry_hours: 168,
      },
    });

    const result = scoreService(slowRecord);
    // Raw: 25 + 25 + 20 + 4 + 10 = 84, capped at 39 (F)
    expect(result.rawCompositeScore).toBe(84);
    expect(result.compositeScore).toBe(39);
    expect(result.grade).toBe("F");
    expect(result.crTier).toBe(1);
    expect(result.appliedCaps.map((c) => c.code)).toContain("STATUTORY_BREACH_CAP");
  });

  it("enforces Statutory Breach Cap (max Grade F / 39 pts) when no working intake exists", () => {
    const brokenRecord = makeRecord({
      request_flow: {
        intake_mechanism: "none",
        navigation_path: [],
        steps_markdown: ["No export flow available."],
        verification_method: "session_and_2fa",
        requires_secondary_email_confirmation: false,
        confirmation_window_hours: null,
        supports_selective_categories: false,
      },
    });

    const result = scoreService(brokenRecord);
    expect(result.compositeScore).toBe(39);
    expect(result.grade).toBe("F");
    expect(result.appliedCaps.map((c) => c.code)).toContain("STATUTORY_BREACH_CAP");
  });

  it("enforces Government ID Cap (max Grade C / 69 pts) for authenticated accounts forced to upload ID", () => {
    const govIdRecord = makeRecord({
      request_flow: {
        intake_mechanism: "self_service_direct",
        navigation_path: ["Privacy Portal"],
        steps_markdown: ["Upload photo ID to verify request."],
        verification_method: "gov_id_required",
        requires_secondary_email_confirmation: false,
        confirmation_window_hours: null,
        supports_selective_categories: true,
      },
      friction_flags: ["GOV_ID_REQUIRED"],
    });

    const result = scoreService(govIdRecord);
    // Raw: 25 + 25 + 17 + 20 + 10 = 97, capped at 69 (C)
    expect(result.rawCompositeScore).toBe(97);
    expect(result.compositeScore).toBe(69);
    expect(result.grade).toBe("C");
    expect(result.crTier).toBe(3);
    expect(result.appliedCaps.map((c) => c.code)).toContain("GOV_ID_CAP");

    const idFix = result.remediationActions.find((a) => a.removesCap === "GOV_ID_CAP");
    expect(idFix).toBeDefined();
    expect(idFix!.projectedScore).toBe(100);
    expect(idFix!.pointGain).toBe(31);
    expect(idFix!.newGradeIfApplied).toBe("A");
  });

  it("applies the strictest cap when multiple hard caps trigger simultaneously", () => {
    const multiCap = makeRecord({
      export_format: {
        primary_tier: "pdf_only",
        container_format: "PDF",
        file_formats: ["PDF"],
        has_data_dictionary_readme: false,
        has_direct_portability_api: false,
        portability_api_docs_url: null,
      },
      request_flow: {
        intake_mechanism: "self_service_buried",
        navigation_path: ["Privacy"],
        steps_markdown: ["Submit ID"],
        verification_method: "gov_id_required",
        requires_secondary_email_confirmation: true,
        confirmation_window_hours: 48,
        supports_selective_categories: false,
      },
      delivery_sla: {
        typical_speed_bucket: "extended_over_45d",
        typical_hours_min: 1200,
        typical_hours_max: 1800,
        statutory_max_days_claimed: 90,
        download_link_expiry_hours: 12,
      },
    });

    const result = scoreService(multiCap);
    expect(result.appliedCaps).toHaveLength(3);
    expect(result.compositeScore).toBeLessThanOrEqual(39);
    expect(result.grade).toBe("F");
  });

  it("computes exact remediation point gains for Amazon-style confirmation trap + missing inferred data", () => {
    const amazonLike = makeRecord({
      slug: "amazon",
      name: "Amazon",
      request_flow: {
        intake_mechanism: "self_service_direct",
        navigation_path: ["Your Account", "Request Your Information"],
        steps_markdown: ["Submit request", "Click confirmation email within 5 days"],
        verification_method: "session_and_2fa",
        requires_secondary_email_confirmation: true,
        confirmation_window_hours: 120,
        supports_selective_categories: true,
      },
      delivery_sla: {
        typical_speed_bucket: "same_day_under_24h",
        typical_hours_min: 3,
        typical_hours_max: 24,
        statutory_max_days_claimed: 30,
        download_link_expiry_hours: 168,
      },
      export_format: {
        primary_tier: "structured_documented",
        container_format: "ZIP",
        file_formats: ["CSV", "JSON"],
        has_data_dictionary_readme: true,
        has_direct_portability_api: false,
        portability_api_docs_url: null,
      },
      completeness: {
        layer_a_provided_content: "full",
        layer_b_transactional_history: "full",
        layer_c_metadata_graph: "partial",
        layer_d_inferred_and_ai: "excluded",
        datasets: [
          {
            category_name: "Order History",
            status: "included",
            file_formats: ["CSV"],
            example_filenames: ["Order History.csv"],
            lookback_limit: null,
          },
        ],
      },
      governance: {
        geographic_parity: "all_us_users",
        clear_category_disclosure: true,
        covers_all_sub_brands: false,
      },
      friction_flags: ["CONFIRMATION_EMAIL_TRAP", "OMITS_INFERRED_DATA"],
    });

    const result = scoreService(amazonLike);
    // Format: 18+2+2+0 = 22
    // Completeness: 7+8+2+0 = 17
    // Friction: 12+5+0 = 17
    // Speed: 13+4 = 17
    // Governance: 6+2+0 = 8
    // Total: 81 (Grade B)
    expect(result.compositeScore).toBe(81);
    expect(result.grade).toBe("B");
    expect(result.pathToAGap).toBe(4);

    const confirmFix = result.remediationActions.find((a) =>
      a.action.toLowerCase().includes("confirmation email")
    );
    expect(confirmFix?.pointGain).toBe(3);
    expect(confirmFix?.projectedScore).toBe(84);

    const inferredFix = result.remediationActions.find((a) =>
      a.action.toLowerCase().includes("inferred")
    );
    expect(inferredFix?.pointGain).toBe(5);
    expect(inferredFix?.projectedScore).toBe(86);
    expect(inferredFix?.newGradeIfApplied).toBe("A");
  });

  it("handles not_applicable data layers proportionally without exceeding 25 points", () => {
    const partialNa = makeRecord({
      completeness: {
        layer_a_provided_content: "not_applicable",
        layer_b_transactional_history: "full",
        layer_c_metadata_graph: "full",
        layer_d_inferred_and_ai: "excluded",
        datasets: [
          {
            category_name: "Billing Logs",
            status: "included",
            file_formats: ["CSV"],
            lookback_limit: null,
          },
        ],
      },
    });

    const result = scoreService(partialNa);
    // Applicable: 8 + 5 + 0 = 13 out of 18 => round((13/18)*25) = 18
    expect(result.dimensions.completeness.points).toBe(18);
    expect(result.dimensions.completeness.points).toBeLessThanOrEqual(25);
  });

  it("maps boundary scores to grades and Consumer Reports tiers accurately", () => {
    expect(scoreToGrade(100)).toBe("A");
    expect(scoreToGrade(85)).toBe("A");
    expect(scoreToGrade(84)).toBe("B");
    expect(scoreToGrade(70)).toBe("B");
    expect(scoreToGrade(69)).toBe("C");
    expect(scoreToGrade(55)).toBe("C");
    expect(scoreToGrade(54)).toBe("D");
    expect(scoreToGrade(40)).toBe("D");
    expect(scoreToGrade(39)).toBe("F");
    expect(scoreToGrade(0)).toBe("F");

    expect(scoreToCrTier(85)).toBe(5);
    expect(scoreToCrTier(70)).toBe(4);
    expect(scoreToCrTier(55)).toBe(3);
    expect(scoreToCrTier(40)).toBe(2);
    expect(scoreToCrTier(39)).toBe(1);
  });
});

describe("CSV & Index Compilation Serialization", () => {
  it("escapes commas, quotes, and newlines per RFC 4180 and serializes all headers", () => {
    expect(escapeCsvCell('Acme, "Inc."')).toBe('"Acme, ""Inc."""');
    expect(escapeCsvCell("line1\nline2")).toBe('"line1\nline2"');
    expect(escapeCsvCell(null)).toBe("");

    const r1 = makeRecord({ slug: "alpha", name: "Alpha, Inc." });
    const r2 = makeRecord({
      slug: "beta",
      name: "Beta",
      vertical: "gaming",
      export_format: {
        primary_tier: "pdf_only",
        container_format: "PDF",
        file_formats: ["PDF"],
        has_data_dictionary_readme: false,
        has_direct_portability_api: false,
        portability_api_docs_url: null,
      },
    });

    const { entries, summary, verticalBenchmarks } = compileServiceEntries([r2, r1]);
    expect(entries[0].record.slug).toBe("alpha");
    expect(entries[0].overallRank).toBe(1);
    expect(entries[1].record.slug).toBe("beta");
    expect(entries[1].overallRank).toBe(2);
    expect(summary.totalServices).toBe(2);
    expect(verticalBenchmarks).toHaveLength(2);

    const csv = serializeEntriesToCsv(entries);
    const lines = csv.trim().split("\n");
    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe(CSV_HEADERS.join(","));
    expect(lines[1]).toContain('"Alpha, Inc."');
    expect(lines[2]).toContain("UNUSABLE_FORMAT_CAP");
  });
});

describe("Phase 2 SLA Drift Detection", () => {
  it("triggers SLA drift alert when >= 10 reports exceed failure threshold or median turnaround", () => {
    const reports: UserExportReportRecord[] = Array.from({ length: 10 }, (_, idx) => ({
      id: `rep-${idx}`,
      service_slug: "example-app",
      submitted_at: "2026-12-20T00:00:00Z",
      request_scope: "full_archive",
      outcome: idx < 3 ? "stalled_over_45d" : "delivered",
      turnaround_hours: idx < 3 ? null : 12,
      observed_formats: ["CSV"],
      client_zip_manifest_verified: false,
      trust_weight: 1,
    }));

    const drift = computeSlaDrift("example-app", reports, 24);
    expect(drift.reportCount60d).toBe(10);
    expect(drift.failureRatePct).toBe(30);
    expect(drift.slaDriftAlert).toBe(true);
    expect(drift.driftReason).toContain("30%");
  });

  it("does not trigger SLA drift alert with fewer than 10 reports", () => {
    const reports: UserExportReportRecord[] = Array.from({ length: 5 }, (_, idx) => ({
      id: `rep-${idx}`,
      service_slug: "example-app",
      submitted_at: "2026-12-20T00:00:00Z",
      request_scope: "full_archive",
      outcome: "stalled_over_45d",
      turnaround_hours: null,
      observed_formats: [],
      client_zip_manifest_verified: false,
      trust_weight: 1,
    }));

    const drift = computeSlaDrift("example-app", reports, 24);
    expect(drift.slaDriftAlert).toBe(false);
  });
});

describe("Production Living Index Dataset Integrity", () => {
  it("loads, validates, and deterministically scores all deep-verified products with zero pending audits", () => {
    const servicesDir = path.join(process.cwd(), "data", "services");
    const files = fs
      .readdirSync(servicesDir)
      .filter((f) => f.endsWith(".json"))
      .sort();

    expect(files.length).toBeGreaterThanOrEqual(206);

    const records: ServiceRecord[] = files.map((file) => {
      const raw = JSON.parse(fs.readFileSync(path.join(servicesDir, file), "utf8"));
      return ServiceRecordSchema.parse(raw);
    });

    const { entries, summary, verticalBenchmarks } = compileServiceEntries(records);
    expect(entries).toHaveLength(files.length);
    expect(summary.totalServices).toBe(files.length);
    expect(summary.verifiedCount).toBe(files.length);
    expect(summary.pendingDeepAuditCount).toBe(0);
    expect(verticalBenchmarks).toHaveLength(10);

    // Contiguous overall ranks 1..N and evidentiary depth across every record
    entries.forEach((entry, idx) => {
      expect(entry.overallRank).toBe(idx + 1);
      expect(entry.score.compositeScore).toBeGreaterThanOrEqual(0);
      expect(entry.score.compositeScore).toBeLessThanOrEqual(100);
      expect(entry.record.audit_metadata.sources.length).toBeGreaterThanOrEqual(2);
      expect(entry.record.completeness.datasets.length).toBeGreaterThanOrEqual(3);
    });
  });
});

