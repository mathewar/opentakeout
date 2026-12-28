import type { Metadata } from "next";
import { Suspense } from "react";
import { serviceRepository } from "@/lib/repository";
import {
  ZipInspectorClient,
  type InspectorServiceOption,
} from "@/components/ZipInspectorClient";

export const metadata: Metadata = {
  title: "Zero-PII Browser ZIP Inspector",
  description:
    "Inspect any CCPA/CPRA takeout .zip archive 100% locally in your browser. Verify machine-readable formats, detect PDF flat dumps, and generate zero-PII audit evidence without uploading a single byte.",
};

export default function InspectPage() {
  const services: InspectorServiceOption[] = serviceRepository
    .getAllServices()
    .map((entry) => ({
      slug: entry.record.slug,
      name: entry.record.name,
      parentCompany: entry.record.parent_company,
      grade: entry.score.grade,
      score: entry.score.compositeScore,
      expectedFormats: entry.record.export_format.file_formats,
      hasReadme: entry.record.export_format.has_data_dictionary_readme,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 border-b border-[#dfdbd2] pb-6">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#0f4c5c]">
          Local Takeout Verification Tool
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#141413] sm:text-4xl">
          Zero-PII Browser ZIP Inspector
        </h1>
        <p className="mt-2.5 max-w-3xl text-base leading-relaxed text-[#4a4843]">
          Just received a CCPA/CPRA takeout download? Drop the <code>.zip</code> below to
          audit its file formats, check for a README data dictionary, flag flat PDF dumps,
          and compare it against OpenTakeout&apos;s scorecard—strictly inside your browser.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-sm border border-[#dfdbd2] bg-white p-8 text-sm text-[#6e6a62]">
            Loading ZIP Inspector…
          </div>
        }
      >
        <ZipInspectorClient services={services} />
      </Suspense>
    </div>
  );
}
