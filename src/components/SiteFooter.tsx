import Link from "next/link";
import { SITE_CONFIG } from "@/lib/config";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-[#dfdbd2] bg-[#ffffff] text-[#4a4843]">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-sm bg-[#141413] font-mono text-xs font-bold text-white">
              OT
            </span>
            <span className="font-serif text-lg font-bold text-[#141413]">
              OpenTakeout — US Data Portability Index
            </span>
          </div>
          <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-[#57534e]">
            Independent, deterministic accountability ratings covering the everyday consumer
            products used by 95% of the US population—evaluating how they fulfill CCPA/CPRA
            Right to Know and data portability requests. Zero hand-assigned grades: every
            letter grade is computed transparently from observable facts in Git.
          </p>
          <p className="mt-3 text-xs text-[#6e6a62]">
            Made by{" "}
            <a
              href={SITE_CONFIG.makerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#141413] underline decoration-[#c5bfb3] underline-offset-2 hover:text-[#0f4c5c] hover:decoration-[#0f4c5c]"
            >
              {SITE_CONFIG.makerName} ({SITE_CONFIG.makerDomain}) ↗
            </a>
            . Informational resource only — not legal advice. Code licensed under{" "}
            <span className="font-mono font-medium text-[#141413]">MIT</span>; benchmark
            dataset published under{" "}
            <span className="font-mono font-medium text-[#141413]">CC-BY-4.0</span>.
          </p>
        </div>

        <div>
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#141413]">
            Explore
          </h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/" className="hover:text-[#141413] hover:underline">
                Product Leaderboard
              </Link>
            </li>
            <li>
              <Link href="/companies" className="hover:text-[#141413] hover:underline">
                Companies &amp; Parent Rollups
              </Link>
            </li>
            <li>
              <Link href="/compare" className="hover:text-[#141413] hover:underline">
                Side-by-Side Comparison
              </Link>
            </li>
            <li>
              <Link href="/benchmarks" className="hover:text-[#141413] hover:underline">
                Category Benchmarks
              </Link>
            </li>
            <li>
              <Link href="/inspect" className="hover:text-[#141413] hover:underline">
                Zero-PII ZIP Inspector
              </Link>
            </li>
            <li>
              <Link href="/nominate" className="hover:text-[#141413] hover:underline">
                Nominate a Product
              </Link>
            </li>
            <li>
              <Link href="/changelog" className="hover:text-[#141413] hover:underline">
                Public Grade Changelog
              </Link>
            </li>
            <li>
              <Link href="/methodology" className="hover:text-[#141413] hover:underline">
                Scoring Rubric &amp; Methodology
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#141413]">
            Open Dataset &amp; GitHub
          </h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <a
                href="/api/v1/index.json"
                className="font-mono text-xs hover:text-[#141413] hover:underline"
              >
                /api/v1/index.json
              </a>
            </li>
            <li>
              <a
                href="/api/v1/index.csv"
                className="font-mono text-xs hover:text-[#141413] hover:underline"
              >
                /api/v1/index.csv
              </a>
            </li>
            <li>
              <a
                href="/api/v1/schema.json"
                className="font-mono text-xs hover:text-[#141413] hover:underline"
              >
                /api/v1/schema.json
              </a>
            </li>
            <li className="pt-1">
              <a
                href={SITE_CONFIG.githubRepoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#141413] hover:underline"
              >
                Contribute Audit via GitHub PR ↗
              </a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
