import type { Metadata } from "next";
import { Database, Download, FileJson, FileSpreadsheet, ShieldCheck } from "lucide-react";
import { GRADE_THRESHOLDS, FRICTION_FLAG_META } from "@/engine/scorer";
import { serviceRepository } from "@/lib/repository";
import { GradeBadge } from "@/components/GradeBadge";
import { RatingCircleIcon } from "@/components/RatingCircles";
import type { FrictionFlag } from "@/schema/service";

export const metadata: Metadata = {
  title: "Methodology, Scoring Rubric & Open Dataset",
  description:
    "Full 100-point deterministic CCPA/CPRA data portability scoring rubric, hard-cap guardrails, and one-click JSON/CSV/Schema downloads under CC-BY-4.0.",
};

export default function MethodologyPage() {
  const summary = serviceRepository.getEcosystemSummary();

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-[#dfdbd2] pb-6">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#0f4c5c]">
          Open Methodology &amp; Dogfooded Dataset
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#141413] sm:text-4xl">
          Deterministic 100-Point Portability Rubric
        </h1>
        <p className="mt-2.5 max-w-3xl text-base leading-relaxed text-[#4a4843]">
          Raw service JSON files in Git never store hand-assigned grades or point totals.
          Every score on OpenTakeout is computed deterministically at build time from
          verifiable facts by a pure, unit-tested TypeScript scoring engine.
        </p>
      </div>

      {/* Dogfooding Portability: One-Click Dataset Exports */}
      <section className="mt-6 rounded-sm border border-[#0f4c5c]/35 bg-white p-6">
        <div className="flex items-start gap-3">
          <Database className="mt-0.5 h-5 w-5 shrink-0 text-[#0f4c5c]" />
          <div className="flex-1">
            <h2 className="font-serif text-xl font-bold text-[#141413]">
              Download the Complete Open Dataset ({summary.totalServices} Services)
            </h2>
            <p className="mt-1 text-sm text-[#57534e]">
              We practice what we measure: download the entire benchmark index with zero
              sign-in, zero paywalls, and open CORS headers. Dataset licensed under{" "}
              <strong className="font-mono text-[#141413]">CC-BY-4.0</strong>; source
              code and scoring engine licensed under{" "}
              <strong className="font-mono text-[#141413]">MIT</strong>.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <a
                href="/api/v1/index.json"
                download="opentakeout-index.json"
                className="flex items-center justify-between rounded-sm border border-[#dfdbd2] bg-[#faf9f6] p-3.5 hover:border-[#0f4c5c] hover:bg-white transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <FileJson className="h-5 w-5 text-[#0f4c5c]" />
                  <div>
                    <div className="font-mono text-xs font-bold text-[#141413]">
                      index.json
                    </div>
                    <div className="text-[11px] text-[#6e6a62]">
                      Full records + scores
                    </div>
                  </div>
                </div>
                <Download className="h-4 w-4 text-[#6e6a62]" />
              </a>

              <a
                href="/api/v1/index.csv"
                download="opentakeout-index.csv"
                className="flex items-center justify-between rounded-sm border border-[#dfdbd2] bg-[#faf9f6] p-3.5 hover:border-[#0f4c5c] hover:bg-white transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <FileSpreadsheet className="h-5 w-5 text-[#146c43]" />
                  <div>
                    <div className="font-mono text-xs font-bold text-[#141413]">
                      index.csv
                    </div>
                    <div className="text-[11px] text-[#6e6a62]">
                      RFC 4180 flat table
                    </div>
                  </div>
                </div>
                <Download className="h-4 w-4 text-[#6e6a62]" />
              </a>

              <a
                href="/api/v1/schema.json"
                download="opentakeout-service.schema.json"
                className="flex items-center justify-between rounded-sm border border-[#dfdbd2] bg-[#faf9f6] p-3.5 hover:border-[#0f4c5c] hover:bg-white transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-5 w-5 text-[#4a4843]" />
                  <div>
                    <div className="font-mono text-xs font-bold text-[#141413]">
                      schema.json
                    </div>
                    <div className="text-[11px] text-[#6e6a62]">
                      Canonical JSON Schema
                    </div>
                  </div>
                </div>
                <Download className="h-4 w-4 text-[#6e6a62]" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Scope Note: Export Quality (v1) vs. True Exit & Interoperability (v2) */}
      <section className="mt-6 rounded-sm border border-[#b7791f]/35 bg-[#fef6e4]/55 p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
          <h2 className="font-serif text-lg font-bold text-[#141413]">
            Important Scope Note: Export Quality (v1) vs. True Exit (v2 Roadmap)
          </h2>
          <span className="inline-block w-fit rounded-sm border border-[#b7791f]/40 bg-white px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8a560b]">
            Rubric v1.0 Scope
          </span>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-[#4a4843]">
          Getting a downloadable ZIP archive is a <strong>necessary floor</strong> for
          data sovereignty—not the finish line. OpenTakeout v1 scores{" "}
          <strong className="text-[#141413]">real-world export quality</strong> (how
          fast, complete, machine-readable, and friction-free a platform&apos;s takeout
          flow is). As a result, a closed platform with a fast, well-structured archival
          download (such as Facebook or Threads) can still earn a strong v1 grade even
          though you cannot seamlessly take your identity and social graph to a
          competitor.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-[#4a4843]">
          <strong className="text-[#141413]">True Exit</strong> requires{" "}
          <em>importability and ongoing interoperability</em>—like Bluesky&apos;s AT
          Protocol Personal Data Servers (DIDs/PDS), Mastodon&apos;s ActivityPub account
          migration and CSV graph imports, healthcare&apos;s SMART on FHIR R4 APIs, or
          Data Transfer Initiative (DTI) service-to-service transfers. We are actively
          designing a dedicated <strong>True Exit / Interoperability</strong> dimension
          for Rubric v2.0.
        </p>
      </section>

      {/* Five Dimensions */}
      <section className="mt-8 rounded-sm border border-[#dfdbd2] bg-white p-6">
        <h2 className="font-serif text-xl font-bold text-[#141413]">
          The 5 Scoring Dimensions (100 Points Total)
        </h2>
        <div className="mt-4 divide-y divide-[#ece8df] text-sm">
          <RubricDim
            weight="25 pts"
            title="1. Format & Machine Readability"
            items={[
              "Primary format (0–18 pts): 18 pts documented JSON/CSV/SQLite/domain standards (ICS, vCard, GPX/FIT, MBOX); 12 pts dual HTML + undocumented JSON/CSV; 6 pts HTML-only; 2 pts PDF/binary; 0 pts none.",
              "Schema README / data dictionary (+2 pts) and selective category/date-range export (+2 pts).",
              "Direct user-authorized OAuth Data Portability API or DTI service-to-service transfer (+3 pts).",
            ]}
          />
          <RubricDim
            weight="25 pts"
            title="2. Data Completeness & Scope Fidelity"
            items={[
              "Layer A — User-Provided Content & Profile (0–7 pts): Full original fidelity (7), partial/downsampled (4), missing (0).",
              "Layer B — Transactional & Behavioral History (0–8 pts): Full lifetime ledger (8), truncated lookback window (4), excluded (0).",
              "Layer C — Account Graph & Operational Metadata (0–5 pts): Full (5), partial (2), excluded (0).",
              "Layer D — Inferred Profile, Ad Segments & AI Memory (0–5 pts): Structured export (5), UI-only (2), withheld (0).",
            ]}
          />
          <RubricDim
            weight="20 pts"
            title="3. Request Friction & Access UX"
            items={[
              "Intake mechanism (0–12 pts): Direct authenticated self-service portal <= 3 clicks (12), buried webform (8), manual email/ticket (4), phone/mail/broken (0).",
              "Verification proportionality (0–5 pts): Standard session + 2FA (5), government photo ID upload (2), notarized affidavit (0).",
              "Zero confirmation-trap bonus (+3 pts): Processing starts immediately without stalling on a delayed secondary email confirmation.",
            ]}
          />
          <RubricDim
            weight="20 pts"
            title="4. Turnaround Speed & Download Window"
            items={[
              "Typical delivery speed (0–16 pts): Instant <15m (16), Same-day <24h (13), 1–7 days (9), 8–30 days (5), 31–45 days statutory ceiling (2), >45 days (0).",
              "Download link availability (0–4 pts): >= 7 days or persistent dashboard (4), 24–72 hours (2), <24 hours (0).",
            ]}
          />
          <RubricDim
            weight="10 pts"
            title="5. CCPA Parity & Governance"
            items={[
              "Geographic parity (0–6 pts): Self-service takeout extended equally to all US users (6), state-gated strictly to CA/covered states (2), blocked (0).",
              "Clear plain-language category disclosure (+2 pts) and full subsidiary sub-brand coverage without hidden cutoffs (+2 pts).",
            ]}
          />
        </div>
      </section>

      {/* Grade Scale & Hard Caps */}
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section className="rounded-sm border border-[#dfdbd2] bg-white p-6">
          <h2 className="font-serif text-xl font-bold text-[#141413]">
            Grade Scale &amp; Rating Tiers
          </h2>
          <table className="mt-4 w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#dfdbd2] font-mono text-[11px] uppercase text-[#6e6a62]">
                <th className="py-2">Score</th>
                <th className="py-2">Grade</th>
                <th className="py-2">Rating Tier</th>
                <th className="py-2">Meaning</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ece8df]">
              {GRADE_THRESHOLDS.map((t, i) => {
                const max = i === 0 ? 100 : GRADE_THRESHOLDS[i - 1].min - 1;
                return (
                  <tr key={t.grade}>
                    <td className="py-2.5 font-mono text-xs tabular-nums">
                      {t.min} – {max}
                    </td>
                    <td className="py-2.5">
                      <GradeBadge grade={t.grade} size="sm" />
                    </td>
                    <td className="py-2.5">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs">
                        <RatingCircleIcon tier={t.crTier} size={18} />
                        {t.crTier}/5
                      </span>
                    </td>
                    <td className="py-2.5 text-xs text-[#4a4843]">{t.label}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        <section className="rounded-sm border border-[#b91c1c]/30 bg-white p-6">
          <h2 className="font-serif text-xl font-bold text-[#141413]">
            Hard-Cap Guardrails (Override Score)
          </h2>
          <p className="mt-1 text-xs text-[#57534e]">
            High scores in fast delivery cannot mask fundamentally hostile compliance
            practices:
          </p>
          <ul className="mt-4 space-y-3 text-sm">
            <li className="rounded-sm border border-[#ece8df] bg-[#faf9f6] p-3">
              <div className="font-bold text-[#9c4221]">
                1. Unusable Format Cap → Max Grade D (54 pts)
              </div>
              <p className="mt-1 text-xs text-[#57534e]">
                Triggered when primary export is <code>pdf_only</code> or{" "}
                <code>none</code>, violating machine-readable portability.
              </p>
            </li>
            <li className="rounded-sm border border-[#ece8df] bg-[#faf9f6] p-3">
              <div className="font-bold text-[#991b1b]">
                2. Statutory Breach Cap → Max Grade F (39 pts)
              </div>
              <p className="mt-1 text-xs text-[#57534e]">
                Triggered when typical delivery exceeds 45 calendar days, intake is
                absent, or requests are blocked.
              </p>
            </li>
            <li className="rounded-sm border border-[#ece8df] bg-[#faf9f6] p-3">
              <div className="font-bold text-[#8a560b]">
                3. Government ID Gate Cap → Max Grade C (69 pts)
              </div>
              <p className="mt-1 text-xs text-[#57534e]">
                Triggered when an authenticated account holder is forced to upload a
                government photo ID for a standard export.
              </p>
            </li>
          </ul>
        </section>
      </div>

      {/* Standardized Friction Flags & Honesty Policy */}
      <section className="mt-8 rounded-sm border border-[#dfdbd2] bg-white p-6">
        <h2 className="font-serif text-xl font-bold text-[#141413]">
          Standardized Dark-Pattern &amp; Friction Flags
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {(Object.keys(FRICTION_FLAG_META) as FrictionFlag[]).map((flag) => {
            const meta = FRICTION_FLAG_META[flag];
            return (
              <div
                key={flag}
                className="rounded-sm border border-[#ece8df] bg-[#faf9f6] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#141413]">{meta.label}</span>
                  <code className="font-mono text-[10px] text-[#6e6a62]">{flag}</code>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#57534e]">
                  {meta.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Two-Tier Verification & CCPA Scope */}
      <section className="mt-8 rounded-sm border border-[#dfdbd2] bg-white p-6">
        <h2 className="font-serif text-xl font-bold text-[#141413]">
          CCPA/CPRA Statutory Scope &amp; Two-Tier Verification Honesty
        </h2>
        <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#4a4843]">
          <p>
            Every indexed company is a for-profit entity serving US consumers that meets
            CCPA/CPRA applicability thresholds (annual gross revenue exceeding the
            inflation-adjusted $26.625M+ threshold, processing 100,000+ consumers/households
            annually, or deriving 50%+ of revenue from selling/sharing personal
            information).
          </p>
          <p>
            <strong>Zero Fabricated Policy Claims:</strong> Currently{" "}
            <strong className="text-[#141413]">
              {summary.verifiedCount} of {summary.totalServices}
            </strong>{" "}
            flagship services carry deep hands-on or primary documentation verification.
            The remaining{" "}
            <strong className="text-[#141413]">{summary.pendingDeepAuditCount}</strong>{" "}
            baseline records are explicitly labeled{" "}
            <em>&ldquo;Baseline Policy Audit — Deep Archive Test Pending&rdquo;</em> and
            never invent unverified archive filenames.
          </p>
        </div>
      </section>
    </div>
  );
}

function RubricDim({
  weight,
  title,
  items,
}: {
  weight: string;
  title: string;
  items: string[];
}) {
  return (
    <div className="py-4 first:pt-2 last:pb-0">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-semibold text-[#141413]">{title}</h3>
        <span className="rounded-sm bg-[#f1efe9] px-2 py-0.5 font-mono text-xs font-bold text-[#0f4c5c]">
          {weight}
        </span>
      </div>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-[#57534e]">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
