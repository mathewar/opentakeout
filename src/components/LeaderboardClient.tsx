"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Download, ShieldCheck } from "lucide-react";
import type { EcosystemSummary, Grade } from "@/schema/score";
import type { VerticalMeta, VerticalSlug } from "@/schema/service";
import type { LeaderboardServiceItem } from "@/lib/projections";
import {
  DEFAULT_FILTER_STATE,
  FilterBar,
  type FilterState,
  type FormatFilter,
  type SpeedFilter,
} from "./FilterBar";
import { LeaderboardTable, type SortDir, type SortKey } from "./LeaderboardTable";
import { CompareTray, type CompareTrayItem } from "./CompareTray";
import { GradeBadge } from "./GradeBadge";
import { RatingLegend } from "./RatingCircles";

interface LeaderboardClientProps {
  services: LeaderboardServiceItem[];
  verticals: VerticalMeta[];
  summary: EcosystemSummary;
}

const VALID_GRADES = new Set<Grade>(["A", "B", "C", "D", "F"]);
const VALID_SORT_KEYS = new Set<SortKey>([
  "score",
  "name",
  "format",
  "completeness",
  "friction",
  "speed",
  "governance",
  "wait",
]);

function parseFiltersFromParams(
  params: URLSearchParams,
  validVerticals: Set<string>
): FilterState {
  const q = params.get("q") ?? "";
  const rawVertical = params.get("vertical") ?? "all";
  const vertical = validVerticals.has(rawVertical)
    ? (rawVertical as VerticalSlug)
    : "all";

  const rawGrades = (params.get("grade") ?? "")
    .split(",")
    .map((g) => g.trim().toUpperCase())
    .filter((g): g is Grade => VALID_GRADES.has(g as Grade));

  const rawFormat = params.get("format") ?? "all";
  const format: FormatFilter =
    rawFormat === "json" ||
    rawFormat === "csv" ||
    rawFormat === "api" ||
    rawFormat === "html_pdf_only"
      ? rawFormat
      : "all";

  const rawSpeed = params.get("speed") ?? "all";
  const speed: SpeedFilter =
    rawSpeed === "under_1h" ||
    rawSpeed === "under_24h" ||
    rawSpeed === "under_7d" ||
    rawSpeed === "slow_30_45d"
      ? rawSpeed
      : "all";

  return {
    q,
    vertical,
    grades: rawGrades,
    format,
    speed,
    allUsOnly: params.get("allUs") === "1",
    hideConfirmTrap: params.get("noTrap") === "1",
    hasApiOnly: params.get("api") === "1",
    verifiedOnly: params.get("verified") === "1",
  };
}

