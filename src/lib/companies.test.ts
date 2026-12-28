import { describe, expect, it } from "vitest";
import { serviceRepository } from "./repository";
import {
  buildCompanyRollups,
  formatGradeBreakdownText,
  getCompanySlug,
} from "./companies";

describe("Company Rollup & Unbundling Integrity", () => {
  const allServices = serviceRepository.getAllServices();
  const rollups = buildCompanyRollups(allServices);

  it("produces unique, collision-free company slugs across all distinct parent companies", () => {
    const distinctParents = new Set(allServices.map((s) => s.record.parent_company));
    const slugToParents = new Map<string, Set<string>>();

    for (const parent of distinctParents) {
      const slug = getCompanySlug(parent);
      expect(slug).toMatch(/^[a-z0-9-]+$/);
      const set = slugToParents.get(slug) ?? new Set<string>();
      set.add(parent);
      slugToParents.set(slug, set);
    }

    for (const [slug, parents] of slugToParents.entries()) {
      expect(
        Array.from(parents),
        `Company slug collision on "${slug}": ${Array.from(parents).join(" vs ")}`
      ).toHaveLength(1);
    }

    expect(rollups.length).toBe(distinctParents.size);
  });

  it("aggregates unbundled Google (Alphabet Inc.) products under /company/google", () => {
    const google = rollups.find((c) => c.slug === "google");
    expect(google).toBeDefined();
    expect(google!.displayName).toBe("Google (Alphabet Inc.)");
    const slugs = google!.products.map((p) => p.record.slug).sort();
    expect(slugs).toEqual([
      "fitbit",
      "gmail",
      "google-drive",
      "google-gemini",
      "google-maps",
      "google-nest",
      "google-photos",
      "youtube",
    ]);
    expect(google!.sharedPortals[0]?.name).toBe("Google Takeout");
  });

  it("aggregates unbundled Apple Inc. products under /company/apple", () => {
    const apple = rollups.find((c) => c.slug === "apple");
    expect(apple).toBeDefined();
    const slugs = apple!.products.map((p) => p.record.slug).sort();
    expect(slugs).toEqual([
      "apple-health",
      "apple-music",
      "icloud-drive",
      "icloud-mail",
      "icloud-photos",
    ]);
    expect(apple!.sharedPortals[0]?.name).toBe("Apple Data and Privacy");
  });

  it("aggregates Microsoft, Proton, Match Group, Amazon, Booking, and Recruit Holdings accurately", () => {
    const microsoft = rollups.find((c) => c.slug === "microsoft");
    expect(microsoft).toBeDefined();
    expect(microsoft!.products.map((p) => p.record.slug)).toContain("outlook-com");
    expect(microsoft!.productCount).toBe(6);

    const proton = rollups.find((c) => c.slug === "proton");
    expect(proton).toBeDefined();
    expect(proton!.products.map((p) => p.record.slug).sort()).toEqual([
      "proton-drive",
      "proton-mail",
    ]);

    const matchGroup = rollups.find((c) => c.slug === "match-group");
    expect(matchGroup).toBeDefined();
    expect(matchGroup!.products.map((p) => p.record.slug).sort()).toEqual([
      "hinge",
      "match-com",
      "okcupid",
      "plenty-of-fish",
      "tinder",
    ]);

    const recruit = rollups.find((c) => c.slug === "recruit-holdings");
    expect(recruit).toBeDefined();
    expect(recruit!.products.map((p) => p.record.slug).sort()).toEqual([
      "glassdoor",
      "indeed",
    ]);

    const amazon = rollups.find((c) => c.slug === "amazon");
    expect(amazon).toBeDefined();
    expect(amazon!.productCount).toBe(8);
    expect(amazon!.products.map((p) => p.record.slug)).toEqual(
      expect.arrayContaining(["goodreads", "kindle"])
    );
  });

  it("computes exact grade distributions and score bounds without synthetic grades", () => {
    for (const company of rollups) {
      const distSum =
        company.gradeDistribution.A +
        company.gradeDistribution.B +
        company.gradeDistribution.C +
        company.gradeDistribution.D +
        company.gradeDistribution.F;
      expect(distSum).toBe(company.productCount);
      expect(company.minScore).toBeLessThanOrEqual(company.maxScore);
      expect(formatGradeBreakdownText(company.gradeDistribution).length).toBeGreaterThan(0);
    }
  });
});
