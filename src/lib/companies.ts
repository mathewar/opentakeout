import type { CompiledServiceEntry, LetterGrade } from "@/schema/score";
import type { VerticalSlug } from "@/schema/service";

export interface CompanyDisplayMeta {
  slug: string;
  /** Consumer-recognized brand name, e.g. "Google" for Alphabet Inc. */
  shortName: string;
  /** Editorial display label, e.g. "Google (Alphabet Inc.)" or "Apple Inc." */
  displayName: string;
  /** Legal parent_company string from ServiceRecord */
  legalName: string;
  /** Canonical root domain for company-level favicon lookup */
  primaryDomain?: string;
  /** Optional known shared export portal operated by this company */
  sharedPortal?: {
    name: string;
    url: string;
  };
}

export interface CompanyRollup {
  slug: string;
  shortName: string;
  displayName: string;
  legalName: string;
  primaryDomain: string;
  productCount: number;
  products: CompiledServiceEntry[];
  /** Product grade breakdown — OpenTakeout intentionally does not assign a synthetic rolled-up company letter grade */
  gradeDistribution: Record<LetterGrade, number>;
  minScore: number;
  maxScore: number;
  verticals: VerticalSlug[];
  sharedPortals: Array<{ name: string; url: string }>;
  allUsParityCount: number;
  machineReadableCount: number;
  directApiCount: number;
  frictionFlaggedCount: number;
}

interface CuratedCompanyOverride {
  slug: string;
  shortName: string;
  displayName?: string;
  primaryDomain?: string;
  sharedPortal?: { name: string; url: string };
}

