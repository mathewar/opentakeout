"use client";

import { useCallback, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Download, ShieldCheck } from "lucide-react";
import type { CompiledServiceEntry, EcosystemSummary, Grade } from "@/schema/score";
import type { VerticalMeta, VerticalSlug } from "@/schema/service";
import {
  DEFAULT_FILTER_STATE,
  FilterBar,
  type FilterState,
  type FormatFilter,
  type SpeedFilter,
} from "./FilterBar";
import { LeaderboardTable, type SortDir, type SortKey } from "./LeaderboardTable";
import { CompareTray } from "./CompareTray";
import { GradeBadge } from "./GradeBadge";
import { RatingLegend } from "./RatingCircles";

interface LeaderboardClientProps {
  services: CompiledServiceEntry[];
  verticals: VerticalMeta[];
  summary: EcosystemSummary;
}

const VALID_GRADES = new Set<Grade>(["A", "B", "C", "D", "F"]);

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

export function LeaderboardClient({
  services,
  verticals,
  summary,
}: LeaderboardClientProps) {
  const router = useRouter();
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

  const filters = useMemo(
    () => parseFiltersFromParams(searchParams, validVerticalSet),
    [searchParams, validVerticalSet]
  );

  const sortKey = (searchParams.get("sort") as SortKey) || "score";
  const sortDir = (searchParams.get("dir") as SortDir) || "desc";

  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);

  const pushParams = useCallback(
    (nextFilters: FilterState, nextSortKey: SortKey, nextSortDir: SortDir) => {
      const sp = new URLSearchParams();
      if (nextFilters.q.trim()) sp.set("q", nextFilters.q.trim());
      if (nextFilters.vertical !== "all") sp.set("vertical", nextFilters.vertical);
      if (nextFilters.grades.length > 0) sp.set("grade", nextFilters.grades.join(","));
      if (nextFilters.format !== "all") sp.set("format", nextFilters.format);
      if (nextFilters.speed !== "all") sp.set("speed", nextFilters.speed);
      if (nextFilters.allUsOnly) sp.set("allUs", "1");
      if (nextFilters.hideConfirmTrap) sp.set("noTrap", "1");
      if (nextFilters.hasApiOnly) sp.set("api", "1");
      if (nextFilters.verifiedOnly) sp.set("verified", "1");
      if (nextSortKey !== "score") sp.set("sort", nextSortKey);
      if (nextSortDir !== "desc") sp.set("dir", nextSortDir);

      const qs = sp.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router]
  );

  const handleFiltersChange = useCallback(
    (next: FilterState) => {
      pushParams(next, sortKey, sortDir);
    },
    [pushParams, sortDir, sortKey]
  );

  const handleSort = useCallback(
    (key: SortKey) => {
      const nextDir: SortDir =
        sortKey === key
          ? sortDir === "desc"
            ? "asc"
            : "desc"
          : key === "name" || key === "wait"
            ? "asc"
            : "desc";
      pushParams(filters, key, nextDir);
    },
    [filters, pushParams, sortDir, sortKey]
  );

  const handleToggleCompare = useCallback((slug: string) => {
    setSelectedSlugs((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= 4) return prev;
      return [...prev, slug];
    });
  }, []);

  const filteredAndSorted = useMemo(() => {
    const query = filters.q.trim().toLowerCase();

    const filtered = services.filter((entry) => {
      const { record, score } = entry;

      if (query) {
        const haystack = `${record.name} ${record.parent_company} ${record.primary_domain} ${record.slug}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      if (filters.vertical !== "all" && record.vertical !== filters.vertical) {
        return false;
      }

      if (filters.grades.length > 0 && !filters.grades.includes(score.grade)) {
        return false;
      }

      if (filters.format === "json") {
        if (
          !record.export_format.file_formats.includes("JSON") &&
          !record.export_format.file_formats.includes("JSONL")
        ) {
          return false;
        }
      } else if (filters.format === "csv") {
        if (
          !record.export_format.file_formats.includes("CSV") &&
          !record.export_format.file_formats.includes("TSV")
        ) {
          return false;
        }
      } else if (filters.format === "api") {
        if (!record.export_format.has_direct_portability_api) return false;
      } else if (filters.format === "html_pdf_only") {
        if (
          record.export_format.primary_tier !== "pdf_only" &&
          record.export_format.primary_tier !== "html_only"
        ) {
          return false;
        }
      }

      if (filters.speed === "under_1h") {
        if (record.delivery_sla.typical_hours_max > 1) return false;
      } else if (filters.speed === "under_24h") {
        if (
          record.delivery_sla.typical_speed_bucket !== "instant_under_15m" &&
          record.delivery_sla.typical_speed_bucket !== "same_day_under_24h"
        ) {
          return false;
        }
      } else if (filters.speed === "under_7d") {
        if (
          record.delivery_sla.typical_speed_bucket !== "instant_under_15m" &&
          record.delivery_sla.typical_speed_bucket !== "same_day_under_24h" &&
          record.delivery_sla.typical_speed_bucket !== "multi_day_1_to_7d"
        ) {
          return false;
        }
      } else if (filters.speed === "slow_30_45d") {
        if (
          record.delivery_sla.typical_speed_bucket !== "statutory_limit_31_to_45d" &&
          record.delivery_sla.typical_speed_bucket !== "extended_over_45d"
        ) {
          return false;
        }
      }

      if (filters.allUsOnly && record.governance.geographic_parity !== "all_us_users") {
        return false;
      }

      if (
        filters.hideConfirmTrap &&
        record.request_flow.requires_secondary_email_confirmation
      ) {
        return false;
      }

      if (filters.hasApiOnly && !record.export_format.has_direct_portability_api) {
        return false;
      }

      if (
        filters.verifiedOnly &&
        record.audit_metadata.verification_level === "pending_deep_audit"
      ) {
        return false;
      }

      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      const mult = sortDir === "desc" ? -1 : 1;
      switch (sortKey) {
        case "name":
          return mult * a.record.name.localeCompare(b.record.name);
        case "format":
          return (
            mult *
            (a.score.dimensions.format.points - b.score.dimensions.format.points)
          );
        case "completeness":
          return (
            mult *
            (a.score.dimensions.completeness.points -
              b.score.dimensions.completeness.points)
          );
        case "friction":
          return (
            mult *
            (a.score.dimensions.friction.points - b.score.dimensions.friction.points)
          );
        case "speed":
          return (
            mult *
            (a.score.dimensions.speed.points - b.score.dimensions.speed.points)
          );
        case "governance":
          return (
            mult *
            (a.score.dimensions.governance.points -
              b.score.dimensions.governance.points)
          );
        case "wait":
          return (
            mult *
            (a.record.delivery_sla.typical_hours_max -
              b.record.delivery_sla.typical_hours_max)
          );
        case "score":
        default:
          return mult * (a.score.compositeScore - b.score.compositeScore);
      }
    });

    return sorted;
  }, [filters, services, sortDir, sortKey]);

  const selectedEntries = useMemo(
    () =>
      selectedSlugs
        .map((slug) => services.find((s) => s.record.slug === slug))
        .filter((s): s is CompiledServiceEntry => Boolean(s)),
    [selectedSlugs, services]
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
        selectedSlugs={selectedSlugs}
        onToggleCompare={handleToggleCompare}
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
