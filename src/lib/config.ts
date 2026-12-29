export const SITE_CONFIG = {
  name: "OpenTakeout",
  subtitle: "US Data Portability Index",
  description:
    "Independent, fact-based ratings evaluating real-world CCPA/CPRA data export ('takeout') experiences across the everyday apps and products used by 95% of the US population.",
  makerName: "Intus Labs",
  makerDomain: "intuslabs.com",
  makerUrl: "https://intuslabs.com",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "https://opentakeout.org",
  githubRepoUrl:
    process.env.NEXT_PUBLIC_GITHUB_REPO_URL || "https://github.com/mathewar/opentakeout",
  enableUserReports: process.env.NEXT_PUBLIC_ENABLE_USER_REPORTS === "true",
} as const;

function repoBase(): string {
  return SITE_CONFIG.githubRepoUrl.replace(/\/$/, "");
}

export function getServiceEditPrUrl(slug: string): string {
  return `${repoBase()}/edit/main/data/services/${slug}.json`;
}

export function getServiceIssueUrl(slug: string, name: string): string {
  const title = encodeURIComponent(`Data audit update: ${name} (${slug})`);
  const body = encodeURIComponent(
    `### Product\n- Name: ${name}\n- Record: \`data/services/${slug}.json\`\n\n### What changed or needs correction?\n- Export portal URL / steps:\n- Observed file format(s):\n- Observed turnaround time:\n- Source link or screenshot notes:\n`
  );
  return `${repoBase()}/issues/new?title=${title}&body=${body}`;
}

export function getBadgeUrl(slug: string): string {
  const siteBase = SITE_CONFIG.siteUrl.replace(/\/$/, "");
  return `${siteBase}/api/badge/${slug}`;
}

export function getServiceCanonicalUrl(slug: string): string {
  const siteBase = SITE_CONFIG.siteUrl.replace(/\/$/, "");
  return `${siteBase}/service/${slug}`;
}

export function getVendorRemediationUrl(
  slug: string,
  name: string,
  currentGrade: string,
  currentScore: number
): string {
  const title = encodeURIComponent(
    `Vendor remediation / re-audit request: ${name} (${slug})`
  );
  const body = encodeURIComponent(
    `### Vendor Re-Audit Request\n- **Product:** ${name}\n- **Record:** \`data/services/${slug}.json\`\n- **Current Rating:** Grade ${currentGrade} (${currentScore}/100)\n\n### What portability upgrade shipped?\n- [ ] Added machine-readable JSON / CSV / MBOX export\n- [ ] Added direct portability API or Data Transfer Initiative (DTI) transfer\n- [ ] Removed secondary email confirmation trap or extended download link expiry\n- [ ] Expanded export access to all US residents (removed state gating)\n- [ ] Removed mandatory Government ID upload for authenticated accounts\n- [ ] Other improvement:\n\n### Official Documentation / Evidence Links\n- Updated Privacy / Help Center URL:\n- Export Portal URL:\n- Effective Date:\n`
  );
  return `${repoBase()}/issues/new?labels=vendor-remediation&title=${title}&body=${body}`;
}

export function getZipEvidenceIssueUrl(
  markdownBody: string,
  serviceName?: string,
  serviceSlug?: string
): string {
  const title = encodeURIComponent(
    serviceName
      ? `Verified ZIP evidence: ${serviceName}${serviceSlug ? ` (${serviceSlug})` : ""}`
      : "Verified ZIP manifest evidence report"
  );
  // Keep URL comfortably below browser/GitHub query limits
  const truncatedBody =
    markdownBody.length > 5500
      ? `${markdownBody.slice(0, 5400)}\n\n_(Truncated for URL length — paste full copied report if needed.)_`
      : markdownBody;
  return `${repoBase()}/issues/new?labels=zip-evidence&title=${title}&body=${encodeURIComponent(
    truncatedBody
  )}`;
}

export interface ServiceNominationParams {
  productName: string;
  parentCompany: string;
  domain: string;
  sector: string;
  privacyPolicyUrl: string;
  exportPortalUrl: string;
  lockInNotes: string;
}

export function getNominationIssueUrl(params: ServiceNominationParams): string {
  const titleSuffix = params.domain ? ` (${params.domain})` : "";
  const query = new URLSearchParams({
    template: "service-nomination.yml",
    labels: "service-nomination",
    title: `Service nomination: ${params.productName}${titleSuffix}`,
    product_name: params.productName,
  });

  if (params.domain) query.set("domain", params.domain);
  if (params.parentCompany) query.set("parent_company", params.parentCompany);
  if (params.sector) query.set("sector", params.sector);
  if (params.privacyPolicyUrl) query.set("privacy_url", params.privacyPolicyUrl);
  if (params.exportPortalUrl) query.set("portal_url", params.exportPortalUrl);
  if (params.lockInNotes) query.set("lock_in_notes", params.lockInNotes);

  return `${repoBase()}/issues/new?${query.toString()}`;
}