const CURATED_COMPANIES: Record<string, CuratedCompanyOverride> = {
  "Alphabet Inc.": {
    slug: "google",
    shortName: "Google",
    displayName: "Google (Alphabet Inc.)",
    primaryDomain: "google.com",
    sharedPortal: {
      name: "Google Takeout",
      url: "https://takeout.google.com/",
    },
  },
  "Apple Inc.": {
    slug: "apple",
    shortName: "Apple",
    displayName: "Apple Inc.",
    primaryDomain: "apple.com",
    sharedPortal: {
      name: "Apple Data and Privacy",
      url: "https://privacy.apple.com/",
    },
  },
  "Amazon.com, Inc.": {
    slug: "amazon",
    shortName: "Amazon",
    displayName: "Amazon.com, Inc.",
    primaryDomain: "amazon.com",
    sharedPortal: {
      name: "Amazon Privacy Central",
      url: "https://www.amazon.com/gp/privacycentral/dsar/preview.html",
    },
  },
  "Meta Platforms, Inc.": {
    slug: "meta",
    shortName: "Meta",
    displayName: "Meta Platforms, Inc.",
    primaryDomain: "meta.com",
    sharedPortal: {
      name: "Meta Accounts Center",
      url: "https://accountscenter.meta.com/info_and_permissions/dyi",
    },
  },
  "Microsoft Corporation": {
    slug: "microsoft",
    shortName: "Microsoft",
    displayName: "Microsoft Corporation",
    primaryDomain: "microsoft.com",
    sharedPortal: {
      name: "Microsoft Privacy Dashboard",
      url: "https://account.microsoft.com/privacy",
    },
  },
  "Proton AG": {
    slug: "proton",
    shortName: "Proton",
    displayName: "Proton AG",
    primaryDomain: "proton.me",
  },
  "The Walt Disney Company": {
    slug: "disney",
    shortName: "Disney",
    displayName: "The Walt Disney Company",
    primaryDomain: "disney.com",
  },
  "PayPal Holdings, Inc.": {
    slug: "paypal",
    shortName: "PayPal",
    displayName: "PayPal Holdings, Inc.",
    primaryDomain: "paypal.com",
  },
  "Intuit Inc.": {
    slug: "intuit",
    shortName: "Intuit",
    displayName: "Intuit Inc.",
    primaryDomain: "intuit.com",
  },
  "Expedia Group, Inc.": {
    slug: "expedia-group",
    shortName: "Expedia Group",
    displayName: "Expedia Group, Inc.",
    primaryDomain: "expediagroup.com",
  },
  "Booking Holdings Inc.": {
    slug: "booking-holdings",
    shortName: "Booking Holdings",
    displayName: "Booking Holdings Inc.",
    primaryDomain: "bookingholdings.com",
  },
  "Uber Technologies, Inc.": {
    slug: "uber",
    shortName: "Uber",
    displayName: "Uber Technologies, Inc.",
    primaryDomain: "uber.com",
  },
  "Verizon Communications Inc.": {
    slug: "verizon",
    shortName: "Verizon",
    displayName: "Verizon Communications Inc.",
    primaryDomain: "verizon.com",
  },
  "T-Mobile US, Inc.": {
    slug: "t-mobile",
    shortName: "T-Mobile",
    displayName: "T-Mobile US, Inc.",
    primaryDomain: "t-mobile.com",
  },
  "NIKE, Inc.": {
    slug: "nike",
    shortName: "Nike",
    displayName: "NIKE, Inc.",
    primaryDomain: "nike.com",
  },
  "SmugMug, Inc.": {
    slug: "smugmug",
    shortName: "SmugMug",
    displayName: "SmugMug, Inc.",
    primaryDomain: "smugmug.com",
  },
  "Sirius XM Holdings Inc.": {
    slug: "siriusxm",
    shortName: "SiriusXM",
    displayName: "Sirius XM Holdings Inc.",
    primaryDomain: "siriusxm.com",
  },
  "X Corp.": {
    slug: "x-corp",
    shortName: "X Corp.",
    displayName: "X Corp.",
    primaryDomain: "x.com",
  },
  "Comcast Corporation": {
    slug: "comcast",
    shortName: "Comcast",
    displayName: "Comcast Corporation",
    primaryDomain: "xfinity.com",
  },
  "Capital One Financial Corporation": {
    slug: "capital-one",
    shortName: "Capital One",
    displayName: "Capital One Financial Corporation",
    primaryDomain: "capitalone.com",
  },
  "Sony Group Corporation": {
    slug: "sony",
    shortName: "Sony",
    displayName: "Sony Group Corporation",
    primaryDomain: "sony.com",
  },
  "Match Group, Inc.": {
    slug: "match-group",
    shortName: "Match Group",
    displayName: "Match Group, Inc.",
    primaryDomain: "mtch.com",
  },
  "Recruit Holdings Co., Ltd.": {
    slug: "recruit-holdings",
    shortName: "Recruit Holdings",
    displayName: "Recruit Holdings Co., Ltd.",
    primaryDomain: "indeed.com",
  },
};

export function slugifyCompanyName(parentCompany: string): string {
  const curated = CURATED_COMPANIES[parentCompany];
  if (curated) return curated.slug;

  const cleaned = parentCompany
    .replace(/&/g, " and ")
    .replace(/\([^)]*\)/g, " ")
    .replace(
      /\b(incorporated|inc\.?|corporation|corp\.?|company|co\.?|llc|l\.l\.c\.?|lp|l\.p\.?|ltd\.?|limited|plc|pbc|ag|gmbh|s\.a\.?|n\.v\.?|holdings?|group|technologies|communications|platforms|interactive|entertainment|international|services|systems|networks|financial|bancorp)\b/gi,
      " "
    )
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (cleaned.length >= 2) return cleaned;

  return parentCompany
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function getCompanyDisplayMeta(parentCompany: string): CompanyDisplayMeta {
  const curated = CURATED_COMPANIES[parentCompany];
  if (curated) {
    return {
      slug: curated.slug,
      shortName: curated.shortName,
      displayName: curated.displayName ?? parentCompany,
      legalName: parentCompany,
      primaryDomain: curated.primaryDomain,
      sharedPortal: curated.sharedPortal,
    };
  }

  return {
    slug: slugifyCompanyName(parentCompany),
    shortName: parentCompany.replace(/,?\s+(Inc\.|LLC|Corp\.|Corporation|Ltd\.|PBC|AG|PLC)$/i, "").trim() || parentCompany,
    displayName: parentCompany,
    legalName: parentCompany,
  };
}

