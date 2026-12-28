"use client";

import * as Dialog from "@radix-ui/react-dialog";
import Link from "next/link";
import { Check, Code2, Copy, FileArchive, Link2, Printer, X } from "lucide-react";
import { useState } from "react";
import type { LetterGrade } from "@/schema/score";
import { getBadgeUrl, getServiceCanonicalUrl } from "@/lib/config";

interface ScorecardActionsProps {
  serviceSlug: string;
  serviceName: string;
  grade: LetterGrade;
  score: number;
}

export function ScorecardActions({
  serviceSlug,
  serviceName,
  grade,
  score,
}: ScorecardActionsProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState<"markdown" | "html" | "url" | null>(
    null
  );

  const badgeUrl = getBadgeUrl(serviceSlug);
  const scorecardUrl = getServiceCanonicalUrl(serviceSlug);
  const altText = `${serviceName} OpenTakeout Data Portability Rating: Grade ${grade} (${score}/100)`;

  const markdownSnippet = `[![${altText}](${badgeUrl})](${scorecardUrl})`;
  const htmlSnippet = `<a href="${scorecardUrl}" target="_blank" rel="noopener noreferrer"><img src="${badgeUrl}" alt="${altText}" /></a>`;

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  }

  async function handleCopySnippet(
    kind: "markdown" | "html" | "url",
    text: string
  ) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSnippet(kind);
      setTimeout(() => setCopiedSnippet(null), 2000);
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <div className="no-print flex flex-wrap items-center gap-2">
      <Link
        href={`/inspect?service=${serviceSlug}`}
        className="inline-flex items-center gap-1.5 rounded-sm border border-[#0f4c5c]/40 bg-[#eaf3f5] px-2.5 py-1.5 text-xs font-semibold text-[#0f4c5c] hover:bg-[#0f4c5c] hover:text-white transition-colors"
      >
        <FileArchive className="h-3.5 w-3.5" />
        <span>Inspect ZIP</span>
      </Link>

      <Dialog.Root>
        <Dialog.Trigger asChild>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-sm border border-[#dfdbd2] bg-white px-2.5 py-1.5 text-xs font-medium text-[#141413] hover:border-[#141413] transition-colors"
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>Embed Badge</span>
          </button>
        </Dialog.Trigger>

        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#141413]/45 backdrop-blur-[1px]" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-sm border border-[#dfdbd2] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#ece8df] pb-3">
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0f4c5c]">
                  Live SVG Rating Badge
                </p>
                <Dialog.Title className="mt-0.5 font-serif text-xl font-bold text-[#141413]">
                  Embed {serviceName} Badge
                </Dialog.Title>
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close embed badge dialog"
                  className="rounded-sm p-1 text-[#6e6a62] hover:bg-[#f1efe9] hover:text-[#141413]"
                >
                  <X className="h-4 w-4" />
                </button>
              </Dialog.Close>
            </div>

            <div className="mt-4 rounded-sm border border-[#ece8df] bg-[#faf9f6] p-4 text-center">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#6e6a62]">
                Live SVG Preview
              </div>
              <div className="mt-2.5 flex justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/badge/${serviceSlug}`}
                  alt={altText}
                  height={24}
                  className="h-6 w-auto"
                />
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <SnippetBox
                label="Markdown (GitHub README / Docs)"
                value={markdownSnippet}
                copied={copiedSnippet === "markdown"}
                onCopy={() => void handleCopySnippet("markdown", markdownSnippet)}
              />
              <SnippetBox
                label="HTML (Trust Center / Blog)"
                value={htmlSnippet}
                copied={copiedSnippet === "html"}
                onCopy={() => void handleCopySnippet("html", htmlSnippet)}
              />
              <SnippetBox
                label="Direct SVG URL"
                value={badgeUrl}
                copied={copiedSnippet === "url"}
                onCopy={() => void handleCopySnippet("url", badgeUrl)}
              />
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <button
        type="button"
        onClick={handleCopyLink}
        className="inline-flex items-center gap-1.5 rounded-sm border border-[#dfdbd2] bg-white px-2.5 py-1.5 text-xs font-medium text-[#141413] hover:border-[#141413] transition-colors"
      >
        {copiedLink ? (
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

function SnippetBox({
  label,
  value,
  copied,
  onCopy,
}: {
  label: string;
  value: string;
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#4a4843]">
          {label}
        </span>
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#0f4c5c] hover:underline"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-[#146c43]" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="mt-1 overflow-x-auto rounded-sm border border-[#ece8df] bg-[#faf9f6] p-2.5 font-mono text-[11px] text-[#141413]">
        <code>{value}</code>
      </pre>
    </div>
  );
}
