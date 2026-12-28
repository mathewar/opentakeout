import type { Metadata } from "next";
import { serviceRepository } from "@/lib/repository";
import { getCompanySlug } from "@/lib/companies";
import seededNominationsRaw from "../../../data/nominations.json";
import {
  NominateClient,
  type ExistingProductRef,
  type SeededNomination,
} from "@/components/NominateClient";

export const metadata: Metadata = {
  title: "Nominate a Product",
  description:
    "Nominate a US consumer app, B2B SaaS platform, regional bank, or healthcare portal to be deep-audited and added to the living OpenTakeout Data Portability Index.",
};

export default function NominatePage() {
  const existingProducts: ExistingProductRef[] = serviceRepository
    .getAllServices()
    .map((entry) => ({
      slug: entry.record.slug,
      name: entry.record.name,
      domain: entry.record.primary_domain,
      parentCompany: entry.record.parent_company,
      companySlug: getCompanySlug(entry.record.parent_company),
      grade: entry.score.grade,
      score: entry.score.compositeScore,
    }));

  const seededNominations = seededNominationsRaw as SeededNomination[];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 border-b border-[#dfdbd2] pb-6">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#0f4c5c]">
          Beyond 200 · Living Index ({existingProducts.length} Everyday US Products &amp; Growing)
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#141413] sm:text-4xl">
          Nominate a Product for Audit
        </h1>
        <p className="mt-2.5 max-w-3xl text-base leading-relaxed text-[#4a4843]">
          OpenTakeout aims to cover the{" "}
          <strong className="text-[#141413]">
            everyday apps and services used by 95% of the US population
          </strong>
          —not an arbitrary fixed list. Nominate any widely used consumer app, dating
          platform, healthcare portal, regional bank, or B2B tool missing from the index.
        </p>
      </div>

      <NominateClient
        existingProducts={existingProducts}
        seededNominations={seededNominations}
      />
    </div>
  );
}
