export const SITE_CONFIG = {
  name: "OpenTakeout",
  subtitle: "US Data Portability Index",
  description:
    "Independent, fact-based ratings evaluating real-world CCPA/CPRA data export ('takeout') experiences across the everyday apps and products used by 95% of the US population.",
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
  const title = encodeURIComponent(
    `Service nomination: ${params.productName} (${params.domain})`
  );
  const body = encodeURIComponent(
    `### Product Nomination\n- **Product Name:** ${params.productName}\n- **Parent Company:** ${params.parentCompany || "Unknown / Independent"}\n- **Primary Domain:** ${params.domain}\n- **Sector / Vertical:** ${params.sector}\n- **Privacy Policy URL:** ${params.privacyPolicyUrl || "Not provided"}\n- **Known Export / DSAR Portal URL:** ${params.exportPortalUrl || "Unknown / None found"}\n\n### Why this product matters (Lock-In & Portability Friction)\n${params.lockInNotes || "Not provided"}\n`
  );
  return `${repoBase()}/issues/new?template=service-nomination.yml&labels=service-nomination&title=${title}&body=${body}`;
}
