import { z } from "zod";

export const VerticalEnum = z.enum([
  "ecommerce-retail",
  "social-messaging",
  "ai-productivity",
  "streaming-media",
  "cloud-photos",
  "health-fitness",
  "fintech-finance",
  "travel-mobility",
  "gaming",
  "telecom-utilities",
]);

export type VerticalSlug = z.infer<typeof VerticalEnum>;

export const FrictionFlagEnum = z.enum([
  "CONFIRMATION_EMAIL_TRAP",
  "SHORT_LINK_EXPIRY",
  "CA_RESIDENTS_ONLY",
  "GOV_ID_REQUIRED",
  "TRUNCATED_HISTORY",
  "PDF_FLAT_DUMP",
  "NO_SELECTIVE_EXPORT",
  "OMITS_INFERRED_DATA",
]);

export type FrictionFlag = z.infer<typeof FrictionFlagEnum>;

export const DataLayerCoverageEnum = z.enum([
  "full",
  "partial",
  "excluded",
  "not_applicable",
]);

export type DataLayerCoverage = z.infer<typeof DataLayerCoverageEnum>;

export const DatasetItemSchema = z.object({
  category_name: z.string().min(1),
  status: z.enum(["included", "partial", "excluded"]),
  file_formats: z.array(z.string()),
  example_filenames: z.array(z.string()).optional(),
  lookback_limit: z.string().nullable(),
  notes: z.string().optional(),
});

export type DatasetItem = z.infer<typeof DatasetItemSchema>;

export const FileFormatEnum = z.enum([
  "JSON",
  "JSONL",
  "CSV",
  "TSV",
  "SQLite",
  "HTML",
  "PDF",
  "XML",
  "ICS",
  "VCF",
  "GPX",
  "FIT",
  "MBOX",
  "MEDIA_ORIGINAL",
]);

export type FileFormat = z.infer<typeof FileFormatEnum>;

export const ServiceRecordSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  parent_company: z.string().min(1),
  primary_domain: z.string().min(3),
  vertical: VerticalEnum,
  us_rank_tier: z.enum(["top_25", "top_100", "top_200"]),
  ccpa_scope: z.object({
    in_scope: z.literal(true),
    qualifying_basis: z
      .array(z.enum(["revenue_threshold", "consumer_count_100k", "data_sale_50pct"]))
      .min(1),
    privacy_policy_url: z.string().url(),
    dsar_portal_url: z.string().url().nullable(),
    export_portal_name: z.string().min(1).optional(),
  }),
  request_flow: z.object({
    intake_mechanism: z.enum([
      "self_service_direct",
      "self_service_buried",
      "manual_email_or_form",
      "phone_or_mail_only",
      "none",
    ]),
    navigation_path: z.array(z.string()),
    steps_markdown: z.array(z.string()).min(1),
    verification_method: z.enum([
      "session_and_2fa",
      "gov_id_required",
      "notarized_affidavit",
    ]),
    requires_secondary_email_confirmation: z.boolean(),
    confirmation_window_hours: z.number().nullable(),
    supports_selective_categories: z.boolean(),
  }),
  delivery_sla: z.object({
    typical_speed_bucket: z.enum([
      "instant_under_15m",
      "same_day_under_24h",
      "multi_day_1_to_7d",
      "slow_8_to_30d",
      "statutory_limit_31_to_45d",
      "extended_over_45d",
    ]),
    typical_hours_min: z.number().nonnegative(),
    typical_hours_max: z.number().nonnegative(),
    statutory_max_days_claimed: z.number().int().positive(),
    download_link_expiry_hours: z.number().positive().nullable(),
  }),
  export_format: z.object({
    primary_tier: z.enum([
      "structured_documented",
      "dual_undocumented",
      "html_only",
      "pdf_only",
      "none",
    ]),
    container_format: z.enum(["ZIP", "TAR_GZ", "DIRECT_FILE", "PDF", "NONE"]),
    file_formats: z.array(FileFormatEnum),
    has_data_dictionary_readme: z.boolean(),
    has_direct_portability_api: z.boolean(),
    portability_api_docs_url: z.string().url().nullable(),
  }),
  completeness: z.object({
    layer_a_provided_content: DataLayerCoverageEnum,
    layer_b_transactional_history: DataLayerCoverageEnum,
    layer_c_metadata_graph: DataLayerCoverageEnum,
    layer_d_inferred_and_ai: DataLayerCoverageEnum,
    datasets: z.array(DatasetItemSchema).min(1),
  }),
  governance: z.object({
    geographic_parity: z.enum(["all_us_users", "state_gated_only", "blocked"]),
    clear_category_disclosure: z.boolean(),
    covers_all_sub_brands: z.boolean(),
  }),
  friction_flags: z.array(FrictionFlagEnum),
  audit_metadata: z.object({
    verification_level: z.enum([
      "hands_on_tested",
      "policy_and_docs_verified",
      "pending_deep_audit",
    ]),
    last_verified_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    sources: z
      .array(
        z.object({
          title: z.string().min(1),
          url: z.string().url(),
        })
      )
      .min(1),
  }),
});

export type ServiceRecord = z.infer<typeof ServiceRecordSchema>;

export const VerticalMetaSchema = z.object({
  slug: VerticalEnum,
  name: z.string().min(1),
  shortName: z.string().min(1),
  targetCount: z.number().int().positive(),
  description: z.string().min(1),
  lockInProfile: z.string().min(1),
});

export type VerticalMeta = z.infer<typeof VerticalMetaSchema>;

export const ChangelogEntrySchema = z.object({
  id: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  service_slug: z.string().regex(/^[a-z0-9-]+$/),
  service_name: z.string().min(1),
  change_type: z.enum(["upgrade", "downgrade", "policy_clarification", "initial_audit"]),
  previous_grade: z.enum(["A", "B", "C", "D", "F"]).nullable(),
  new_grade: z.enum(["A", "B", "C", "D", "F"]),
  summary: z.string().min(1),
  impact_points: z.number().int().nullable(),
  source_url: z.string().url(),
});

export type ChangelogEntry = z.infer<typeof ChangelogEntrySchema>;
