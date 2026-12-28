"use client";

import { memo } from "react";
import type { CRRatingTier } from "@/schema/score";
import type { LeanDimensionScore } from "@/lib/projections";
import { cn } from "@/lib/cn";

const TIER_META: Record<
  CRRatingTier,
  { color: string; bg: string; label: string; symbol: string }
> = {
  5: {
    color: "#146c43",
    bg: "#e7f4ed",
    label: "5/5 Exemplary",
    symbol: "●●",
  },
  4: {
    color: "#2f855a",
    bg: "#ecf7f0",
    label: "4/5 Good",
    symbol: "●",
  },
  3: {
    color: "#b7791f",
    bg: "#fef6e4",
    label: "3/5 Fair",
    symbol: "◐",
  },
  2: {
    color: "#c05621",
    bg: "#fdf0e8",
    label: "2/5 Poor",
    symbol: "○",
  },
  1: {
    color: "#b91c1c",
    bg: "#fdecec",
    label: "1/5 Failing",
    symbol: "✕",
  },
};

/**
 * Iconic rating circle (1–5) rendered via crisp SVG
 * so it remains sharp at any DPI and in print stylesheets.
 */
export const RatingCircleIcon = memo(function RatingCircleIcon({
  tier,
  size = 22,
  label,
}: {
  tier: CRRatingTier;
  size?: number;
  label?: string;
}) {
  const meta = TIER_META[tier];
  const r = 9;
  const cx = 12;
  const cy = 12;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      role="img"
      aria-label={label ?? meta.label}
      className="shrink-0"
    >
      {/* Base circle */}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill={tier === 5 || tier === 4 ? meta.color : "#ffffff"}
        stroke={meta.color}
        strokeWidth="2.2"
      />

      {/* Tier 5: full dark green with crisp checkmark */}
      {tier === 5 && (
        <path
          d="M8.2 12.2l2.4 2.4 5.2-5.4"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* Tier 4: solid leaf green with bright center dot */}
      {tier === 4 && <circle cx={cx} cy={cy} r="3" fill="#ffffff" />}

      {/* Tier 3: half-filled amber circle */}
      {tier === 3 && (
        <path
          d={`M ${cx} ${cy - r} A ${r} ${r} 0 0 0 ${cx} ${cy + r} Z`}
          fill={meta.color}
        />
      )}

      {/* Tier 2: hollow orange ring with horizontal minus */}
      {tier === 2 && (
        <line
          x1="8"
          y1="12"
          x2="16"
          y2="12"
          stroke={meta.color}
          strokeWidth="2.3"
          strokeLinecap="round"
        />
      )}

      {/* Tier 1: red circle with crisp X */}
      {tier === 1 && (
        <path
          d="M8.5 8.5l7 7M15.5 8.5l-7 7"
          stroke={meta.color}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
});

interface DimensionRatingCellProps {
  dimension: LeanDimensionScore;
  size?: number;
  showScoreText?: boolean;
  className?: string;
}

export const DimensionRatingCell = memo(function DimensionRatingCell({
  dimension,
  size = 22,
  showScoreText = false,
  className,
}: DimensionRatingCellProps) {
  const meta = TIER_META[dimension.crTier];
  const tooltipText = `${dimension.label}: ${dimension.points}/${dimension.maxPoints} pts — ${meta.label} (${dimension.normalized}%)`;

  return (
    <span
      title={tooltipText}
      aria-label={tooltipText}
      className={cn(
        "group/tip relative inline-flex cursor-help items-center justify-center gap-1.5 rounded-sm",
        className
      )}
    >
      <RatingCircleIcon
        tier={dimension.crTier}
        size={size}
        label={tooltipText}
      />
      {showScoreText && (
        <span className="font-mono text-xs tabular-nums text-[#4a4843]">
          {dimension.points}/{dimension.maxPoints}
        </span>
      )}
      <span
        role="tooltip"
        className="pointer-events-none invisible absolute bottom-full left-1/2 z-30 mb-1.5 w-max max-w-[220px] -translate-x-1/2 rounded-sm border border-[#141413] bg-[#141413] px-2.5 py-1.5 text-left text-[11px] leading-snug text-white opacity-0 shadow-lg transition-opacity duration-100 group-hover/tip:visible group-hover/tip:opacity-100"
      >
        <span className="flex items-center justify-between gap-3 font-semibold">
          <span>{dimension.label}</span>
          <span className="font-mono tabular-nums text-[#e7f4ed]">
            {dimension.points}/{dimension.maxPoints}
          </span>
        </span>
        <span className="mt-0.5 block text-[10px] text-[#dfdbd2]">
          {meta.label} ({dimension.normalized}%)
        </span>
      </span>
    </span>
  );
});

export function RatingLegend() {
  const tiers: CRRatingTier[] = [5, 4, 3, 2, 1];
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#4a4843]">
      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#6e6a62]">
        Rating Scale:
      </span>
      {tiers.map((tier) => (
        <span key={tier} className="inline-flex items-center gap-1.5">
          <RatingCircleIcon tier={tier} size={16} />
          <span>{TIER_META[tier].label}</span>
        </span>
      ))}
    </div>
  );
}
