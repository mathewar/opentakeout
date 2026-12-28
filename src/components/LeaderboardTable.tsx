"use client";

import { memo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown, ExternalLink } from "lucide-react";
import type { VerticalMeta, VerticalSlug } from "@/schema/service";
import type { LeaderboardServiceItem } from "@/lib/projections";
import { formatSpeedBucket } from "@/engine/scorer";
import { cn } from "@/lib/cn";
import { GradeBadge, ServiceMonogram } from "./GradeBadge";
import { DimensionRatingCell } from "./RatingCircles";
import { FrictionBadges } from "./FrictionBadges";
import { VerificationBadge } from "./VerificationBadge";

export type SortKey =
  | "score"
  | "name"
  | "format"
  | "completeness"
  | "friction"
  | "speed"
  | "governance"
  | "wait";

export type SortDir = "asc" | "desc";

const INITIAL_PAGE_SIZE = 50;
const PAGE_INCREMENT = 50;

interface LeaderboardTableProps {
  entries: LeaderboardServiceItem[];
  verticalMap: Map<VerticalSlug, VerticalMeta>;
  sortKey: SortKey;
  sortDir: SortDir;
  onSort: (key: SortKey) => void;
  selectedSet: Set<string>;
  selectedCount: number;
  onToggleCompare: (slug: string) => void;
  resetKey: string;
}

