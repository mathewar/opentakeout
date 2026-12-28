"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Building2,
  Check,
  Copy,
  ExternalLink,
  Flame,
  PlusCircle,
  Sparkles,
  ThumbsUp,
} from "lucide-react";
import type { LetterGrade } from "@/schema/score";
import { getNominationIssueUrl } from "@/lib/config";
import { GradeBadge, ServiceMonogram } from "./GradeBadge";

export interface ExistingProductRef {
  slug: string;
  name: string;
  domain: string;
  parentCompany: string;
  companySlug: string;
  grade: LetterGrade;
  score: number;
}

export interface SeededNomination {
  slug: string;
  productName: string;
  parentCompany: string;
  domain: string;
  sector: string;
  privacyPolicyUrl: string;
  exportPortalUrl: string;
  lockInNotes: string;
  githubIssueNumber: number;
  githubIssueUrl: string;
  nominatedDate: string;
  status?: "queued" | "shipped";
}

interface NominateClientProps {
  existingProducts: ExistingProductRef[];
  seededNominations: SeededNomination[];
}

const EXPANSION_SECTORS = [
  "Expansion: B2B SaaS & Developer Tools",
  "Expansion: Regional Banks & Credit Unions",
  "Expansion: Healthcare & Patient Portals",
  "Expansion: Data Brokers & Background Checks",
  "Expansion: EdTech & Other Consumer Apps",
  "Consumer: Cloud Storage, Docs, Email & Photos",
  "Consumer: Banking, Payments & Personal Finance",
  "Consumer: AI Assistants & Productivity",
  "Consumer: E-Commerce & Marketplaces",
  "Consumer: Social Networks, Dating & Messaging",
  "Consumer: Streaming, Music & Media",
  "Consumer: Fitness, Wearables & Consumer Health",
  "Consumer: Travel, Hospitality & Mobility",
  "Consumer: Gaming Platforms & Ecosystems",
  "Consumer: Telecom, ISPs & Smart Home",
] as const;

function slugifyProduct(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "new-product"
  );
}

