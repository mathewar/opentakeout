"use client";

import { Check, Link2, Printer } from "lucide-react";
import { useState } from "react";

export function ScorecardActions() {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable in non-secure contexts
    }
  }

  return (
    <div className="no-print flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 rounded-sm border border-[#dfdbd2] bg-white px-2.5 py-1.5 text-xs font-medium text-[#141413] hover:border-[#141413] transition-colors"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-[#146c43]" />
            <span>Link Copied</span>
          </>
        ) : (
          <>
            <Link2 className="h-3.5 w-3.5" />
            <span>Share Scorecard</span>
          </>
        )}
      </button>

      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex items-center gap-1.5 rounded-sm border border-[#dfdbd2] bg-white px-2.5 py-1.5 text-xs font-medium text-[#141413] hover:border-[#141413] transition-colors"
      >
        <Printer className="h-3.5 w-3.5" />
        <span>Print / PDF</span>
      </button>
    </div>
  );
}