export function getCompanySlug(parentCompany: string): string {
  return getCompanyDisplayMeta(parentCompany).slug;
}

export const GRADE_ORDER: LetterGrade[] = ["A", "B", "C", "D", "F"];

export function formatGradeBreakdownText(dist: Record<LetterGrade, number>): string {
  return GRADE_ORDER.filter((g) => dist[g] > 0)
    .map((g) => `${dist[g]} ${g}`)
    .join(" · ");
}

export function buildCompanyRollups(entries: CompiledServiceEntry[]): CompanyRollup[] {
  const grouped = new Map<string, { meta: CompanyDisplayMeta; products: CompiledServiceEntry[] }>();

  for (const entry of entries) {
    const meta = getCompanyDisplayMeta(entry.record.parent_company);
    const existing = grouped.get(meta.slug);
    if (existing) {
      existing.products.push(entry);
    } else {
      grouped.set(meta.slug, { meta, products: [entry] });
    }
  }

  const rollups: CompanyRollup[] = [];
  for (const { meta, products } of grouped.values()) {
    const sortedProducts = [...products].sort(
      (a, b) =>
        b.score.compositeScore - a.score.compositeScore ||
        a.record.name.localeCompare(b.record.name)
    );

    const gradeDistribution: Record<LetterGrade, number> = { A: 0, B: 0, C: 0, D: 0, F: 0 };
    const verticalSet = new Set<VerticalSlug>();
    const portalMap = new Map<string, string>();

    if (meta.sharedPortal) {
      portalMap.set(meta.sharedPortal.name, meta.sharedPortal.url);
    }

    let minScore = 100;
    let maxScore = 0;
    let allUsParityCount = 0;
    let machineReadableCount = 0;
    let directApiCount = 0;
    let frictionFlaggedCount = 0;

    for (const p of sortedProducts) {
      gradeDistribution[p.score.grade] += 1;
      verticalSet.add(p.record.vertical);
      if (p.score.compositeScore < minScore) minScore = p.score.compositeScore;
      if (p.score.compositeScore > maxScore) maxScore = p.score.compositeScore;
      if (p.record.governance.geographic_parity === "all_us_users") allUsParityCount += 1;
      if (
        p.record.export_format.primary_tier === "structured_documented" ||
        p.record.export_format.primary_tier === "dual_undocumented"
      ) {
        machineReadableCount += 1;
      }
      if (p.record.export_format.has_direct_portability_api) directApiCount += 1;
      if (p.record.friction_flags.length > 0) frictionFlaggedCount += 1;

      if (p.record.ccpa_scope.export_portal_name && p.record.ccpa_scope.dsar_portal_url) {
        if (!portalMap.has(p.record.ccpa_scope.export_portal_name)) {
          portalMap.set(p.record.ccpa_scope.export_portal_name, p.record.ccpa_scope.dsar_portal_url);
        }
      }
    }

    const fallbackDomain = (sortedProducts[0]?.record.primary_domain ?? "")
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .split("/")[0];

    rollups.push({
      slug: meta.slug,
      shortName: meta.shortName,
      displayName: meta.displayName,
      legalName: meta.legalName,
      primaryDomain: meta.primaryDomain ?? fallbackDomain,
      productCount: sortedProducts.length,
      products: sortedProducts,
      gradeDistribution,
      minScore,
      maxScore,
      verticals: Array.from(verticalSet),
      sharedPortals: Array.from(portalMap.entries()).map(([name, url]) => ({ name, url })),
      allUsParityCount,
      machineReadableCount,
      directApiCount,
      frictionFlaggedCount,
    });
  }

  return rollups.sort(
    (a, b) =>
      b.productCount - a.productCount ||
      b.maxScore - a.maxScore ||
      a.displayName.localeCompare(b.displayName)
  );
}
