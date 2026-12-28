"use client";

import Link from "next/link";
import { ArrowRight, Scale, X } from "lucide-react";
import type { Grade } from "@/schema/score";
import { GradeBadge } from "./GradeBadge";

export interface CompareTrayItem {
  slug: string;
  name: string;
  grade: Grade;
}

interface CompareTrayProps {
  selected: CompareTrayItem[];
  onRemove: (slug: string) => void;
  onClear: () => void;
}

export function CompareTray({ selected, onRemove, onClear }: CompareTrayProps) {
  if (selected.length === 0) return null;

  const compareHref = `/compare?s=${selected.map((s) => s.slug).join(",")}`;

  return (
    <div
      role="region"
      aria-label="Comparison dock"
      className="no-print fixed bottom-4 left-1/2 z-50 w-[calc(100%-2rem)] max-w-4xl -translate-x-1/2 rounded-sm border border-[#141413] bg-[#141413] px-4 py-3 text-white shadow-2xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-[#c5bfb3]">
            <Scale className="h-3.5 w-3.5 text-white" />
            Compare ({selected.length}/4):
          </span>
          {selected.map((entry) => (
            <span
              key={entry.slug}
              className="inline-flex items-center gap-1.5 rounded-sm bg-white/10 px-2 py-1 text-xs"
            >
              <GradeBadge grade={entry.grade} size="sm" />
              <span className="max-w-[130px] truncate font-medium">
                {entry.name}
              </span>
              <button
                type="button"
                onClick={() => onRemove(entry.slug)}
                aria-label={`Remove ${entry.name} from comparison`}
                className="rounded-sm p-0.5 text-[#c5bfb3] hover:bg-white/20 hover:text-white"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClear}
            className="rounded-sm px-2.5 py-1.5 text-xs font-medium text-[#c5bfb3] hover:bg-white/10 hover:text-white"
          >
            Clear
          </button>
          <Link
            href={compareHref}
            className="inline-flex items-center gap-1.5 rounded-sm bg-[#146c43] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#198754] transition-colors"
          >
            <span>Compare Side-by-Side</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
