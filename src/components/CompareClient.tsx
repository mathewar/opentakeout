"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Check,
  Download,
  ExternalLink,
  Link2,
  Plus,
  Printer,
  X,
} from "lucide-react";
import type { DataLayerCoverage, VerticalMeta, VerticalSlug } from "@/schema/service";
import type { CompareServiceItem } from "@/lib/projections";
import { formatExpiryWindow, formatSpeedBucket } from "@/engine/scorer";
import { serializeCompareItemsToCsv } from "@/engine/csv";
import { GradeBadge, ServiceMonogram } from "./GradeBadge";
import { DimensionRatingCell } from "./RatingCircles";
import { FrictionBadges } from "./FrictionBadges";
import { VerificationBadge } from "./VerificationBadge";

interface CompareClientProps {
  services: CompareServiceItem[];
  verticals: VerticalMeta[];
}

const PRESETS: Array<{ label: string; slugs: string[] }> = [
  { label: "Retail Giants", slugs: ["amazon", "walmart", "target", "instacart"] },
  { label: "AI Assistants", slugs: ["chatgpt", "claude", "google-gemini", "notion"] },
  { label: "Cloud & Photos", slugs: ["google-photos", "icloud-photos", "dropbox", "microsoft-onedrive"] },
  { label: "Email Providers", slugs: ["gmail", "icloud-mail", "outlook-com", "proton-mail"] },
  { label: "Dating Apps", slugs: ["hinge", "tinder", "bumble", "grindr"] },
  { label: "Healthcare & Insurance", slugs: ["epic-mychart", "cvs", "geico", "progressive"] },
  { label: "Reading & Learning", slugs: ["goodreads", "kindle", "duolingo", "coursera"] },
  { label: "Open Social vs. Walled Gardens", slugs: ["bluesky", "mastodon", "threads", "facebook"] },
  { label: "Social Platforms", slugs: ["instagram", "tiktok", "x", "reddit"] },
  { label: "Fitness & Wearables", slugs: ["strava", "whoop", "peloton", "garmin-connect"] },
];

function formatCoverage(c: DataLayerCoverage): string {
  switch (c) {
    case "full":
      return "Full";
    case "partial":
      return "Partial";
    case "excluded":
      return "Excluded";
    case "not_applicable":
      return "N/A";
  }
}

function parseInitialSlugs(
  searchParams: URLSearchParams,
  bySlug: Map<string, CompareServiceItem>
): string[] {
  const raw = searchParams.get("s") || searchParams.get("services");
  if (!raw) return ["amazon", "walmart", "target"];
  const unique: string[] = [];
  for (const part of raw.split(",")) {
    const slug = part.trim().toLowerCase();
    if (bySlug.has(slug) && !unique.includes(slug) && unique.length < 4) {
      unique.push(slug);
    }
  }
  return unique;
}

