import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ExternalLink, GitCommitHorizontal } from "lucide-react";
import { serviceRepository } from "@/lib/repository";
import { GradeBadge } from "@/components/GradeBadge";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "Public Grade & Policy Changelog",
  description:
    "Git-tracked historical timeline recording whenever major US consumer products improve, clarify, or degrade their CCPA/CPRA data export flows.",
};

export default function ChangelogPage() {
  const entries = serviceRepository.getChangelog();

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-[#dfdbd2] pb-6">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#0f4c5c]">
          Public Accountability Ledger
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#141413] sm:text-4xl">
          Data Portability Grade Changelog
        </h1>
        <p className="mt-2.5 text-base leading-relaxed text-[#4a4843]">
          Tracked in Git (<code className="font-mono text-sm">data/changelog.json</code>)
          whenever an indexed company ships a structured format upgrade, adopts DTI direct
          transfer, removes friction traps, or regresses its export experience.
        </p>
      </div>

      <ol className="mt-8 space-y-4">
        {entries.map((entry) => (
          <li
            key={entry.id}
            className="rounded-sm border border-[#dfdbd2] bg-white p-5 shadow-[0_1px_2px_rgba(20,20,19,0.04)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <GitCommitHorizontal className="h-4 w-4 text-[#0f4c5c]" />
                <time className="font-mono text-xs font-semibold text-[#6e6a62]">
                  {entry.date}
                </time>
                <span
                  className={cn(
                    "rounded-sm px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider",
                    entry.change_type === "upgrade" && "bg-[#e7f4ed] text-[#0f5132]",
                    entry.change_type === "downgrade" && "bg-[#fdecec] text-[#991b1b]",
                    entry.change_type === "policy_clarification" &&
                      "bg-[#eaf3f5] text-[#0f4c5c]",
                    entry.change_type === "initial_audit" &&
                      "bg-[#f1efe9] text-[#4a4843]"
                  )}
                >
                  {entry.change_type.replace(/_/g, " ")}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {entry.previous_grade && (
                  <>
                    <GradeBadge grade={entry.previous_grade} size="sm" />
                    <ArrowRight className="h-3.5 w-3.5 text-[#6e6a62]" />
                  </>
                )}
                <GradeBadge grade={entry.new_grade} size="sm" />
                {typeof entry.impact_points === "number" && entry.impact_points !== 0 && (
                  <span
                    className={cn(
                      "ml-1 font-mono text-xs font-bold",
                      entry.impact_points > 0 ? "text-[#146c43]" : "text-[#b91c1c]"
                    )}
                  >
                    {entry.impact_points > 0 ? `+${entry.impact_points}` : entry.impact_points} pts
                  </span>
                )}
              </div>
            </div>

            <h2 className="mt-3 font-serif text-lg font-bold text-[#141413]">
              <Link
                href={`/service/${entry.service_slug}`}
                className="hover:text-[#0f4c5c] hover:underline"
              >
                {entry.service_name}
              </Link>
            </h2>

            <p className="mt-1.5 text-sm leading-relaxed text-[#4a4843]">
              {entry.summary}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
              <Link
                href={`/service/${entry.service_slug}`}
                className="font-semibold text-[#0f4c5c] hover:underline"
              >
                View full scorecard →
              </Link>
              <a
                href={entry.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#6e6a62] hover:text-[#141413] hover:underline"
              >
                Primary source
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
