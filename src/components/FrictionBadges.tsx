"use client";

import * as Tooltip from "@radix-ui/react-tooltip";
import { AlertTriangle } from "lucide-react";
import type { FrictionFlag } from "@/schema/service";
import { FRICTION_FLAG_META } from "@/engine/scorer";
import { cn } from "@/lib/cn";

interface FrictionBadgesProps {
  flags: FrictionFlag[];
  maxVisible?: number;
  size?: "sm" | "md";
}

export function FrictionBadges({
  flags,
  maxVisible = 2,
  size = "sm",
}: FrictionBadgesProps) {
  if (flags.length === 0) {
    return (
      <span className="font-mono text-[11px] text-[#146c43]">None flagged</span>
    );
  }

  const visible = flags.slice(0, maxVisible);
  const remaining = flags.length - visible.length;

  return (
    <Tooltip.Provider delayDuration={150}>
      <div className="flex flex-wrap items-center gap-1">
        {visible.map((flag) => {
          const meta = FRICTION_FLAG_META[flag];
          const isHigh = meta.severity === "high";
          return (
            <Tooltip.Root key={flag}>
              <Tooltip.Trigger asChild>
                <span
                  tabIndex={0}
                  className={cn(
                    "inline-flex cursor-help items-center gap-1 rounded-sm border font-medium leading-tight",
                    isHigh
                      ? "border-[#b91c1c]/30 bg-[#fdecec] text-[#991b1b]"
                      : "border-[#c05621]/30 bg-[#fdf0e8] text-[#9c4221]",
                    size === "sm" ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-1 text-xs"
                  )}
                >
                  <AlertTriangle className="h-3 w-3 shrink-0" />
                  <span>{size === "sm" ? meta.shortLabel : meta.label}</span>
                </span>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content
                  side="top"
                  sideOffset={5}
                  className="z-50 max-w-xs rounded-sm border border-[#141413] bg-[#141413] px-3 py-2 text-xs text-white shadow-lg"
                >
                  <div className="font-semibold">{meta.label}</div>
                  <p className="mt-1 text-[11px] leading-snug text-[#dfdbd2]">
                    {meta.description}
                  </p>
                  <Tooltip.Arrow className="fill-[#141413]" />
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip.Root>
          );
        })}

        {remaining > 0 && (
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <span
                tabIndex={0}
                className="inline-flex cursor-help items-center rounded-sm border border-[#dfdbd2] bg-[#f1efe9] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#4a4843]"
              >
                +{remaining}
              </span>
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Content
                side="top"
                sideOffset={5}
                className="z-50 max-w-xs rounded-sm border border-[#141413] bg-[#141413] px-3 py-2 text-xs text-white shadow-lg"
              >
                <div className="font-semibold">Additional Friction Flags</div>
                <ul className="mt-1 space-y-1 text-[11px] text-[#dfdbd2]">
                  {flags.slice(maxVisible).map((flag) => (
                    <li key={flag}>• {FRICTION_FLAG_META[flag].label}</li>
                  ))}
                </ul>
                <Tooltip.Arrow className="fill-[#141413]" />
              </Tooltip.Content>
            </Tooltip.Portal>
          </Tooltip.Root>
        )}
      </div>
    </Tooltip.Provider>
  );
}