export function CompareClient({ services, verticals }: CompareClientProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pickerValue, setPickerValue] = useState("");
  const [copied, setCopied] = useState(false);

  const bySlug = useMemo(
    () => new Map(services.map((s) => [s.slug, s])),
    [services]
  );
  const verticalMap = useMemo(
    () => new Map<VerticalSlug, VerticalMeta>(verticals.map((v) => [v.slug, v])),
    [verticals]
  );

  // Instant local selection state initialized from URL (?s= or ?services=)
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(() =>
    parseInitialSlugs(searchParams, bySlug)
  );

  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const sp = new URLSearchParams();
    if (selectedSlugs.length > 0) sp.set("s", selectedSlugs.join(","));
    const qs = sp.toString();
    const nextUrl = qs ? `${pathname}?${qs}` : pathname;
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(null, "", nextUrl);
    }
  }, [pathname, selectedSlugs]);

  const selectedEntries = useMemo(
    () =>
      selectedSlugs
        .map((s) => bySlug.get(s))
        .filter((e): e is CompareServiceItem => Boolean(e)),
    [bySlug, selectedSlugs]
  );

  const updateSlugs = useCallback((next: string[]) => {
    setSelectedSlugs(next);
  }, []);

  function handleAdd(slug: string) {
    if (!slug || selectedSlugs.includes(slug) || selectedSlugs.length >= 4) return;
    updateSlugs([...selectedSlugs, slug]);
    setPickerValue("");
  }

  function handleRemove(slug: string) {
    updateSlugs(selectedSlugs.filter((s) => s !== slug));
  }

  function handleDownloadCsv() {
    if (selectedEntries.length === 0) return;
    const csv = serializeCompareItemsToCsv(selectedEntries);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `opentakeout-compare-${selectedSlugs.join("-vs-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleCopyUrl() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  }

  const sortedServices = useMemo(
    () => [...services].sort((a, b) => a.name.localeCompare(b.name)),
    [services]
  );

  const availableOptions = useMemo(() => {
    const selectedSet = new Set(selectedSlugs);
    return sortedServices.filter((s) => !selectedSet.has(s.slug));
  }, [selectedSlugs, sortedServices]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#dfdbd2] pb-6 md:flex-row md:items-end">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#0f4c5c]">
            Side-by-Side Comparison Matrix
          </p>
          <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#141413]">
            Compare Data Portability Across Up to 4 Services
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#57534e]">
            Align composite grades, 5 dimension scores, delivery speeds,
            archive formats, data layers, and dark-pattern flags row by row.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyUrl}
            className="inline-flex items-center gap-1.5 rounded-sm border border-[#dfdbd2] bg-white px-3 py-2 text-xs font-semibold text-[#141413] hover:border-[#141413]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#146c43]" />
                Copied Share URL
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5" />
                Copy Share Link
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={selectedEntries.length === 0}
            className="inline-flex items-center gap-1.5 rounded-sm border border-[#141413] bg-white px-3 py-2 text-xs font-semibold text-[#141413] hover:bg-[#141413] hover:text-white disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            Download Comparison CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-sm border border-[#dfdbd2] bg-white px-3 py-2 text-xs font-semibold text-[#141413] hover:border-[#141413]"
          >
            <Printer className="h-3.5 w-3.5" />
            Print
          </button>
        </div>
      </div>

      {/* Picker & Presets */}
      <div className="no-print mt-5 flex flex-col justify-between gap-3 rounded-sm border border-[#dfdbd2] bg-white p-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#6e6a62]">
            Presets:
          </span>
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => updateSlugs(preset.slugs)}
              className="rounded-sm border border-[#dfdbd2] bg-[#faf9f6] px-2.5 py-1 text-xs font-medium text-[#141413] hover:border-[#0f4c5c] hover:text-[#0f4c5c]"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="add-service-picker" className="sr-only">
            Add a service to compare
          </label>
          <select
            id="add-service-picker"
            value={pickerValue}
            disabled={selectedSlugs.length >= 4}
            onChange={(e) => handleAdd(e.target.value)}
            className="rounded-sm border border-[#c5bfb3] bg-white px-3 py-1.5 text-xs text-[#141413] disabled:bg-[#f1efe9]"
          >
            <option value="">
              {selectedSlugs.length >= 4
                ? "Maximum 4 services selected"
                : "+ Add service to compare..."}
            </option>
            {availableOptions.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name} ({s.grade} · {s.compositeScore})
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!pickerValue || selectedSlugs.length >= 4}
            onClick={() => handleAdd(pickerValue)}
            className="inline-flex items-center gap-1 rounded-sm bg-[#0f4c5c] px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </div>
      </div>

      {/* Synchronized Comparison Grid */}
      {selectedEntries.length === 0 ? (
        <div className="mt-6 rounded-sm border border-[#dfdbd2] bg-white p-12 text-center">
          <p className="font-serif text-lg font-semibold text-[#141413]">
            Select at least one service above to begin comparing.
          </p>
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-sm border border-[#dfdbd2] bg-white shadow-[0_1px_2px_rgba(20,20,19,0.04)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-2 border-[#141413] bg-[#f1efe9] align-top">
                  <th className="w-52 px-4 py-4 font-mono text-[11px] uppercase tracking-wider text-[#4a4843]">
                    Criterion
                  </th>
                  {selectedEntries.map((entry) => (
                    <th key={entry.slug} className="min-w-[200px] px-4 py-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5">
                          <ServiceMonogram
                            name={entry.name}
                            domain={entry.primaryDomain}
                            size="sm"
                          />
                          <div>
                            <Link
                              href={`/service/${entry.slug}`}
                              className="font-serif text-base font-bold text-[#141413] hover:text-[#0f4c5c] hover:underline"
                            >
                              {entry.name}
                            </Link>
                            <div className="text-[11px] font-normal text-[#6e6a62]">
                              {verticalMap.get(entry.vertical)?.shortName}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemove(entry.slug)}
                          aria-label={`Remove ${entry.name}`}
                          className="no-print rounded-sm p-1 text-[#6e6a62] hover:bg-[#dfdbd2] hover:text-[#141413]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-[#ece8df]">
                <CompareRow label="Overall Grade & Score" highlight>
                  {selectedEntries.map((e) => (
                    <td key={e.slug} className="px-4 py-3.5">
                      <GradeBadge
                        grade={e.grade}
                        score={e.compositeScore}
                        showMax
                      />
                      <div className="mt-1 font-mono text-[11px] text-[#6e6a62]">
                        Overall #{e.overallRank}/{services.length} · Vertical #{e.verticalRank}/
                        {e.verticalTotal}
                      </div>
                    </td>
                  ))}
                </CompareRow>

                <CompareRow label="Verification Status">
                  {selectedEntries.map((e) => (
                    <td key={e.slug} className="px-4 py-3">
                      <VerificationBadge level={e.verificationLevel} compact />
                    </td>
                  ))}
                </CompareRow>

                <CompareRow label="1. Format & Machine Readability (25)">
                  {selectedEntries.map((e) => (
                    <td key={e.slug} className="px-4 py-3">
                      <DimensionRatingCell
                        dimension={e.dimensions.format}
                        showScoreText
                      />
                    </td>
                  ))}
                </CompareRow>

                <CompareRow label="2. Data Completeness & Scope (25)">
                  {selectedEntries.map((e) => (
                    <td key={e.slug} className="px-4 py-3">
                      <DimensionRatingCell
                        dimension={e.dimensions.completeness}
                        showScoreText
                      />
                    </td>
                  ))}
                </CompareRow>

                <CompareRow label="3. Request Friction & Access UX (20)">
                  {selectedEntries.map((e) => (
                    <td key={e.slug} className="px-4 py-3">
                      <DimensionRatingCell
                        dimension={e.dimensions.friction}
                        showScoreText
                      />
                    </td>
                  ))}
                </CompareRow>

                <CompareRow label="4. Turnaround Speed & Window (20)">
                  {selectedEntries.map((e) => (
                    <td key={e.slug} className="px-4 py-3">
                      <DimensionRatingCell
                        dimension={e.dimensions.speed}
                        showScoreText
                      />
                    </td>
                  ))}
                </CompareRow>

                <CompareRow label="5. CCPA Parity & Governance (10)">
                  {selectedEntries.map((e) => (
                    <td key={e.slug} className="px-4 py-3">
                      <DimensionRatingCell
                        dimension={e.dimensions.governance}
                        showScoreText
                      />
                    </td>
                  ))}
                </CompareRow>

                <CompareRow label="Typical Wait Time">
                  {selectedEntries.map((e) => (
                    <td key={e.slug} className="px-4 py-3 font-mono text-xs">
                      <div className="font-semibold text-[#141413]">
                        {formatSpeedBucket(e.typicalSpeedBucket)}
                      </div>
                      <div className="text-[#6e6a62]">
                        Max claimed: {e.statutoryMaxDays} days
                      </div>
                    </td>
                  ))}
                </CompareRow>

                <CompareRow label="Download Link Expiry">
                  {selectedEntries.map((e) => (
                    <td key={e.slug} className="px-4 py-3 font-mono text-xs">
                      {formatExpiryWindow(e.downloadLinkExpiryHours)}
                    </td>
                  ))}
                </CompareRow>

                <CompareRow label="Container & File Formats">
                  {selectedEntries.map((e) => (
                    <td key={e.slug} className="px-4 py-3 font-mono text-xs">
                      <div className="font-semibold text-[#141413]">
                        {e.containerFormat}
                      </div>
                      <div className="mt-0.5 text-[#57534e]">
                        {e.fileFormats.join(", ")}
                      </div>
                    </td>
                  ))}
                </CompareRow>

                <CompareRow label="Selective Export / Portability API">
                  {selectedEntries.map((e) => (
                    <td key={e.slug} className="px-4 py-3 text-xs">
                      <div>
                        Selective:{" "}
                        <strong>
                          {e.supportsSelectiveCategories ? "Yes" : "No"}
                        </strong>
                      </div>
                      <div>
                        Direct API:{" "}
                        <strong>
                          {e.hasDirectPortabilityApi ? "Yes" : "No"}
                        </strong>
                      </div>
                    </td>
                  ))}
                </CompareRow>

                <CompareRow label="Layer A — Provided Content">
                  {selectedEntries.map((e) => (
                    <td key={e.slug} className="px-4 py-3 font-mono text-xs">
                      {formatCoverage(e.layerA)}
                    </td>
                  ))}
                </CompareRow>

                <CompareRow label="Layer B — Transactional History">
                  {selectedEntries.map((e) => (
                    <td key={e.slug} className="px-4 py-3 font-mono text-xs">
                      {formatCoverage(e.layerB)}
                    </td>
                  ))}
                </CompareRow>

                <CompareRow label="Layer C — Metadata & Graph">
                  {selectedEntries.map((e) => (
                    <td key={e.slug} className="px-4 py-3 font-mono text-xs">
                      {formatCoverage(e.layerC)}
                    </td>
                  ))}
                </CompareRow>

                <CompareRow label="Layer D — Inferred & AI Memory">
                  {selectedEntries.map((e) => (
                    <td key={e.slug} className="px-4 py-3 font-mono text-xs">
                      {formatCoverage(e.layerD)}
                    </td>
                  ))}
                </CompareRow>

                <CompareRow label="Geographic Parity">
                  {selectedEntries.map((e) => (
                    <td key={e.slug} className="px-4 py-3 text-xs font-medium">
                      {e.geographicParity === "all_us_users"
                        ? "All US Users"
                        : e.geographicParity === "state_gated_only"
                          ? "CA / State-Gated Only"
                          : "Blocked"}
                    </td>
                  ))}
                </CompareRow>

                <CompareRow label="Friction & Dark-Pattern Flags">
                  {selectedEntries.map((e) => (
                    <td key={e.slug} className="px-4 py-3">
                      <FrictionBadges flags={e.frictionFlags} maxVisible={6} />
                    </td>
                  ))}
                </CompareRow>

                <CompareRow label="Direct Takeout Link">
                  {selectedEntries.map((e) => (
                    <td key={e.slug} className="px-4 py-3">
                      {e.dsarPortalUrl ? (
                        <a
                          href={e.dsarPortalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-sm border border-[#141413] px-2.5 py-1 text-xs font-semibold text-[#141413] hover:bg-[#141413] hover:text-white"
                        >
                          Export Portal
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-xs text-[#6e6a62]">None documented</span>
                      )}
                    </td>
                  ))}
                </CompareRow>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function CompareRow({
  label,
  highlight = false,
  children,
}: {
  label: string;
  highlight?: boolean;
  children: React.ReactNode;
}) {
  return (
    <tr className={highlight ? "bg-[#faf8f3]" : undefined}>
      <th
        scope="row"
        className="px-4 py-3 font-mono text-[11px] font-semibold uppercase tracking-wide text-[#4a4843]"
      >
        {label}
      </th>
      {children}
    </tr>
  );
}
