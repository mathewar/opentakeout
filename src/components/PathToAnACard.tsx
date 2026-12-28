import { ArrowUpRight, CheckCircle2, ExternalLink, Sparkles, Wrench } from "lucide-react";
import type { ScoreResult } from "@/schema/score";
import { getVendorRemediationUrl } from "@/lib/config";
import { GradeBadge } from "./GradeBadge";

interface PathToAnACardProps {
  serviceSlug: string;
  serviceName: string;
  score: ScoreResult;
}

export function PathToAnACard({
  serviceSlug,
  serviceName,
  score,
}: PathToAnACardProps) {
  const isAlreadyA = score.grade === "A";
  const remediationUrl = getVendorRemediationUrl(
    serviceSlug,
    serviceName,
    score.grade,
    score.compositeScore
  );

  return (
    <section className="rounded-sm border border-[#0f4c5c]/30 bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#ece8df] pb-4">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0f4c5c]">
            Vendor Engineering Upgrade Checklist
          </p>
          <h2 className="mt-1 font-serif text-xl font-bold text-[#141413]">
            {isAlreadyA
              ? `${serviceName} already achieves Grade A`
              : `Path to an A for ${serviceName}`}
          </h2>
          <p className="mt-1 text-sm text-[#57534e]">
            {isAlreadyA
              ? score.remediationActions.length > 0
                ? "Remaining optional improvements to reach a perfect 100 / 100 portability benchmark:"
                : "Exemplary portability across all five deterministic scoring dimensions."
              : `Computed automatically from rubric deductions: ${serviceName} needs +${score.pathToAGap} points${
                  score.appliedCaps.length > 0 ? " and cap removal" : ""
                } to reach Grade A (85+ / 100).`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <GradeBadge grade={score.grade} score={score.compositeScore} />
          {!isAlreadyA && (
            <>
              <span className="font-mono text-xs text-[#6e6a62]">→</span>
              <GradeBadge grade="A" score={85} />
            </>
          )}
        </div>
      </div>

      {score.remediationActions.length === 0 ? (
        <div className="mt-4 flex items-center gap-2.5 rounded-sm bg-[#e7f4ed] px-4 py-3 text-sm font-medium text-[#0f5132]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            Zero outstanding deductions. All machine-readability, completeness, UX,
            speed, and US parity criteria are satisfied.
          </span>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-[#ece8df]">
          {score.remediationActions.slice(0, 6).map((item) => (
            <li
              key={item.action}
              className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#0f4c5c]" />
                <div>
                  <div className="text-sm font-medium text-[#141413]">
                    {item.action}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#6e6a62]">
                    <span className="uppercase">{item.dimension}</span>
                    {item.removesCap && (
                      <span className="rounded-sm bg-[#fdecec] px-1.5 py-0.5 font-semibold text-[#991b1b]">
                        Lifts {item.removesCap.replace(/_/g, " ")}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                <span className="rounded-sm bg-[#e7f4ed] px-2 py-1 font-mono text-xs font-bold tabular-nums text-[#0f5132]">
                  +{item.pointGain} pts
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-xs text-[#4a4843]">
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#6e6a62]" />
                  <GradeBadge
                    grade={item.newGradeIfApplied}
                    score={item.projectedScore}
                    size="sm"
                  />
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Vendor Engineering Remediation CTA */}
      <div className="no-print mt-5 flex flex-col justify-between gap-3 rounded-sm border border-[#ece8df] bg-[#faf9f6] p-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-2.5 text-xs text-[#4a4843]">
          <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-[#0f4c5c]" />
          <div>
            <strong className="text-[#141413]">
              Work on the {serviceName} privacy or engineering team?
            </strong>{" "}
            Ship one of the upgrades above and submit official documentation links to
            trigger a public re-audit and changelog entry.
          </div>
        </div>
        <a
          href={remediationUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-sm bg-[#141413] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0f4c5c] transition-colors"
        >
          <span>Submit Vendor Fix</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </section>
  );
}
