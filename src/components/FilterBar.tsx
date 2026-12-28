"use client";

import { memo, useEffect, useRef } from "react";
import { RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import type { Grade } from "@/schema/score";
import type { VerticalMeta, VerticalSlug } from "@/schema/service";
import { cn } from "@/lib/cn";
import { GRADE_STYLES } from "./GradeBadge";

export type FormatFilter = "all" | "json" | "csv" | "api" | "html_pdf_only";
export type SpeedFilter = "all" | "under_1h" | "under_24h" | "under_7d" | "slow_30_45d";

export interface FilterState {
  q: string;
  vertical: VerticalSlug | "all";
  grades: Grade[];
  format: FormatFilter;
  speed: SpeedFilter;
  allUsOnly: boolean;
  hideConfirmTrap: boolean;
  hasApiOnly: boolean;
  verifiedOnly: boolean;
}

export const DEFAULT_FILTER_STATE: FilterState = {
  q: "",
  vertical: "all",
  grades: [],
  format: "all",
  speed: "all",
  allUsOnly: false,
  hideConfirmTrap: false,
  hasApiOnly: false,
  verifiedOnly: false,
};

interface FilterBarProps {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  verticals: VerticalMeta[];
  resultCount: number;
  totalCount: number;
}

const ALL_GRADES: Grade[] = ["A", "B", "C", "D", "F"];

export const FilterBar = memo(function FilterBar({
  filters,
  onChange,
  verticals,
  resultCount,
  totalCount,
}: FilterBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const hasActiveFilters =
    filters.q.trim() !== "" ||
    filters.vertical !== "all" ||
    filters.grades.length > 0 ||
    filters.format !== "all" ||
    filters.speed !== "all" ||
    filters.allUsOnly ||
    filters.hideConfirmTrap ||
    filters.hasApiOnly ||
    filters.verifiedOnly;

  function toggleGrade(grade: Grade) {
    const exists = filters.grades.includes(grade);
    const nextGrades = exists
      ? filters.grades.filter((g) => g !== grade)
      : [...filters.grades, grade];
    onChange({ ...filters, grades: nextGrades });
  }

  return (
    <section
      aria-label="Filter and search services"
      className="rounded-sm border border-[#dfdbd2] bg-white p-4 shadow-[0_1px_2px_rgba(20,20,19,0.04)]"
    >
      {/* Row 1: Search + Vertical + Format + Speed */}
      <div className="grid gap-3 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <label htmlFor="index-search" className="sr-only">
            Search indexed products and parent companies
          </label>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e6a62]" />
          <input
            ref={inputRef}
            id="index-search"
            type="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            value={filters.q}
            onChange={(e) => onChange({ ...filters, q: e.target.value })}
            placeholder="Search service, parent company, or domain..."
            className="w-full rounded-sm border border-[#c5bfb3] bg-[#faf9f6] py-2 pl-9 pr-16 text-sm text-[#141413] placeholder:text-[#6e6a62] focus:border-[#0f4c5c] focus:bg-white focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {filters.q ? (
            <button
              type="button"
              onClick={() => onChange({ ...filters, q: "" })}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-sm p-1 text-[#6e6a62] hover:bg-[#ece8df] hover:text-[#141413]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded-sm border border-[#dfdbd2] bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#6e6a62] sm:inline-block">
              ⌘K
            </kbd>
          )}
        </div>

        <div className="md:col-span-3">
          <label htmlFor="vertical-filter" className="sr-only">
            Industry Vertical
          </label>
          <select
            id="vertical-filter"
            value={filters.vertical}
            onChange={(e) =>
              onChange({
                ...filters,
                vertical: e.target.value as VerticalSlug | "all",
              })
            }
            className="w-full rounded-sm border border-[#c5bfb3] bg-white px-3 py-2 text-sm text-[#141413] focus:border-[#0f4c5c] focus:outline-none"
          >
            <option value="all">
              All {verticals.length} Verticals ({totalCount})
            </option>
            {verticals.map((v) => (
              <option key={v.slug} value={v.slug}>
                {v.name} ({v.targetCount})
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label htmlFor="format-filter" className="sr-only">
            Export Format
          </label>
          <select
            id="format-filter"
            value={filters.format}
            onChange={(e) =>
              onChange({ ...filters, format: e.target.value as FormatFilter })
            }
            className="w-full rounded-sm border border-[#c5bfb3] bg-white px-3 py-2 text-sm text-[#141413] focus:border-[#0f4c5c] focus:outline-none"
          >
            <option value="all">All Formats</option>
            <option value="json">JSON / JSONL</option>
            <option value="csv">CSV / TSV</option>
            <option value="api">Portability API</option>
            <option value="html_pdf_only">HTML / PDF Only</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <label htmlFor="speed-filter" className="sr-only">
            Turnaround Speed
          </label>
          <select
            id="speed-filter"
            value={filters.speed}
            onChange={(e) =>
              onChange({ ...filters, speed: e.target.value as SpeedFilter })
            }
            className="w-full rounded-sm border border-[#c5bfb3] bg-white px-3 py-2 text-sm text-[#141413] focus:border-[#0f4c5c] focus:outline-none"
          >
            <option value="all">Any Speed</option>
            <option value="under_1h">&lt; 1 hour</option>
            <option value="under_24h">&lt; 24 hours</option>
            <option value="under_7d">&lt; 7 days</option>
            <option value="slow_30_45d">30–45+ days</option>
          </select>
        </div>
      </div>

      {/* Row 2: Grade Pills + Parity & Friction Toggles */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-[#ece8df] pt-3.5">
        <div className="flex flex-wrap items-center gap-3">
          {/* Grade pills */}
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#6e6a62]">
              <SlidersHorizontal className="h-3 w-3" />
              Grade:
            </span>
            {ALL_GRADES.map((grade) => {
              const active = filters.grades.includes(grade);
              const styles = GRADE_STYLES[grade];
              return (
                <button
                  key={grade}
                  type="button"
                  onClick={() => toggleGrade(grade)}
                  aria-pressed={active}
                  className={cn(
                    "h-7 w-7 rounded-sm border font-mono text-xs font-bold transition-colors",
                    active
                      ? cn(styles.solid, "border-transparent shadow-xs")
                      : "border-[#dfdbd2] bg-[#faf9f6] text-[#4a4843] hover:border-[#141413] hover:text-[#141413]"
                  )}
                >
                  {grade}
                </button>
              );
            })}
          </div>

          <span className="hidden h-5 w-px bg-[#dfdbd2] sm:inline-block" />

          {/* Boolean toggles */}
          <div className="flex flex-wrap items-center gap-1.5">
            <ToggleChip
              active={filters.allUsOnly}
              onClick={() => onChange({ ...filters, allUsOnly: !filters.allUsOnly })}
              label="All US Users"
            />
            <ToggleChip
              active={filters.hideConfirmTrap}
              onClick={() =>
                onChange({ ...filters, hideConfirmTrap: !filters.hideConfirmTrap })
              }
              label="Hide Confirmation Traps"
            />
            <ToggleChip
              active={filters.hasApiOnly}
              onClick={() => onChange({ ...filters, hasApiOnly: !filters.hasApiOnly })}
              label="Has Direct API"
            />
            <ToggleChip
              active={filters.verifiedOnly}
              onClick={() =>
                onChange({ ...filters, verifiedOnly: !filters.verifiedOnly })
              }
              label="Deep Audited Only"
            />
          </div>
        </div>

        {/* Result counter & reset */}
        <div className="flex items-center gap-3 text-xs">
          <span className="font-mono tabular-nums text-[#4a4843]">
            Showing <strong className="text-[#141413]">{resultCount}</strong> of{" "}
            {totalCount}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => onChange(DEFAULT_FILTER_STATE)}
              className="inline-flex items-center gap-1 rounded-sm border border-[#dfdbd2] bg-[#faf9f6] px-2 py-1 font-medium text-[#141413] hover:bg-[#ece8df]"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>
      </div>
    </section>
  );
});

function ToggleChip({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-sm border px-2.5 py-1 text-xs font-medium transition-colors",
        active
          ? "border-[#0f4c5c] bg-[#0f4c5c] text-white"
          : "border-[#dfdbd2] bg-[#faf9f6] text-[#4a4843] hover:border-[#141413] hover:text-[#141413]"
      )}
    >
      {label}
    </button>
  );
}