export function NominateClient({
  existingProducts,
  seededNominations,
}: NominateClientProps) {
  const [productName, setProductName] = useState("");
  const [parentCompany, setParentCompany] = useState("");
  const [domain, setDomain] = useState("");
  const [sector, setSector] = useState<string>(EXPANSION_SECTORS[0]);
  const [privacyPolicyUrl, setPrivacyPolicyUrl] = useState("");
  const [exportPortalUrl, setExportPortalUrl] = useState("");
  const [lockInNotes, setLockInNotes] = useState("");
  const [copiedJson, setCopiedJson] = useState(false);

  function loadIntoBuilder(nom: SeededNomination) {
    setProductName(nom.productName);
    setParentCompany(nom.parentCompany);
    setDomain(nom.domain);
    setSector(nom.sector);
    setPrivacyPolicyUrl(nom.privacyPolicyUrl);
    setExportPortalUrl(nom.exportPortalUrl);
    setLockInNotes(nom.lockInNotes);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const normalizedName = productName.trim().toLowerCase();
  const normalizedDomain = domain
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/.*$/, "");

  const duplicateMatches = useMemo(() => {
    if (normalizedName.length < 2 && normalizedDomain.length < 3) return [];
    return existingProducts
      .filter((p) => {
        const nameHit =
          normalizedName.length >= 2 &&
          (p.name.toLowerCase().includes(normalizedName) ||
            normalizedName.includes(p.name.toLowerCase()));
        const domainHit =
          normalizedDomain.length >= 3 &&
          (p.domain.toLowerCase().includes(normalizedDomain) ||
            normalizedDomain.includes(p.domain.toLowerCase()));
        return nameHit || domainHit;
      })
      .slice(0, 5);
  }, [existingProducts, normalizedName, normalizedDomain]);

  const companyMatches = useMemo(() => {
    const query = parentCompany.trim().toLowerCase();
    if (query.length < 2) return null;
    const matched = existingProducts.filter((p) =>
      p.parentCompany.toLowerCase().includes(query)
    );
    if (matched.length === 0) return null;
    const first = matched[0];
    return {
      parentCompany: first.parentCompany,
      companySlug: first.companySlug,
      count: matched.length,
      samples: matched.slice(0, 4),
    };
  }, [existingProducts, parentCompany]);

  const isReady = Boolean(productName.trim());

  const githubIssueUrl = useMemo(() => {
    return getNominationIssueUrl({
      productName: productName.trim() || "Product Name",
      parentCompany: parentCompany.trim(),
      domain: normalizedDomain,
      sector,
      privacyPolicyUrl: privacyPolicyUrl.trim(),
      exportPortalUrl: exportPortalUrl.trim(),
      lockInNotes: lockInNotes.trim(),
    });
  }, [
    productName,
    parentCompany,
    normalizedDomain,
    sector,
    privacyPolicyUrl,
    exportPortalUrl,
    lockInNotes,
  ]);

  const prJsonStub = useMemo(() => {
    const slug = slugifyProduct(productName);
    return JSON.stringify(
      {
        slug,
        name: productName.trim() || "Product Name",
        parent_company: parentCompany.trim() || "Parent Company Inc.",
        primary_domain: normalizedDomain || "example.com",
        vertical: "ai-productivity",
        us_rank_tier: "top_200",
        ccpa_scope: {
          in_scope: true,
          qualifying_basis: ["revenue_threshold"],
          privacy_policy_url: privacyPolicyUrl.trim() || "https://example.com/privacy",
          dsar_portal_url: exportPortalUrl.trim() || null,
        },
        notes_for_pr: lockInNotes.trim() || "Fill in request_flow, delivery_sla, export_format, completeness, governance, and >= 2 official sources per CONTRIBUTING.md.",
      },
      null,
      2
    );
  }, [productName, parentCompany, normalizedDomain, privacyPolicyUrl, exportPortalUrl, lockInNotes]);

  async function handleCopyJson() {
    try {
      await navigator.clipboard.writeText(prJsonStub);
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  }

  const existingBySlug = useMemo(() => {
    const map = new Map<string, ExistingProductRef>();
    for (const p of existingProducts) {
      map.set(p.slug, p);
    }
    return map;
  }, [existingProducts]);

  const queuedNominations = useMemo(
    () =>
      seededNominations.filter(
        (nom) => nom.status !== "shipped" && !existingBySlug.has(nom.slug)
      ),
    [seededNominations, existingBySlug]
  );

  const shippedNominations = useMemo(
    () =>
      seededNominations.filter(
        (nom) => nom.status === "shipped" || existingBySlug.has(nom.slug)
      ),
    [seededNominations, existingBySlug]
  );

  return (
    <div className="space-y-8">
      {/* Open Nomination Queue */}
      {queuedNominations.length > 0 && (
        <section className="rounded-sm border border-[#dfdbd2] bg-white p-6 shadow-[0_1px_2px_rgba(20,20,19,0.04)]">
          <div className="flex flex-col justify-between gap-2 border-b border-[#ece8df] pb-4 sm:flex-row sm:items-end">
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0f4c5c]">
                <Flame className="h-3.5 w-3.5" />
                <span>Open Nomination Queue ({queuedNominations.length})</span>
              </div>
              <h2 className="mt-1 font-serif text-xl font-bold text-[#141413]">
                Rising Apps Currently Queued for Deep Audit
              </h2>
              <p className="mt-1 text-xs text-[#57534e]">
                Upvote an existing nomination on GitHub to prioritize it next, or click{" "}
                <strong className="text-[#141413]">Load into PR Stub</strong> to start an
                audit pull request.
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {queuedNominations.map((nom) => (
              <div
                key={nom.slug}
                className="flex flex-col justify-between rounded-sm border border-[#ece8df] bg-[#faf9f6] p-4"
              >
                <div>
                  <div className="flex items-start gap-2.5">
                    <ServiceMonogram
                      name={nom.productName}
                      domain={nom.domain}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="font-semibold text-[#141413]">
                        {nom.productName}
                      </div>
                      <div className="truncate text-[11px] text-[#6e6a62]">
                        {nom.parentCompany} ·{" "}
                        <span className="font-mono">{nom.domain}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-2.5">
                    <span className="inline-block rounded-sm border border-[#dfdbd2] bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#4a4843]">
                      {nom.sector.replace(/^(Consumer|Expansion):\s*/, "")}
                    </span>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-[#57534e]">
                    {nom.lockInNotes}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#ece8df] pt-3 text-xs">
                  <a
                    href={nom.githubIssueUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-sm bg-[#141413] px-2.5 py-1 font-mono text-[11px] font-semibold text-white hover:bg-[#0f4c5c] transition-colors"
                  >
                    <ThumbsUp className="h-3 w-3" />
                    <span>Upvote #{nom.githubIssueNumber}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => loadIntoBuilder(nom)}
                    className="font-mono text-[11px] font-semibold text-[#0f4c5c] hover:underline"
                  >
                    Load into PR Stub
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recently Audited from Community Nominations */}
      {shippedNominations.length > 0 && (
        <section className="rounded-sm border border-[#dfdbd2] bg-white p-6 shadow-[0_1px_2px_rgba(20,20,19,0.04)]">
          <div className="flex flex-col justify-between gap-2 border-b border-[#ece8df] pb-4 sm:flex-row sm:items-end">
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#146c43]">
                <Check className="h-3.5 w-3.5" />
                <span>
                  Recently Audited from Community Nominations ({shippedNominations.length})
                </span>
              </div>
              <h2 className="mt-1 font-serif text-xl font-bold text-[#141413]">
                Nominated by Readers — Now Live in the Index
              </h2>
              <p className="mt-1 text-xs text-[#57534e]">
                Every nomination below was deep-audited and added to OpenTakeout. Use the
                form below to nominate the next product we should audit.
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {shippedNominations.map((nom) => {
              const indexed = existingBySlug.get(nom.slug);
              return (
                <Link
                  key={nom.slug}
                  href={`/service/${nom.slug}`}
                  className="group flex flex-col justify-between rounded-sm border border-[#ece8df] bg-[#faf9f6] p-4 transition-colors hover:border-[#0f4c5c] hover:bg-white"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <ServiceMonogram
                          name={nom.productName}
                          domain={nom.domain}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-[#141413] group-hover:text-[#0f4c5c]">
                            {nom.productName}
                          </div>
                          <div className="truncate text-[11px] text-[#6e6a62]">
                            {nom.parentCompany}
                          </div>
                        </div>
                      </div>
                      {indexed && (
                        <GradeBadge
                          grade={indexed.grade}
                          score={indexed.score}
                          size="sm"
                        />
                      )}
                    </div>
                    <p className="mt-2.5 text-xs leading-relaxed text-[#57534e]">
                      {nom.lockInNotes}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[#ece8df] pt-2.5 font-mono text-[11px]">
                    <span className="text-[#6e6a62]">
                      Issue #{nom.githubIssueNumber} · Audited
                    </span>
                    <span className="font-semibold text-[#0f4c5c] group-hover:underline">
                      View Scorecard →
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
      {/* Main Nomination Form */}
      <div className="space-y-5 rounded-sm border border-[#dfdbd2] bg-white p-6 shadow-[0_1px_2px_rgba(20,20,19,0.04)] lg:col-span-7">
        <div className="border-b border-[#ece8df] pb-3">
          <h2 className="font-serif text-xl font-bold text-[#141413]">
            Product Nomination Builder
          </h2>
          <p className="mt-1 text-xs text-[#57534e]">
            Nominate one specific product (e.g., <em>Google Calendar</em>,{" "}
            <em>Mercury Bank</em>, <em>Epic MyChart</em>) rather than a whole parent
            conglomerate.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="nom-name"
              className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#4a4843]"
            >
              Product Name *
            </label>
            <input
              id="nom-name"
              type="text"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="e.g. Google Calendar, MyChart, Mercury"
              className="mt-1.5 w-full rounded-sm border border-[#c5bfb3] bg-[#faf9f6] px-3 py-2 text-sm text-[#141413] focus:border-[#0f4c5c] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="nom-domain"
              className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#4a4843]"
            >
              Primary Domain (Optional)
            </label>
            <input
              id="nom-domain"
              type="text"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="e.g. calendar.google.com"
              className="mt-1.5 w-full rounded-sm border border-[#c5bfb3] bg-[#faf9f6] px-3 py-2 font-mono text-sm text-[#141413] focus:border-[#0f4c5c] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Live Duplicate Check */}
        {duplicateMatches.length > 0 && (
          <div className="rounded-sm border border-[#b7791f]/40 bg-[#fef6e4] p-3.5 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-[#8a5a10]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>Already Indexed Match Found</span>
            </div>
            <p className="mt-1 text-[#744a0c]">
              Check whether one of these existing scorecards already covers this product:
            </p>
            <ul className="mt-2 space-y-1.5">
              {duplicateMatches.map((m) => (
                <li
                  key={m.slug}
                  className="flex items-center justify-between gap-2 rounded-sm border border-[#e5d3a7] bg-white px-2.5 py-1.5"
                >
                  <div>
                    <Link
                      href={`/service/${m.slug}`}
                      className="font-semibold text-[#0f4c5c] hover:underline"
                    >
                      {m.name} ↗
                    </Link>
                    <span className="ml-2 font-mono text-[11px] text-[#6e6a62]">
                      {m.domain}
                    </span>
                  </div>
                  <GradeBadge grade={m.grade} score={m.score} size="sm" />
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="nom-parent"
              className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#4a4843]"
            >
              Parent Company
            </label>
            <input
              id="nom-parent"
              type="text"
              value={parentCompany}
              onChange={(e) => setParentCompany(e.target.value)}
              placeholder="e.g. Alphabet Inc., Epic Systems"
              className="mt-1.5 w-full rounded-sm border border-[#c5bfb3] bg-[#faf9f6] px-3 py-2 text-sm text-[#141413] focus:border-[#0f4c5c] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="nom-sector"
              className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#4a4843]"
            >
              Sector / Expansion Vertical
            </label>
            <select
              id="nom-sector"
              value={sector}
              onChange={(e) => setSector(e.target.value)}
              className="mt-1.5 w-full rounded-sm border border-[#c5bfb3] bg-[#faf9f6] px-3 py-2 text-sm text-[#141413] focus:border-[#0f4c5c] focus:bg-white focus:outline-none"
            >
              {EXPANSION_SECTORS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {companyMatches && (
          <div className="flex items-center justify-between gap-2 rounded-sm border border-[#0f4c5c]/25 bg-[#eaf3f5]/60 px-3 py-2 text-xs text-[#0f4c5c]">
            <div className="flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 shrink-0" />
              <span>
                <strong>{companyMatches.parentCompany}</strong> already has{" "}
                {companyMatches.count} product{companyMatches.count === 1 ? "" : "s"} in
                the index.
              </span>
            </div>
            <Link
              href={`/company/${companyMatches.companySlug}`}
              className="shrink-0 font-mono font-semibold hover:underline"
            >
              View Company →
            </Link>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="nom-privacy"
              className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#4a4843]"
            >
              Privacy Policy URL
            </label>
            <input
              id="nom-privacy"
              type="url"
              value={privacyPolicyUrl}
              onChange={(e) => setPrivacyPolicyUrl(e.target.value)}
              placeholder="https://example.com/privacy"
              className="mt-1.5 w-full rounded-sm border border-[#c5bfb3] bg-[#faf9f6] px-3 py-2 font-mono text-xs text-[#141413] focus:border-[#0f4c5c] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="nom-portal"
              className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#4a4843]"
            >
              Known Export Portal URL (Optional)
            </label>
            <input
              id="nom-portal"
              type="url"
              value={exportPortalUrl}
              onChange={(e) => setExportPortalUrl(e.target.value)}
              placeholder="https://example.com/export"
              className="mt-1.5 w-full rounded-sm border border-[#c5bfb3] bg-[#faf9f6] px-3 py-2 font-mono text-xs text-[#141413] focus:border-[#0f4c5c] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="nom-notes"
            className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#4a4843]"
          >
            Lock-In &amp; Export Friction Notes
          </label>
          <textarea
            id="nom-notes"
            rows={4}
            value={lockInNotes}
            onChange={(e) => setLockInNotes(e.target.value)}
            placeholder="Describe what user data is locked inside this product, any known export portal, or dark patterns (e.g., flat PDF dumps, state gating, manual email intake)..."
            className="mt-1.5 w-full rounded-sm border border-[#c5bfb3] bg-[#faf9f6] px-3 py-2 text-sm text-[#141413] focus:border-[#0f4c5c] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {isReady ? (
            <a
              href={githubIssueUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-sm bg-[#0f4c5c] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0a3844] transition-colors"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Submit Nomination on GitHub</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-sm bg-[#c5bfb3] px-4 py-2.5 text-xs font-semibold text-white"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Enter Product Name to Submit</span>
            </button>
          )}
          <span className="text-[11px] text-[#6e6a62]">
            Opens a pre-filled public GitHub issue in <code>mathewar/opentakeout</code>.
          </span>
        </div>
      </div>

      {/* Right Rail: Priority Expansion Verticals + Starter JSON */}
      <div className="space-y-5 lg:col-span-5">
        <div className="rounded-sm border border-[#dfdbd2] bg-white p-5">
          <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#0f4c5c]">
            <Sparkles className="h-4 w-4" />
            <span>Priority Expansion Verticals</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#57534e]">
            All {existingProducts.length} baseline consumer products are 100% deep-verified.
            Community nominations prioritize high lock-in categories where consumers and
            teams struggle to get their data out:
          </p>
          <ul className="mt-3 space-y-2 text-xs text-[#4a4843]">
            <li className="rounded-sm border border-[#ece8df] bg-[#faf9f6] p-2.5">
              <strong className="text-[#141413]">B2B SaaS &amp; Developer Tools:</strong>{" "}
              CRMs, issue trackers, analytics, design tools, and workspace wikis.
            </li>
            <li className="rounded-sm border border-[#ece8df] bg-[#faf9f6] p-2.5">
              <strong className="text-[#141413]">Regional Banks &amp; Credit Unions:</strong>{" "}
              Multi-year CSV/OFX transaction history and statement lock-in.
            </li>
            <li className="rounded-sm border border-[#ece8df] bg-[#faf9f6] p-2.5">
              <strong className="text-[#141413]">Healthcare &amp; Patient Portals:</strong>{" "}
              FHIR/C-CDA exports, lab results, and imaging records.
            </li>
            <li className="rounded-sm border border-[#ece8df] bg-[#faf9f6] p-2.5">
              <strong className="text-[#141413]">Additional Big Tech Products:</strong>{" "}
              Individual apps under Alphabet, Apple, Microsoft, Amazon, and Meta not yet
              rated separately.
            </li>
          </ul>
        </div>

        <div className="rounded-sm border border-[#dfdbd2] bg-white p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#4a4843]">
              Direct PR Starter Stub
            </span>
            <button
              type="button"
              onClick={handleCopyJson}
              className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#0f4c5c] hover:underline"
            >
              {copiedJson ? (
                <>
                  <Check className="h-3 w-3 text-[#146c43]" />
                  <span>Copied JSON</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>Copy Stub</span>
                </>
              )}
            </button>
          </div>
          <pre className="mt-2 max-h-60 overflow-auto rounded-sm border border-[#ece8df] bg-[#faf9f6] p-3 font-mono text-[11px] text-[#141413]">
            <code>{prJsonStub}</code>
          </pre>
        </div>
      </div>
      </div>
    </div>
  );
}
