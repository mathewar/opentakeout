"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Database, GitBranch, Menu, X } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { SITE_CONFIG } from "@/lib/config";

const NAV_ITEMS = [
  { href: "/", label: "Products" },
  { href: "/companies", label: "Companies" },
  { href: "/compare", label: "Compare" },
  { href: "/benchmarks", label: "Benchmarks" },
  { href: "/inspect", label: "ZIP Inspector" },
  { href: "/nominate", label: "Nominate" },
  { href: "/methodology", label: "Methodology" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#dfdbd2] bg-[#ffffff]/95 backdrop-blur-sm">
      {/* Top editorial publication strip */}
      <div className="border-b border-[#ece8df] bg-[#141413] text-[#f7f6f2] text-[11px] tracking-wide">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="font-mono uppercase tracking-wider text-[#c5bfb3]">
              CCPA / CPRA Public Accountability Index
            </span>
            <span className="hidden sm:inline text-[#6e6a62]">|</span>
            <span className="hidden sm:inline text-[#dfdbd2]">
              Deterministic Fact-Based Ratings · Everyday Apps Used by 95% of the US
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono">
            <a
              href="/api/v1/index.csv"
              className="inline-flex items-center gap-1 text-[#dfdbd2] hover:text-white transition-colors"
            >
              <Database className="h-3 w-3" />
              <span>CSV</span>
            </a>
            <a
              href="/api/v1/index.json"
              className="text-[#dfdbd2] hover:text-white transition-colors"
            >
              JSON
            </a>
            <a
              href={SITE_CONFIG.githubRepoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1 text-[#dfdbd2] hover:text-white transition-colors"
            >
              <GitBranch className="h-3 w-3" />
              <span>GitHub (MIT)</span>
            </a>
            <span className="text-[#6e6a62]">|</span>
            <a
              href={SITE_CONFIG.makerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#dfdbd2] hover:text-white transition-colors"
            >
              Made by <span className="underline decoration-[#6e6a62] underline-offset-2">{SITE_CONFIG.makerDomain}</span> ↗
            </a>
          </div>
        </div>
      </div>

      {/* Main masthead bar */}
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="group flex items-baseline gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-sm bg-[#141413] font-mono text-sm font-bold text-white group-hover:bg-[#0f4c5c] transition-colors">
            OT
          </span>
          <div className="flex flex-col">
            <span className="font-serif text-xl font-bold leading-none tracking-tight text-[#141413]">
              OpenTakeout
            </span>
            <span className="mt-0.5 text-[11px] font-medium uppercase tracking-wider text-[#6e6a62]">
              US Data Portability Index
            </span>
          </div>
        </Link>

        {/* Desktop navigation */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/" || pathname.startsWith("/service/")
                : item.href === "/companies"
                  ? pathname.startsWith("/companies") || pathname.startsWith("/company/")
                  : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-sm px-3 py-1.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-[#141413] text-white"
                    : "text-[#4a4843] hover:bg-[#f1efe9] hover:text-[#141413]"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
          className="inline-flex md:hidden items-center justify-center rounded-sm border border-[#dfdbd2] p-2 text-[#141413] hover:bg-[#f1efe9]"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[#dfdbd2] bg-white px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/" || pathname.startsWith("/service/")
                  : item.href === "/companies"
                    ? pathname.startsWith("/companies") || pathname.startsWith("/company/")
                    : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "rounded-sm px-3 py-2 text-sm font-medium",
                    active
                      ? "bg-[#141413] text-white"
                      : "text-[#4a4843] hover:bg-[#f1efe9]"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
