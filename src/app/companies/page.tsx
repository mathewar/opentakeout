import type { Metadata } from "next";
import Link from "next/link";
import { Building2, ExternalLink, Layers } from "lucide-react";
import { serviceRepository } from "@/lib/repository";
import { GRADE_ORDER } from "@/lib/companies";
import type { LetterGrade } from "@/schema/score";
import { ServiceMonogram } from "@/components/GradeBadge";

export const metadata: Metadata = {
  title: "Companies & Parent Organizations",
  description:
    "Browse parent companies owning products in the OpenTakeout US Data Portability Index—see product-level grade breakdowns and shared export portals without synthetic averages.",
};

const GRADE_PILL_STYLES: Record<LetterGrade, string> = {
  A: "bg-[#e7f4ed] text-[#0f5132] border-[#146c43]/25",
  B: "bg-[#edf6f0] text-[#1e5c3a] border-[#2d7a4f]/25",
  C: "bg-[#fef6e4] text-[#8a5a10] border-[#b7791f]/25",
  D: "bg-[#fdf0e8] text-[#9c4221] border-[#c05621]/25",
  F: "bg-[#fdecec] text-[#991b1b] border-[#b91c1c]/25",
};

export default function CompaniesDirectoryPage() {
  const companies = serviceRepository.getAllCompanies();
  const totalProducts = serviceRepository.getAllServices().length;
  const multiProduct = companies.filter((c) => c.productCount >= 2);
  const singleProduct = companies.filter((c) => c.productCount === 1);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-[#dfdbd2] pb-6">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#0f4c5c]">
          Company-Level Aggregation · Product-Level Scoring
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#141413] sm:text-4xl">
          Companies &amp; Parent Organizations
        </h1>
        <p className="mt-2.5 max-w-3xl text-base leading-relaxed text-[#4a4843]">
          OpenTakeout grades individual consumer products ({totalProducts} indexed across{" "}
          {companies.length} parent companies) because a single parent company often delivers
          wildly different takeout experiences across its apps. Rather than inventing a
          rolled-up company letter grade, each profile displays the exact{" "}
          <strong className="text-[#141413]">product grade breakdown</strong> and shared
          export portals.
        </p>
      </div>

      {/* Multi-Product Conglomerates & Big Tech */}
      <section className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-serif text-2xl font-bold text-[#141413]">
              Multi-Product Companies ({multiProduct.length})
            </h2>
            <p className="mt-1 text-sm text-[#57534e]">
              Parent companies operating two or more rated consumer products in the index.
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {multiProduct.map((company) => (
            <div
              key={company.slug}
              className="flex flex-col justify-between rounded-sm border border-[#dfdbd2] bg-white p-5 shadow-[0_1px_2px_rgba(20,20,19,0.04)] hover:border-[#0f4c5c]/60 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <ServiceMonogram
                      name={company.shortName}
                      domain={company.primaryDomain}
                      size="md"
                    />
                    <div>
                      <Link
                        href={`/company/${company.slug}`}
                        className="font-serif text-lg font-bold text-[#141413] hover:text-[#0f4c5c] hover:underline"
                      >
                        {company.displayName}
                      </Link>
                      <div className="font-mono text-[11px] text-[#6e6a62]">
                        {company.productCount} rated products · scores {company.minScore}–
                        {company.maxScore}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Product Grade Breakdown Pills (No synthetic company grade) */}
                <div className="mt-4">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6e6a62]">
                    Product Grade Breakdown
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {GRADE_ORDER.filter((g) => company.gradeDistribution[g] > 0).map((g) => (
                      <span
                        key={g}
                        className={`inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 font-mono text-xs font-bold tabular-nums ${GRADE_PILL_STYLES[g]}`}
                      >
                        <span>{company.gradeDistribution[g]}</span>
                        <span>Grade {g}</span>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Product List */}
                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {company.products.map((p) => (
                    <Link
                      key={p.record.slug}
                      href={`/service/${p.record.slug}`}
                      className="rounded-sm border border-[#ece8df] bg-[#faf9f6] px-2 py-0.5 text-xs text-[#141413] hover:border-[#0f4c5c] hover:text-[#0f4c5c]"
                    >
                      {p.record.name}{" "}
                      <span className="font-mono font-semibold text-[#57534e]">
                        ({p.score.grade})
                      </span>
                    </Link>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#ece8df] pt-3 text-xs">
                {company.sharedPortals[0] ? (
                  <a
                    href={company.sharedPortals[0].url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#0f4c5c] hover:underline"
                  >
                    <span>{company.sharedPortals[0].name}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[#6e6a62]">
                    <Layers className="h-3 w-3" />
                    <span>Per-product portals</span>
                  </span>
                )}

                <Link
                  href={`/company/${company.slug}`}
                  className="font-mono font-semibold text-[#141413] hover:text-[#0f4c5c]"
                >
                  View Profile →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Single-Product Parent Companies Directory */}
      <section className="mt-10 rounded-sm border border-[#dfdbd2] bg-white p-6">
        <div className="flex items-center gap-2 border-b border-[#ece8df] pb-3">
          <Building2 className="h-4 w-4 text-[#0f4c5c]" />
          <h2 className="font-serif text-xl font-bold text-[#141413]">
            Single-Product Parent Companies ({singleProduct.length})
          </h2>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {singleProduct.map((company) => {
            const product = company.products[0];
            return (
              <Link
                key={company.slug}
                href={`/company/${company.slug}`}
                prefetch={false}
                className="flex items-center justify-between gap-2 rounded-sm border border-[#ece8df] bg-[#faf9f6] px-3 py-2 text-xs hover:border-[#0f4c5c] hover:bg-white transition-colors"
              >
                <div className="min-w-0">
                  <div className="truncate font-semibold text-[#141413]">
                    {company.displayName}
                  </div>
                  <div className="truncate text-[11px] text-[#6e6a62]">
                    {product.record.name}
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-sm border px-1.5 py-0.5 font-mono text-[11px] font-bold ${GRADE_PILL_STYLES[product.score.grade]}`}
                >
                  {product.score.grade} · {product.score.compositeScore}
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
