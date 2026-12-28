import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import {
  ChangelogEntrySchema,
  ServiceRecordSchema,
  VerticalMetaSchema,
  type ServiceRecord,
  type VerticalSlug,
} from "../src/schema/service";

const ROOT = process.cwd();
const SERVICES_DIR = path.join(ROOT, "data", "services");
const VERTICALS_FILE = path.join(ROOT, "data", "verticals.json");
const CHANGELOG_FILE = path.join(ROOT, "data", "changelog.json");

function main() {
  const errors: string[] = [];

  if (!fs.existsSync(VERTICALS_FILE)) {
    console.error("Missing data/verticals.json");
    process.exit(1);
  }

  const rawVerticals = JSON.parse(fs.readFileSync(VERTICALS_FILE, "utf8"));
  const verticalsResult = z.array(VerticalMetaSchema).length(10).safeParse(rawVerticals);
  if (!verticalsResult.success) {
    console.error("Invalid data/verticals.json:", verticalsResult.error.format());
    process.exit(1);
  }
  const verticals = verticalsResult.data;
  const expectedByVertical = new Map<VerticalSlug, number>(
    verticals.map((v) => [v.slug, v.targetCount])
  );

  if (!fs.existsSync(SERVICES_DIR)) {
    console.error("Missing data/services directory");
    process.exit(1);
  }

  const files = fs
    .readdirSync(SERVICES_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort();

  if (files.length < 200) {
    errors.push(`Expected at least 200 service JSON files, found ${files.length}.`);
  }

  const seenSlugs = new Set<string>();
  const seenDomains = new Set<string>();
  const actualByVertical = new Map<VerticalSlug, number>();
  const records: ServiceRecord[] = [];

  for (const file of files) {
    const filePath = path.join(SERVICES_DIR, file);
    const expectedSlug = file.replace(/\.json$/, "");

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(fs.readFileSync(filePath, "utf8"));
    } catch (err) {
      errors.push(`${file}: invalid JSON (${String(err)})`);
      continue;
    }

    const result = ServiceRecordSchema.safeParse(parsedJson);
    if (!result.success) {
      const issueSummary = result.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ");
      errors.push(`${file}: schema validation failed -> ${issueSummary}`);
      continue;
    }

    const record = result.data;
    records.push(record);

    if (record.slug !== expectedSlug) {
      errors.push(`${file}: slug "${record.slug}" does not match filename "${expectedSlug}"`);
    }

    if (seenSlugs.has(record.slug)) {
      errors.push(`${file}: duplicate slug "${record.slug}"`);
    }
    seenSlugs.add(record.slug);

    const normalizedDomain = record.primary_domain.toLowerCase().trim();
    if (seenDomains.has(normalizedDomain)) {
      errors.push(`${file}: duplicate primary_domain "${normalizedDomain}"`);
    }
    seenDomains.add(normalizedDomain);

    if (record.delivery_sla.typical_hours_min > record.delivery_sla.typical_hours_max) {
      errors.push(`${file}: typical_hours_min exceeds typical_hours_max`);
    }

    // Consistency guardrails between structured attributes and friction flags
    if (
      record.request_flow.requires_secondary_email_confirmation &&
      !record.friction_flags.includes("CONFIRMATION_EMAIL_TRAP")
    ) {
      errors.push(
        `${file}: requires_secondary_email_confirmation is true but missing CONFIRMATION_EMAIL_TRAP flag`
      );
    }
    if (
      record.export_format.primary_tier === "pdf_only" &&
      !record.friction_flags.includes("PDF_FLAT_DUMP")
    ) {
      errors.push(`${file}: primary_tier is pdf_only but missing PDF_FLAT_DUMP flag`);
    }
    if (
      record.governance.geographic_parity === "state_gated_only" &&
      !record.friction_flags.includes("CA_RESIDENTS_ONLY")
    ) {
      errors.push(
        `${file}: geographic_parity is state_gated_only but missing CA_RESIDENTS_ONLY flag`
      );
    }
    if (
      record.request_flow.verification_method === "gov_id_required" &&
      !record.friction_flags.includes("GOV_ID_REQUIRED")
    ) {
      errors.push(
        `${file}: verification_method is gov_id_required but missing GOV_ID_REQUIRED flag`
      );
    }
    if (
      !record.request_flow.supports_selective_categories &&
      !record.friction_flags.includes("NO_SELECTIVE_EXPORT")
    ) {
      errors.push(
        `${file}: supports_selective_categories is false but missing NO_SELECTIVE_EXPORT flag`
      );
    }
    if (
      record.completeness.layer_d_inferred_and_ai === "excluded" &&
      !record.friction_flags.includes("OMITS_INFERRED_DATA")
    ) {
      errors.push(
        `${file}: layer_d_inferred_and_ai is excluded but missing OMITS_INFERRED_DATA flag`
      );
    }
    if (
      record.delivery_sla.download_link_expiry_hours !== null &&
      record.delivery_sla.download_link_expiry_hours <= 48 &&
      !record.friction_flags.includes("SHORT_LINK_EXPIRY")
    ) {
      errors.push(
        `${file}: download_link_expiry_hours <= 48 but missing SHORT_LINK_EXPIRY flag`
      );
    }
    if (
      record.export_format.has_direct_portability_api &&
      !record.export_format.portability_api_docs_url
    ) {
      errors.push(
        `${file}: has_direct_portability_api is true but portability_api_docs_url is null`
      );
    }

    // HTTPS & citation hygiene guardrails
    if (!record.ccpa_scope.privacy_policy_url.startsWith("https://")) {
      errors.push(`${file}: privacy_policy_url must use https://`);
    }
    if (
      record.ccpa_scope.dsar_portal_url &&
      !record.ccpa_scope.dsar_portal_url.startsWith("https://")
    ) {
      errors.push(`${file}: dsar_portal_url must use https://`);
    }
    if (
      record.export_format.portability_api_docs_url &&
      !record.export_format.portability_api_docs_url.startsWith("https://")
    ) {
      errors.push(`${file}: portability_api_docs_url must use https://`);
    }

    const seenSourceUrls = new Set<string>();
    for (const src of record.audit_metadata.sources) {
      if (!src.url.startsWith("https://")) {
        errors.push(`${file}: source URL "${src.url}" must use https://`);
      }
      if (seenSourceUrls.has(src.url)) {
        errors.push(`${file}: duplicate source URL "${src.url}"`);
      }
      seenSourceUrls.add(src.url);
    }

    // Deep-audit depth guardrails
    if (record.audit_metadata.verification_level !== "pending_deep_audit") {
      if (record.audit_metadata.sources.length < 2) {
        errors.push(
          `${file}: verified record must cite at least 2 distinct primary sources (found ${record.audit_metadata.sources.length})`
        );
      }
      if (record.completeness.datasets.length < 3) {
        errors.push(
          `${file}: verified record must document at least 3 dataset inventory layers (found ${record.completeness.datasets.length})`
        );
      }
    }

    // Honesty rule: pending_deep_audit records must not invent example_filenames
    if (record.audit_metadata.verification_level === "pending_deep_audit") {
      for (const ds of record.completeness.datasets) {
        if (ds.example_filenames && ds.example_filenames.length > 0) {
          errors.push(
            `${file}: pending_deep_audit record must not contain example_filenames in "${ds.category_name}"`
          );
        }
      }
    }

    actualByVertical.set(
      record.vertical,
      (actualByVertical.get(record.vertical) ?? 0) + 1
    );
  }

  // Verify vertical minimum baseline counts (living 200+ index)
  for (const [slug, expected] of expectedByVertical.entries()) {
    const actual = actualByVertical.get(slug) ?? 0;
    if (actual < expected) {
      errors.push(
        `Vertical "${slug}" expected at least ${expected} services, found ${actual}.`
      );
    }
  }

  // Validate changelog
  if (!fs.existsSync(CHANGELOG_FILE)) {
    errors.push("Missing data/changelog.json");
  } else {
    const rawChangelog = JSON.parse(fs.readFileSync(CHANGELOG_FILE, "utf8"));
    const changelogRes = z.array(ChangelogEntrySchema).safeParse(rawChangelog);
    if (!changelogRes.success) {
      errors.push(`Invalid data/changelog.json: ${changelogRes.error.message}`);
    } else {
      for (const entry of changelogRes.data) {
        if (!seenSlugs.has(entry.service_slug)) {
          errors.push(
            `data/changelog.json references unknown service_slug "${entry.service_slug}"`
          );
        }
      }
    }
  }

  if (errors.length > 0) {
    console.error(`\n❌ Data validation failed with ${errors.length} error(s):\n`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  const verifiedCount = records.filter(
    (r) => r.audit_metadata.verification_level !== "pending_deep_audit"
  ).length;
  console.log(
    `✅ Validated ${records.length} services across 10 verticals (${verifiedCount} verified deep audits, ${
      records.length - verifiedCount
    } baseline audits) with 0 errors.`
  );
}

main();