function buildSearchUrl(
  pathname: string,
  filters: FilterState,
  sortKey: SortKey,
  sortDir: SortDir
): string {
  const sp = new URLSearchParams();
  if (filters.q.trim()) sp.set("q", filters.q.trim());
  if (filters.vertical !== "all") sp.set("vertical", filters.vertical);
  if (filters.grades.length > 0) sp.set("grade", filters.grades.join(","));
  if (filters.format !== "all") sp.set("format", filters.format);
  if (filters.speed !== "all") sp.set("speed", filters.speed);
  if (filters.allUsOnly) sp.set("allUs", "1");
  if (filters.hideConfirmTrap) sp.set("noTrap", "1");
  if (filters.hasApiOnly) sp.set("api", "1");
  if (filters.verifiedOnly) sp.set("verified", "1");
  if (sortKey !== "score") sp.set("sort", sortKey);
  if (sortDir !== "desc") sp.set("dir", sortDir);

  const qs = sp.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

export function LeaderboardClient({
  services,
  verticals,
  summary,
}: LeaderboardClientProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const verticalMap = useMemo(
    () => new Map<VerticalSlug, VerticalMeta>(verticals.map((v) => [v.slug, v])),
    [verticals]
  );
  const validVerticalSet = useMemo(
    () => new Set<string>(verticals.map((v) => v.slug)),
    [verticals]
  );
  const bySlug = useMemo(
    () => new Map<string, LeaderboardServiceItem>(services.map((s) => [s.slug, s])),
    [services]
  );

  // Instant local state initialized from URL query params — avoids triggering a
  // Next.js App Router RSC network roundtrip on every keystroke.
  const [filters, setFilters] = useState<FilterState>(() =>
    parseFiltersFromParams(searchParams, validVerticalSet)
  );
  const [sortKey, setSortKey] = useState<SortKey>(() => {
    const raw = searchParams.get("sort") as SortKey | null;
    return raw && VALID_SORT_KEYS.has(raw) ? raw : "score";
  });
  const [sortDir, setSortDir] = useState<SortDir>(() =>
    searchParams.get("dir") === "asc" ? "asc" : "desc"
  );
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);

  // Defer filtering/sorting under rapid typing so keystrokes paint with 0ms lag.
  const deferredFilters = useDeferredValue(filters);
  const deferredSortKey = useDeferredValue(sortKey);
  const deferredSortDir = useDeferredValue(sortDir);

  // Quietly sync URL query string via History API (debounced) without triggering RSC re-fetches.
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      const nextUrl = buildSearchUrl(pathname, filters, sortKey, sortDir);
      const currentUrl = `${window.location.pathname}${window.location.search}`;
      if (nextUrl !== currentUrl) {
        window.history.replaceState(null, "", nextUrl);
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [filters, pathname, sortDir, sortKey]);

  const handleFiltersChange = useCallback((next: FilterState) => {
    setFilters(next);
  }, []);

  const handleSort = useCallback(
    (key: SortKey) => {
      setSortDir((prevDir) => {
        if (sortKey === key) {
          return prevDir === "desc" ? "asc" : "desc";
        }
        return key === "name" || key === "wait" ? "asc" : "desc";
      });
      setSortKey(key);
    },
    [sortKey]
  );

  const handleToggleCompare = useCallback((slug: string) => {
    setSelectedSlugs((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= 4) return prev;
      return [...prev, slug];
    });
  }, []);

  const filteredAndSorted = useMemo(() => {
    const query = deferredFilters.q.trim().toLowerCase();
    const queryTokens = query ? query.split(/\s+/).filter(Boolean) : [];
    const gradeSet =
      deferredFilters.grades.length > 0 ? new Set(deferredFilters.grades) : null;

    const filtered = services.filter((item) => {
      if (queryTokens.length > 0) {
        for (let i = 0; i < queryTokens.length; i++) {
          if (!item.searchText.includes(queryTokens[i])) return false;
        }
      }

      if (
        deferredFilters.vertical !== "all" &&
        item.vertical !== deferredFilters.vertical
      ) {
        return false;
      }

      if (gradeSet && !gradeSet.has(item.grade)) {
        return false;
      }

      if (deferredFilters.format === "json") {
        if (
          !item.fileFormats.includes("JSON") &&
          !item.fileFormats.includes("JSONL")
        ) {
          return false;
        }
      } else if (deferredFilters.format === "csv") {
        if (
          !item.fileFormats.includes("CSV") &&
          !item.fileFormats.includes("TSV")
        ) {
          return false;
        }
      } else if (deferredFilters.format === "api") {
        if (!item.hasDirectPortabilityApi) return false;
      } else if (deferredFilters.format === "html_pdf_only") {
        if (
          item.primaryTier !== "pdf_only" &&
          item.primaryTier !== "html_only"
        ) {
          return false;
        }
      }

      if (deferredFilters.speed === "under_1h") {
        if (item.typicalHoursMax > 1) return false;
      } else if (deferredFilters.speed === "under_24h") {
        if (
          item.typicalSpeedBucket !== "instant_under_15m" &&
          item.typicalSpeedBucket !== "same_day_under_24h"
        ) {
          return false;
        }
      } else if (deferredFilters.speed === "under_7d") {
        if (
          item.typicalSpeedBucket !== "instant_under_15m" &&
          item.typicalSpeedBucket !== "same_day_under_24h" &&
          item.typicalSpeedBucket !== "multi_day_1_to_7d"
        ) {
          return false;
        }
      } else if (deferredFilters.speed === "slow_30_45d") {
        if (
          item.typicalSpeedBucket !== "statutory_limit_31_to_45d" &&
          item.typicalSpeedBucket !== "extended_over_45d"
        ) {
          return false;
        }
      }

      if (deferredFilters.allUsOnly && item.geographicParity !== "all_us_users") {
        return false;
      }

      if (
        deferredFilters.hideConfirmTrap &&
        item.requiresSecondaryEmailConfirmation
      ) {
        return false;
      }

      if (deferredFilters.hasApiOnly && !item.hasDirectPortabilityApi) {
        return false;
      }

      if (
        deferredFilters.verifiedOnly &&
        item.verificationLevel === "pending_deep_audit"
      ) {
        return false;
      }

      return true;
    });

    // Skip copying/sorting when default sort (already pre-sorted by overallRank desc)
    if (deferredSortKey === "score" && deferredSortDir === "desc") {
      return filtered;
    }

    const mult = deferredSortDir === "desc" ? -1 : 1;
    return [...filtered].sort((a, b) => {
      switch (deferredSortKey) {
        case "name":
          return mult * a.name.localeCompare(b.name);
        case "format":
          return mult * (a.dimensions.format.points - b.dimensions.format.points);
        case "completeness":
          return (
            mult *
            (a.dimensions.completeness.points - b.dimensions.completeness.points)
          );
        case "friction":
          return mult * (a.dimensions.friction.points - b.dimensions.friction.points);
        case "speed":
          return mult * (a.dimensions.speed.points - b.dimensions.speed.points);
        case "governance":
          return (
            mult * (a.dimensions.governance.points - b.dimensions.governance.points)
          );
        case "wait":
          return mult * (a.typicalHoursMax - b.typicalHoursMax);
        case "score":
        default:
          return mult * (a.compositeScore - b.compositeScore);
      }
    });
  }, [deferredFilters, deferredSortDir, deferredSortKey, services]);

  const selectedSet = useMemo(() => new Set(selectedSlugs), [selectedSlugs]);

  const selectedEntries: CompareTrayItem[] = useMemo(
    () =>
      selectedSlugs
        .map((slug) => bySlug.get(slug))
        .filter((s): s is LeaderboardServiceItem => Boolean(s))
        .map((s) => ({ slug: s.slug, name: s.name, grade: s.grade })),
    [bySlug, selectedSlugs]
  );

  // Reset pagination key whenever filters or sort order change
  const filterSignature = useMemo(
    () =>
      `${deferredFilters.q}|${deferredFilters.vertical}|${deferredFilters.grades.join(",")}|${deferredFilters.format}|${deferredFilters.speed}|${deferredFilters.allUsOnly}|${deferredFilters.hideConfirmTrap}|${deferredFilters.hasApiOnly}|${deferredFilters.verifiedOnly}|${deferredSortKey}|${deferredSortDir}`,
    [deferredFilters, deferredSortDir, deferredSortKey]
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Editorial Hero Header & Summary Strip */}
      <section className="mb-6">
        <div className="flex flex-col justify-between gap-4 border-b border-[#dfdbd2] pb-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#0f4c5c]">
              Independent CCPA / CPRA Portability Ratings
            </p>
            <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#141413] sm:text-4xl">
              How easily can you take your data out of the apps 95% of Americans use?
            </h1>
            <p className="mt-2.5 text-base leading-relaxed text-[#4a4843]">
              Every company subject to California&apos;s data portability law must provide
              your data in a &ldquo;readily usable format.&rdquo; OpenTakeout is a living
              index grading individual everyday consumer products deterministically from
              observable facts—exposing confirmation traps, PDF dumps, and 45-day clock
              riders.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/inspect"
              className="inline-flex items-center gap-1.5 rounded-sm border border-[#0f4c5c] bg-white px-3 py-2 text-xs font-semibold text-[#0f4c5c] hover:bg-[#0f4c5c] hover:text-white transition-colors"
            >
              <span>Inspect a Takeout ZIP</span>
            </Link>
            <a
              href="/api/v1/index.csv"
              className="inline-flex items-center gap-1.5 rounded-sm border border-[#141413] bg-white px-3 py-2 text-xs font-semibold text-[#141413] hover:bg-[#141413] hover:text-white transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              Download CSV
            </a>
            <Link
              href="/methodology"
              className="inline-flex items-center gap-1.5 rounded-sm bg-[#0f4c5c] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0a3844] transition-colors"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Scoring Rubric
            </Link>
          </div>
        </div>

        {/* Hero Summary KPI Strip */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-sm border border-[#dfdbd2] bg-white p-4">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#6e6a62]">
              Products Indexed
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-serif text-3xl font-bold tabular-nums text-[#141413]">
                {summary.totalServices}
              </span>
              <span className="font-mono text-xs text-[#0f4c5c]">
                {summary.verifiedCount} deep-audited
              </span>
            </div>
            <div className="mt-1 text-xs text-[#6e6a62]">
              Living index · beyond 200 everyday US apps
            </div>
          </div>

          <div className="rounded-sm border border-[#dfdbd2] bg-white p-4">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#6e6a62]">
              Ecosystem Median
            </div>
            <div className="mt-2 flex items-center gap-2.5">
              <GradeBadge
                grade={summary.medianGrade}
                score={summary.medianScore}
                showMax
              />
            </div>
            <div className="mt-1.5 text-xs text-[#6e6a62] tabular-nums">
              Mean score {summary.meanScore} / 100
            </div>
          </div>

          <div className="rounded-sm border border-[#dfdbd2] bg-white p-4">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#6e6a62]">
              Machine-Readable
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-serif text-3xl font-bold tabular-nums text-[#146c43]">
                {summary.machineReadablePct}%
              </span>
              <span className="font-mono text-xs text-[#6e6a62]">JSON / CSV</span>
            </div>
            <div className="mt-1 text-xs text-[#6e6a62]">
              {summary.directApiCount} offer direct portability APIs
            </div>
          </div>

          <div className="rounded-sm border border-[#dfdbd2] bg-white p-4">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#6e6a62]">
              Dark-Pattern Friction
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-serif text-3xl font-bold tabular-nums text-[#b91c1c]">
                {summary.frictionFlaggedPct}%
              </span>
              <span className="font-mono text-xs text-[#6e6a62]">flagged</span>
            </div>
            <div className="mt-1 text-xs text-[#6e6a62]">
              {summary.allUsParityPct}% extend rights to all US users
            </div>
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <FilterBar
        filters={filters}
        onChange={handleFiltersChange}
        verticals={verticals}
        resultCount={filteredAndSorted.length}
        totalCount={services.length}
      />

      {/* Rating Legend & Quick Preset Links */}
      <div className="my-3.5 flex flex-wrap items-center justify-between gap-2 px-0.5">
        <RatingLegend />
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-mono text-[11px] text-[#6e6a62]">Quick views:</span>
          <button
            type="button"
            onClick={() =>
              handleFiltersChange({
                ...DEFAULT_FILTER_STATE,
                grades: ["A"],
              })
            }
            className="underline decoration-[#c5bfb3] underline-offset-2 hover:text-[#0f4c5c]"
          >
            Grade A Leaders
          </button>
          <span className="text-[#c5bfb3]">·</span>
          <button
            type="button"
            onClick={() =>
              handleFiltersChange({
                ...DEFAULT_FILTER_STATE,
                format: "html_pdf_only",
              })
            }
            className="underline decoration-[#c5bfb3] underline-offset-2 hover:text-[#991b1b]"
          >
            PDF Dumps
          </button>
          <span className="text-[#c5bfb3]">·</span>
          <button
            type="button"
            onClick={() =>
              handleFiltersChange({
                ...DEFAULT_FILTER_STATE,
                verifiedOnly: true,
              })
            }
            className="underline decoration-[#c5bfb3] underline-offset-2 hover:text-[#0f4c5c]"
          >
            Flagship Deep Audits ({summary.verifiedCount})
          </button>
        </div>
      </div>

      {/* Dense Comparison Table */}
      <LeaderboardTable
        entries={filteredAndSorted}
        verticalMap={verticalMap}
        sortKey={sortKey}
        sortDir={sortDir}
        onSort={handleSort}
        selectedSet={selectedSet}
        selectedCount={selectedSlugs.length}
        onToggleCompare={handleToggleCompare}
        resetKey={filterSignature}
      />

      {/* Floating Compare Tray */}
      <CompareTray
        selected={selectedEntries}
        onRemove={(slug) =>
          setSelectedSlugs((prev) => prev.filter((s) => s !== slug))
        }
        onClear={() => setSelectedSlugs([])}
      />
    </div>
  );
}
