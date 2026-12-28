"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FileArchive,
  FileCheck2,
  FolderTree,
  Lock,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import type { FileFormat } from "@/schema/service";
import type { LetterGrade } from "@/schema/score";
import {
  buildSyntheticZip,
  formatBytes,
  formatZipEvidenceMarkdown,
  inspectZipBlob,
  type ZipInspectionReport,
} from "@/lib/zip-inspector";
import { getZipEvidenceIssueUrl } from "@/lib/config";
import { GradeBadge } from "./GradeBadge";

export interface InspectorServiceOption {
  slug: string;
  name: string;
  parentCompany: string;
  grade: LetterGrade;
  score: number;
  expectedFormats: FileFormat[];
  hasReadme: boolean;
}

interface ZipInspectorClientProps {
  services: InspectorServiceOption[];
}

export function ZipInspectorClient({ services }: ZipInspectorClientProps) {
  const searchParams = useSearchParams();
  const initialService = searchParams.get("service") ?? "";
  const validInitial = services.some((s) => s.slug === initialService)
    ? initialService
    : "";

  const [selectedSlug, setSelectedSlug] = useState(validInitial);
  const [turnaroundHours, setTurnaroundHours] = useState("");
  const [usState, setUsState] = useState("");
  const [anonymizePaths, setAnonymizePaths] = useState(true);
  const [report, setReport] = useState<ZipInspectionReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedService = useMemo(
    () => services.find((s) => s.slug === selectedSlug) ?? null,
    [selectedSlug, services]
  );

  async function runInspection(blob: Blob, fileName: string) {
    setError(null);
    setInspecting(true);
    try {
      const result = await inspectZipBlob(blob, fileName);
      setReport(result);
    } catch (err) {
      setReport(null);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to parse ZIP Central Directory headers."
      );
    } finally {
      setInspecting(false);
    }
  }

  function handleFileSelected(file: File | null | undefined) {
    if (!file) return;
    void runInspection(file, file.name);
  }

  async function handleLoadDemo(variant: "structured" | "pdf_dump") {
    if (variant === "structured") {
      if (!selectedSlug && services.some((s) => s.slug === "google-photos")) {
        setSelectedSlug("google-photos");
      }
      const bytes = buildSyntheticZip([
        { path: "Takeout/" },
        { path: "Takeout/archive_browser.html", content: "<html><body>Index</body></html>" },
        { path: "Takeout/Google Photos/Photos from 2025/IMG_4021_JaneDoe.JPG", content: "jpeg-data" },
        {
          path: "Takeout/Google Photos/Photos from 2025/IMG_4021_JaneDoe.JPG.supplemental-metadata.json",
          content: '{"title":"IMG_4021.JPG"}',
        },
        { path: "Takeout/Google Photos/Photos from 2025/IMG_4022_JaneDoe.HEIC", content: "heic-data" },
        {
          path: "Takeout/Google Photos/Photos from 2025/IMG_4022_JaneDoe.HEIC.supplemental-metadata.json",
          content: '{"title":"IMG_4022.HEIC"}',
        },
        { path: "Takeout/Google Photos/Vacation 2025/metadata.json", content: '{"album":"Vacation"}' },
        { path: "Takeout/Google Photos/Album_Summary.csv", content: "album,count\nVacation,2" },
      ]);
      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      await runInspection(new Blob([copy]), "demo-google-photos-takeout.zip");
    } else {
      const bytes = buildSyntheticZip([
        { path: "CCPA_Export_2026/" },
        { path: "CCPA_Export_2026/Account_Summary_JaneDoe.pdf", content: "%PDF-1.7 sample" },
        { path: "CCPA_Export_2026/Order_History_2025.pdf", content: "%PDF-1.7 sample" },
        { path: "CCPA_Export_2026/Billing_Statements.pdf", content: "%PDF-1.7 sample" },
      ]);
      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      await runInspection(new Blob([copy]), "demo-flat-pdf-dump.zip");
    }
  }

  const evidenceMarkdown = useMemo(() => {
    if (!report) return "";
    return formatZipEvidenceMarkdown(report, {
      serviceName: selectedService?.name,
      serviceSlug: selectedService?.slug,
      expectedFormats: selectedService?.expectedFormats,
      turnaroundHours: turnaroundHours.trim() || undefined,
      usState: usState.trim() || undefined,
    });
  }, [report, selectedService, turnaroundHours, usState]);

  const formatDiff = useMemo(() => {
    if (!report || !selectedService) return null;
    const matched = selectedService.expectedFormats.filter((f) =>
      report.detectedFormats.includes(f)
    );
    const missing = selectedService.expectedFormats.filter(
      (f) => !report.detectedFormats.includes(f)
    );
    const extra = report.detectedFormats.filter(
      (f) => !selectedService.expectedFormats.includes(f)
    );
    return { matched, missing, extra };
  }, [report, selectedService]);

  async function handleCopyMarkdown() {
    if (!evidenceMarkdown) return;
    try {
      await navigator.clipboard.writeText(evidenceMarkdown);
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <div className="space-y-6">
      {/* Zero-PII Guarantee Banner */}
      <div className="rounded-sm border border-[#146c43]/30 bg-[#e7f4ed] p-4">
        <div className="flex items-start gap-3">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#0f5132]" />
          <div>
            <h2 className="text-sm font-bold text-[#0f5132]">
              100% Local Browser-Only · Zero Bytes Uploaded · File Contents Never Read
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#0f5132]/90">
              This inspector uses browser <code>File.slice()</code> to read only the ZIP
              Central Directory table at the end of your archive—instant even on multi-GB
              takeout ZIPs. Your personal emails, photos, and messages are never opened,
              decompressed, or sent over the network.
            </p>
          </div>
        </div>
      </div>

      {/* Optional Product Context + Drop Zone */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-sm border border-[#dfdbd2] bg-white p-5 lg:col-span-5">
          <div>
            <h3 className="font-serif text-lg font-bold text-[#141413]">
              1. Optional Context (Compare vs. Index)
            </h3>
            <p className="mt-1 text-xs text-[#57534e]">
              Link a product to automatically diff your real archive against OpenTakeout&apos;s
              documented formats and README claims.
            </p>
          </div>

          <div>
            <label
              htmlFor="inspector-service"
              className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#4a4843]"
            >
              Indexed Product (Optional)
            </label>
            <select
              id="inspector-service"
              value={selectedSlug}
              onChange={(e) => setSelectedSlug(e.target.value)}
              className="mt-1.5 w-full rounded-sm border border-[#c5bfb3] bg-[#faf9f6] px-3 py-2 text-sm text-[#141413] focus:border-[#0f4c5c] focus:bg-white focus:outline-none"
            >
              <option value="">— Any takeout archive (no comparison) —</option>
              {services.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name} ({s.grade} · {s.score}/100) — {s.parentCompany}
                </option>
              ))}
            </select>
          </div>

          {selectedService && (
            <div className="flex items-center justify-between gap-2 rounded-sm border border-[#ece8df] bg-[#faf9f6] px-3 py-2.5 text-xs">
              <div>
                <Link
                  href={`/service/${selectedService.slug}`}
                  className="font-semibold text-[#0f4c5c] hover:underline"
                >
                  {selectedService.name} ↗
                </Link>
                <div className="mt-0.5 text-[11px] text-[#57534e]">
                  Expected:{" "}
                  <span className="font-mono text-[#141413]">
                    {selectedService.expectedFormats.join(", ")}
                  </span>
                </div>
              </div>
              <GradeBadge
                grade={selectedService.grade}
                score={selectedService.score}
                size="sm"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="inspector-hours"
                className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#4a4843]"
              >
                Actual Wait (Hours)
              </label>
              <input
                id="inspector-hours"
                type="number"
                min="0"
                step="0.5"
                placeholder="e.g. 6"
                value={turnaroundHours}
                onChange={(e) => setTurnaroundHours(e.target.value)}
                className="mt-1.5 w-full rounded-sm border border-[#c5bfb3] bg-[#faf9f6] px-3 py-2 font-mono text-sm focus:border-[#0f4c5c] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="inspector-state"
                className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#4a4843]"
              >
                US State (Optional)
              </label>
              <input
                id="inspector-state"
                type="text"
                maxLength={2}
                placeholder="CA"
                value={usState}
                onChange={(e) => setUsState(e.target.value)}
                className="mt-1.5 w-full rounded-sm border border-[#c5bfb3] bg-[#faf9f6] px-3 py-2 font-mono text-sm uppercase focus:border-[#0f4c5c] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="border-t border-[#ece8df] pt-3">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6e6a62]">
              Don&apos;t have a takeout .zip handy? Try a local demo archive:
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleLoadDemo("structured")}
                className="inline-flex items-center gap-1.5 rounded-sm border border-[#0f4c5c]/40 bg-[#eaf3f5] px-2.5 py-1.5 text-xs font-semibold text-[#0f4c5c] hover:bg-[#0f4c5c] hover:text-white transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Load Sample Structured Takeout</span>
              </button>
              <button
                type="button"
                onClick={() => void handleLoadDemo("pdf_dump")}
                className="inline-flex items-center gap-1.5 rounded-sm border border-[#c05621]/40 bg-[#fdf0e8] px-2.5 py-1.5 text-xs font-semibold text-[#9c4221] hover:bg-[#9c4221] hover:text-white transition-colors"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>Load Sample PDF Flat Dump</span>
              </button>
            </div>
          </div>
        </div>

        {/* Drag and Drop Area */}
        <div className="rounded-sm border border-[#dfdbd2] bg-white p-5 lg:col-span-7 flex flex-col justify-between">
          <div>
            <h3 className="font-serif text-lg font-bold text-[#141413]">
              2. Drop Your Downloaded Takeout Archive
            </h3>
            <p className="mt-1 text-xs text-[#57534e]">
              Works with standard ZIP and ZIP64 archives of any size (including 2 GB–50 GB
              exports).
            </p>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              handleFileSelected(file);
            }}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`mt-4 flex flex-1 cursor-pointer flex-col items-center justify-center rounded-sm border-2 border-dashed p-8 text-center transition-colors ${
              isDragging
                ? "border-[#0f4c5c] bg-[#eaf3f5]"
                : "border-[#c5bfb3] bg-[#faf9f6] hover:border-[#0f4c5c]"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".zip,application/zip,application/x-zip-compressed"
              className="hidden"
              onChange={(e) => handleFileSelected(e.target.files?.[0])}
            />
            <div className="flex h-12 w-12 items-center justify-center rounded-sm bg-[#141413] text-white">
              {inspecting ? (
                <FileArchive className="h-6 w-6 animate-pulse" />
              ) : (
                <Upload className="h-6 w-6" />
              )}
            </div>
            <p className="mt-3 text-sm font-semibold text-[#141413]">
              {inspecting
                ? "Reading ZIP Central Directory headers locally…"
                : "Drop a .zip takeout archive here, or click to select"}
            </p>
            <p className="mt-1 max-w-md text-xs text-[#6e6a62]">
              Only the ZIP directory header is sliced locally in memory. Zero network
              requests are made when you drop a file.
            </p>
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-sm border border-[#b91c1c]/35 bg-[#fdecec] p-3 text-xs text-[#991b1b]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>

      {/* Inspection Results */}
      {report && (
        <section className="space-y-6 rounded-sm border border-[#dfdbd2] bg-white p-6 shadow-[0_1px_2px_rgba(20,20,19,0.04)]">
          <div className="flex flex-col justify-between gap-4 border-b border-[#ece8df] pb-4 sm:flex-row sm:items-center">
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0f4c5c]">
                <FileCheck2 className="h-3.5 w-3.5" />
                <span>Local Manifest Audit Complete</span>
              </div>
              <h3 className="mt-1 font-serif text-2xl font-bold text-[#141413]">
                {report.archiveName}
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyMarkdown}
                className="inline-flex items-center gap-1.5 rounded-sm border border-[#141413] bg-white px-3 py-2 text-xs font-semibold text-[#141413] hover:bg-[#141413] hover:text-white transition-colors"
              >
                {copiedMd ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#146c43]" />
                    <span>Report Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Zero-PII Markdown</span>
                  </>
                )}
              </button>
              <a
                href={getZipEvidenceIssueUrl(
                  evidenceMarkdown,
                  selectedService?.name,
                  selectedService?.slug
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-sm bg-[#0f4c5c] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0a3844] transition-colors"
              >
                <span>Submit Verified Evidence on GitHub</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          {/* Diagnostic Alerts */}
          {report.isPdfFlatDump ? (
            <div className="flex items-start gap-2.5 rounded-sm border border-[#b91c1c]/35 bg-[#fdecec] p-4 text-xs text-[#991b1b]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <strong>
                  PDF Flat Dump Detected (<code>PDF_FLAT_DUMP</code>):
                </strong>{" "}
                This archive contains only flat PDF files with zero structured
                machine-readable datasets (JSON, CSV, XML, MBOX, SQLite). Under
                OpenTakeout&apos;s rubric, PDF-only exports trigger the Format Hard Cap
                (maximum Grade D / 54 pts).
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 rounded-sm border border-[#146c43]/30 bg-[#e7f4ed] p-4 text-xs text-[#0f5132]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <strong>Machine-Readable Formats Confirmed:</strong> Detected{" "}
                <span className="font-mono font-bold">
                  {report.detectedFormats.join(", ") || "original files"}
                </span>{" "}
                across {report.totalFiles.toLocaleString()} files.{" "}
                {report.hasDataDictionaryReadme
                  ? "A README / archive index file was also found."
                  : "No top-level README / data dictionary file was detected."}
              </div>
            </div>
          )}

          {/* KPI Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-sm border border-[#ece8df] bg-[#faf9f6] p-3">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6e6a62]">
                Archive Size
              </div>
              <div className="mt-1 font-serif text-xl font-bold text-[#141413]">
                {formatBytes(report.archiveSizeBytes)}
              </div>
              <div className="text-[11px] text-[#6e6a62]">
                {formatBytes(report.totalUncompressedBytes)} uncompressed
              </div>
            </div>

            <div className="rounded-sm border border-[#ece8df] bg-[#faf9f6] p-3">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6e6a62]">
                Files &amp; Folders
              </div>
              <div className="mt-1 font-serif text-xl font-bold tabular-nums text-[#141413]">
                {report.totalFiles.toLocaleString()} files
              </div>
              <div className="text-[11px] text-[#6e6a62]">
                {report.totalDirectories.toLocaleString()} dirs · depth {report.maxDirectoryDepth}
              </div>
            </div>

            <div className="rounded-sm border border-[#ece8df] bg-[#faf9f6] p-3">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6e6a62]">
                Detected Formats
              </div>
              <div className="mt-1 font-mono text-sm font-bold text-[#141413]">
                {report.detectedFormats.length > 0
                  ? report.detectedFormats.join(", ")
                  : "Unrecognized"}
              </div>
              <div className="text-[11px] text-[#6e6a62]">
                {report.extensionBreakdown.length} distinct extensions
              </div>
            </div>

            <div className="rounded-sm border border-[#ece8df] bg-[#faf9f6] p-3">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6e6a62]">
                README / Schema
              </div>
              <div className="mt-1 font-serif text-xl font-bold text-[#141413]">
                {report.hasDataDictionaryReadme ? "Present" : "Not Found"}
              </div>
              <div className="text-[11px] text-[#6e6a62]">
                Data dictionary or archive browser
              </div>
            </div>
          </div>

          {/* Expected vs Observed Format Comparison */}
          {formatDiff && selectedService && (
            <div className="rounded-sm border border-[#0f4c5c]/25 bg-[#f7fafb] p-4">
              <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#0f4c5c]">
                <ShieldCheck className="h-4 w-4" />
                <span>Index Comparison vs. {selectedService.name}</span>
              </div>
              <div className="mt-2.5 grid gap-3 text-xs sm:grid-cols-3">
                <div>
                  <div className="font-semibold text-[#0f5132]">Matched Expected</div>
                  <div className="mt-1 font-mono text-[#141413]">
                    {formatDiff.matched.length > 0 ? formatDiff.matched.join(", ") : "None"}
                  </div>
                </div>
                <div>
                  <div className="font-semibold text-[#9c4221]">
                    Expected But Not In This ZIP
                  </div>
                  <div className="mt-1 font-mono text-[#141413]">
                    {formatDiff.missing.length > 0 ? formatDiff.missing.join(", ") : "None"}
                  </div>
                </div>
                <div>
                  <div className="font-semibold text-[#0f4c5c]">
                    Newly Observed Formats
                  </div>
                  <div className="mt-1 font-mono text-[#141413]">
                    {formatDiff.extra.length > 0 ? formatDiff.extra.join(", ") : "None"}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Extension Histogram + Top Folders */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#4a4843]">
                File Extension Breakdown
              </h4>
              <div className="mt-2 overflow-x-auto rounded-sm border border-[#ece8df]">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#ece8df] bg-[#f1efe9] font-mono text-[10px] uppercase text-[#4a4843]">
                      <th className="px-3 py-2">Extension</th>
                      <th className="px-3 py-2 text-right">Files</th>
                      <th className="px-3 py-2 text-right">Uncompressed</th>
                      <th className="px-3 py-2">Rubric Bucket</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ece8df]">
                    {report.extensionBreakdown.map((item) => (
                      <tr key={item.extension}>
                        <td className="px-3 py-2 font-mono font-semibold text-[#141413]">
                          {item.extension}
                        </td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums text-[#4a4843]">
                          {item.count.toLocaleString()}
                        </td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums text-[#6e6a62]">
                          {formatBytes(item.uncompressedBytes)}
                        </td>
                        <td className="px-3 py-2">
                          {item.mappedFormat ? (
                            <span className="rounded-sm bg-[#eaf3f5] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#0f4c5c]">
                              {item.mappedFormat}
                            </span>
                          ) : (
                            <span className="text-[#6e6a62]">Other</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="flex items-center justify-between">
                <h4 className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-[#4a4843]">
                  <FolderTree className="h-3.5 w-3.5 text-[#0f4c5c]" />
                  <span>Directory Preview</span>
                </h4>
                <button
                  type="button"
                  onClick={() => setAnonymizePaths((prev) => !prev)}
                  className="inline-flex items-center gap-1 rounded-sm border border-[#dfdbd2] bg-[#faf9f6] px-2 py-1 font-mono text-[10px] font-medium text-[#4a4843] hover:border-[#141413]"
                >
                  {anonymizePaths ? (
                    <>
                      <Eye className="h-3 w-3" />
                      <span>Anonymized (Safe)</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3 w-3" />
                      <span>Showing Raw Local Paths</span>
                    </>
                  )}
                </button>
              </div>
              <div className="mt-2 max-h-64 overflow-y-auto rounded-sm border border-[#ece8df] bg-[#faf9f6] p-3 font-mono text-[11px] leading-relaxed text-[#4a4843]">
                {report.sampleEntries.slice(0, 40).map((entry, idx) => (
                  <div key={`${entry.rawPath}-${idx}`} className="truncate">
                    {anonymizePaths ? entry.anonymizedPath : entry.rawPath}
                  </div>
                ))}
                {report.totalFiles > 40 && (
                  <div className="mt-2 text-[10px] text-[#6e6a62]">
                    … +{(report.totalFiles - 40).toLocaleString()} more files in archive
                  </div>
                )}
              </div>
              <p className="mt-1.5 text-[11px] text-[#6e6a62]">
                Note: Copied/submitted GitHub evidence reports ALWAYS omit individual
                filenames and export only extension counts and scrubbed top-level folders.
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
