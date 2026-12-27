export const SITE_CONFIG = {
  name: "OpenTakeout",
  subtitle: "US Data Portability Index",
  description:
    "Consumer Reports-style ratings evaluating real-world CCPA/CPRA data export ('takeout') experiences across the Top 200 US consumer apps and websites.",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "https://opentakeout.org",
  githubRepoUrl:
    process.env.NEXT_PUBLIC_GITHUB_REPO_URL || "https://github.com/opentakeout/opentakeout",
  enableUserReports: process.env.NEXT_PUBLIC_ENABLE_USER_REPORTS === "true",
} as const;

export function getServiceEditPrUrl(slug: string): string {
  const base = SITE_CONFIG.githubRepoUrl.replace(/\/$/, "");
  return `${base}/edit/main/data/services/${slug}.json`;
}

export function getServiceIssueUrl(slug: string, name: string): string {
  const base = SITE_CONFIG.githubRepoUrl.replace(/\/$/, "");
  const title = encodeURIComponent(`Data audit update: ${name} (${slug})`);
  const body = encodeURIComponent(
    `### Service\n- Name: ${name}\n- Record: \`data/services/${slug}.json\`\n\n### What changed or needs correction?\n- Export portal URL / steps:\n- Observed file format(s):\n- Observed turnaround time:\n- Source link or screenshot notes:\n`
  );
  return `${base}/issues/new?title=${title}&body=${body}`;
}
