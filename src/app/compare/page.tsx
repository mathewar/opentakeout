import type { Metadata } from "next";
import { Suspense } from "react";
import { serviceRepository } from "@/lib/repository";
import { toCompareItem } from "@/lib/projections";
import { CompareClient } from "@/components/CompareClient";

export const metadata: Metadata = {
  title: "Side-by-Side Service Comparison",
  description:
    "Compare CCPA/CPRA data export grades, formats, delivery speeds, completeness layers, and dark-pattern flags across up to 4 US consumer services.",
};

export default function ComparePage() {
  const services = serviceRepository.getAllServices().map(toCompareItem);
  const verticals = serviceRepository.getVerticals();

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-[#6e6a62]">
          Loading comparison matrix…
        </div>
      }
    >
      <CompareClient services={services} verticals={verticals} />
    </Suspense>
  );
}