export function LeaderboardTable({
  entries,
  verticalMap,
  sortKey,
  sortDir,
  onSort,
  selectedSet,
  selectedCount,
  onToggleCompare,
  resetKey,
}: LeaderboardTableProps) {
  const [pageState, setPageState] = useState<{ key: string; count: number }>({
    key: resetKey,
    count: INITIAL_PAGE_SIZE,
  });

  const visibleCount =
    pageState.key === resetKey ? pageState.count : INITIAL_PAGE_SIZE;

  if (entries.length === 0) {
    return (
      <div className="rounded-sm border border-[#dfdbd2] bg-white p-12 text-center">
        <p className="font-serif text-lg font-semibold text-[#141413]">
          No services match the current filter combination.
        </p>
        <p className="mt-1 text-sm text-[#6e6a62]">
          Try clearing one or more filters or broadening your search term.
        </p>
      </div>
    );
  }

  const visibleEntries =
    entries.length > visibleCount ? entries.slice(0, visibleCount) : entries;
  const remaining = entries.length - visibleEntries.length;

  return (
    <div className="overflow-hidden rounded-sm border border-[#dfdbd2] bg-white shadow-[0_1px_2px_rgba(20,20,19,0.04)]">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1060px] border-collapse text-left text-sm">
          <thead>
            <tr className="sticky top-0 z-10 border-b-2 border-[#141413] bg-[#f1efe9] text-[11px] font-mono uppercase tracking-wider text-[#4a4843]">
              <th scope="col" className="w-10 px-3 py-3 text-center">
                <span className="sr-only">Compare</span>
                Cmp
              </th>
              <th scope="col" className="w-14 px-2 py-3 text-right">
                <SortButton
                  label="Rank"
                  active={sortKey === "score"}
                  dir={sortDir}
                  onClick={() => onSort("score")}
                  align="right"
                />
              </th>
              <th scope="col" className="px-3 py-3">
                <SortButton
                  label="Service & Vertical"
                  active={sortKey === "name"}
                  dir={sortDir}
                  onClick={() => onSort("name")}
                />
              </th>
              <th scope="col" className="px-3 py-3">
                <SortButton
                  label="Grade"
                  active={sortKey === "score"}
                  dir={sortDir}
                  onClick={() => onSort("score")}
                />
              </th>
              <th scope="col" className="px-2 py-3 text-center">
                <SortButton
                  label="Format"
                  active={sortKey === "format"}
                  dir={sortDir}
                  onClick={() => onSort("format")}
                  align="center"
                />
              </th>
              <th scope="col" className="px-2 py-3 text-center">
                <SortButton
                  label="Scope"
                  active={sortKey === "completeness"}
                  dir={sortDir}
                  onClick={() => onSort("completeness")}
                  align="center"
                />
              </th>
              <th scope="col" className="px-2 py-3 text-center">
                <SortButton
                  label="UX"
                  active={sortKey === "friction"}
                  dir={sortDir}
                  onClick={() => onSort("friction")}
                  align="center"
                />
              </th>
              <th scope="col" className="px-2 py-3 text-center">
                <SortButton
                  label="Speed"
                  active={sortKey === "speed"}
                  dir={sortDir}
                  onClick={() => onSort("speed")}
                  align="center"
                />
              </th>
              <th scope="col" className="px-2 py-3 text-center">
                <SortButton
                  label="Parity"
                  active={sortKey === "governance"}
                  dir={sortDir}
                  onClick={() => onSort("governance")}
                  align="center"
                />
              </th>
              <th scope="col" className="px-3 py-3">
                <SortButton
                  label="Typical Wait"
                  active={sortKey === "wait"}
                  dir={sortDir}
                  onClick={() => onSort("wait")}
                />
              </th>
              <th scope="col" className="px-3 py-3">
                Formats
              </th>
              <th scope="col" className="px-3 py-3">
                Friction Flags
              </th>
              <th scope="col" className="px-3 py-3 text-right">
                Takeout
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#ece8df]">
            {visibleEntries.map((item) => {
              const vertical = verticalMap.get(item.vertical);
              const isSelected = selectedSet.has(item.slug);
              const compareDisabled = !isSelected && selectedCount >= 4;

              return (
                <LeaderboardRow
                  key={item.slug}
                  item={item}
                  verticalShortName={vertical?.shortName ?? item.vertical}
                  isSelected={isSelected}
                  compareDisabled={compareDisabled}
                  onToggleCompare={onToggleCompare}
                />
              );
            })}
          </tbody>
        </table>
      </div>

      {remaining > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#dfdbd2] bg-[#faf9f6] px-4 py-3 text-xs">
          <span className="font-mono tabular-nums text-[#4a4843]">
            Showing <strong className="text-[#141413]">{visibleEntries.length}</strong> of{" "}
            <strong className="text-[#141413]">{entries.length}</strong> products
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setPageState({
                  key: resetKey,
                  count: Math.min(visibleCount + PAGE_INCREMENT, entries.length),
                })
              }
              className="rounded-sm border border-[#141413] bg-white px-3 py-1.5 font-semibold text-[#141413] hover:bg-[#141413] hover:text-white transition-colors"
            >
              Show {Math.min(PAGE_INCREMENT, remaining)} more
            </button>
            {remaining > PAGE_INCREMENT && (
              <button
                type="button"
                onClick={() =>
                  setPageState({
                    key: resetKey,
                    count: entries.length,
                  })
                }
                className="rounded-sm border border-[#dfdbd2] bg-white px-3 py-1.5 font-medium text-[#4a4843] hover:border-[#141413] hover:text-[#141413] transition-colors"
              >
                Show all {entries.length}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const LeaderboardRow = memo(function LeaderboardRow({
  item,
  verticalShortName,
  isSelected,
  compareDisabled,
  onToggleCompare,
}: {
  item: LeaderboardServiceItem;
  verticalShortName: string;
  isSelected: boolean;
  compareDisabled: boolean;
  onToggleCompare: (slug: string) => void;
}) {
  return (
    <tr
      className={cn(
        "group transition-colors hover:bg-[#faf8f3]",
        isSelected && "bg-[#eaf3f5]/60"
      )}
    >
      {/* Compare checkbox */}
      <td className="px-3 py-3 text-center">
        <input
          type="checkbox"
          checked={isSelected}
          disabled={compareDisabled}
          onChange={() => onToggleCompare(item.slug)}
          aria-label={`Select ${item.name} for side-by-side comparison`}
          className="h-4 w-4 cursor-pointer rounded-xs border-[#c5bfb3] accent-[#0f4c5c] disabled:cursor-not-allowed disabled:opacity-40"
        />
      </td>

      {/* Overall Rank */}
      <td className="px-2 py-3 text-right font-mono text-xs font-semibold tabular-nums text-[#6e6a62]">
        #{item.overallRank}
      </td>

      {/* Service & Vertical */}
      <td className="px-3 py-3">
        <div className="flex items-start gap-2.5">
          <ServiceMonogram
            name={item.name}
            domain={item.primaryDomain}
            size="sm"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <Link
                href={`/service/${item.slug}`}
                prefetch={false}
                className="font-semibold text-[#141413] hover:text-[#0f4c5c] hover:underline"
              >
                {item.name}
              </Link>
              {item.hasDirectPortabilityApi && (
                <span className="rounded-sm bg-[#0f4c5c]/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#0f4c5c]">
                  API
                </span>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[#6e6a62]">
              <Link
                href={`/company/${item.companySlug}`}
                prefetch={false}
                className="font-medium text-[#4a4843] hover:text-[#0f4c5c] hover:underline"
              >
                {item.companyShortName}
              </Link>
              <span>·</span>
              <span>{verticalShortName}</span>
              <span>·</span>
              <span className="font-mono">{item.primaryDomain}</span>
            </div>
            {item.verificationLevel === "pending_deep_audit" ? (
              <div className="mt-1">
                <VerificationBadge level="pending_deep_audit" compact />
              </div>
            ) : null}
          </div>
        </div>
      </td>

      {/* Overall Grade */}
      <td className="px-3 py-3">
        <div className="flex flex-col items-start gap-1">
          <GradeBadge grade={item.grade} score={item.compositeScore} />
          {item.appliedCapMaxGrade && (
            <span className="font-mono text-[10px] font-medium text-[#991b1b]">
              Capped ({item.appliedCapMaxGrade})
            </span>
          )}
        </div>
      </td>

      {/* 5 Dimension Rating Circles */}
      <td className="px-2 py-3 text-center">
        <DimensionRatingCell dimension={item.dimensions.format} />
      </td>
      <td className="px-2 py-3 text-center">
        <DimensionRatingCell dimension={item.dimensions.completeness} />
      </td>
      <td className="px-2 py-3 text-center">
        <DimensionRatingCell dimension={item.dimensions.friction} />
      </td>
      <td className="px-2 py-3 text-center">
        <DimensionRatingCell dimension={item.dimensions.speed} />
      </td>
      <td className="px-2 py-3 text-center">
        <DimensionRatingCell dimension={item.dimensions.governance} />
      </td>

      {/* Typical Wait */}
      <td className="px-3 py-3 font-mono text-xs tabular-nums text-[#141413]">
        <div>{formatSpeedBucket(item.typicalSpeedBucket)}</div>
        <div className="text-[10px] text-[#6e6a62]">
          Max {item.statutoryMaxDays}d
        </div>
      </td>

      {/* Formats */}
      <td className="px-3 py-3">
        <div className="flex flex-wrap gap-1">
          {item.fileFormats.slice(0, 3).map((fmt) => (
            <span
              key={fmt}
              className={cn(
                "rounded-sm border px-1.5 py-0.5 font-mono text-[10px] font-medium",
                fmt === "PDF"
                  ? "border-[#c05621]/30 bg-[#fdf0e8] text-[#9c4221]"
                  : "border-[#dfdbd2] bg-[#faf9f6] text-[#4a4843]"
              )}
            >
              {fmt === "MEDIA_ORIGINAL" ? "MEDIA" : fmt}
            </span>
          ))}
          {item.fileFormats.length > 3 && (
            <span className="font-mono text-[10px] text-[#6e6a62]">
              +{item.fileFormats.length - 3}
            </span>
          )}
        </div>
      </td>

      {/* Friction Flags */}
      <td className="px-3 py-3">
        <FrictionBadges flags={item.frictionFlags} maxVisible={2} />
      </td>

      {/* Direct Export Link */}
      <td className="px-3 py-3 text-right">
        {item.dsarPortalUrl ? (
          <a
            href={item.dsarPortalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 whitespace-nowrap rounded-sm border border-[#141413] bg-white px-2.5 py-1 text-xs font-semibold text-[#141413] hover:bg-[#141413] hover:text-white transition-colors"
          >
            <span>Export</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        ) : (
          <Link
            href={`/service/${item.slug}`}
            prefetch={false}
            className="inline-flex items-center gap-1 whitespace-nowrap rounded-sm border border-[#dfdbd2] px-2.5 py-1 text-xs font-medium text-[#4a4843] hover:border-[#141413] hover:text-[#141413]"
          >
            Details
          </Link>
        )}
      </td>
    </tr>
  );
});

function SortButton({
  label,
  active,
  dir,
  onClick,
  align = "left",
}: {
  label: string;
  active: boolean;
  dir: SortDir;
  onClick: () => void;
  align?: "left" | "center" | "right";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1 font-mono uppercase tracking-wider hover:text-[#141413] transition-colors",
        active ? "font-bold text-[#141413]" : "text-[#4a4843]",
        align === "center" && "justify-center",
        align === "right" && "justify-end"
      )}
    >
      <span>{label}</span>
      {active ? (
        dir === "desc" ? (
          <ArrowDown className="h-3 w-3" />
        ) : (
          <ArrowUp className="h-3 w-3" />
        )
      ) : (
        <ArrowUpDown className="h-3 w-3 opacity-40" />
      )}
    </button>
  );
}
