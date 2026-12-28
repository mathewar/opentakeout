import type { FileFormat } from "@/schema/service";

export interface ZipEntryMetadata {
  rawPath: string;
  anonymizedPath: string;
  extension: string;
  isDirectory: boolean;
  compressedSize: number;
  uncompressedSize: number;
}

export interface ExtensionSummary {
  extension: string;
  count: number;
  uncompressedBytes: number;
  mappedFormat: FileFormat | null;
}

export interface FolderSummary {
  folder: string;
  fileCount: number;
}

export interface ZipInspectionReport {
  archiveName: string;
  archiveSizeBytes: number;
  totalEntries: number;
  totalFiles: number;
  totalDirectories: number;
  totalUncompressedBytes: number;
  maxDirectoryDepth: number;
  detectedFormats: FileFormat[];
  extensionBreakdown: ExtensionSummary[];
  topLevelFolders: FolderSummary[];
  hasDataDictionaryReadme: boolean;
  isPdfFlatDump: boolean;
  hasStructuredMachineReadable: boolean;
  sampleEntries: ZipEntryMetadata[];
  truncatedCentralDirectory: boolean;
}

const SIG_EOCD = 0x06054b50;
const SIG_ZIP64_EOCD_LOCATOR = 0x07064b50;
const SIG_ZIP64_EOCD = 0x06064b50;
const SIG_CENTRAL_DIR_HEADER = 0x02014b50;
const SIG_LOCAL_FILE_HEADER = 0x04034b50;

const STRUCTURED_FORMATS: ReadonlySet<FileFormat> = new Set<FileFormat>([
  "JSON",
  "JSONL",
  "CSV",
  "TSV",
  "SQLite",
  "XML",
  "ICS",
  "VCF",
  "GPX",
  "FIT",
  "MBOX",
]);

const EXTENSION_TO_FORMAT: Record<string, FileFormat> = {
  ".json": "JSON",
  ".geojson": "JSON",
  ".jsonl": "JSONL",
  ".ndjson": "JSONL",
  ".csv": "CSV",
  ".tsv": "TSV",
  ".sqlite": "SQLite",
  ".sqlite3": "SQLite",
  ".db": "SQLite",
  ".html": "HTML",
  ".htm": "HTML",
  ".pdf": "PDF",
  ".xml": "XML",
  ".tcx": "XML",
  ".ics": "ICS",
  ".ical": "ICS",
  ".vcf": "VCF",
  ".vcard": "VCF",
  ".gpx": "GPX",
  ".fit": "FIT",
  ".mbox": "MBOX",
  ".eml": "MBOX",
  ".jpg": "MEDIA_ORIGINAL",
  ".jpeg": "MEDIA_ORIGINAL",
  ".png": "MEDIA_ORIGINAL",
  ".heic": "MEDIA_ORIGINAL",
  ".heif": "MEDIA_ORIGINAL",
  ".webp": "MEDIA_ORIGINAL",
  ".gif": "MEDIA_ORIGINAL",
  ".dng": "MEDIA_ORIGINAL",
  ".raw": "MEDIA_ORIGINAL",
  ".mp4": "MEDIA_ORIGINAL",
  ".mov": "MEDIA_ORIGINAL",
  ".webm": "MEDIA_ORIGINAL",
  ".mp3": "MEDIA_ORIGINAL",
  ".wav": "MEDIA_ORIGINAL",
  ".m4a": "MEDIA_ORIGINAL",
  ".flac": "MEDIA_ORIGINAL",
  ".docx": "MEDIA_ORIGINAL",
  ".xlsx": "MEDIA_ORIGINAL",
  ".pptx": "MEDIA_ORIGINAL",
  ".odt": "MEDIA_ORIGINAL",
};

const SAFE_STRUCTURAL_BASENAMES = new Set([
  "readme.txt",
  "readme.md",
  "readme.html",
  "archive_browser.html",
  "index.html",
  "schema.json",
  "manifest.json",
  "data_dictionary.txt",
  "data_dictionary.csv",
]);

export function mapExtensionToFormat(ext: string): FileFormat | null {
  return EXTENSION_TO_FORMAT[ext.toLowerCase()] ?? null;
}

export function extractExtension(path: string): string {
  const base = path.split("/").pop() ?? path;
  const dot = base.lastIndexOf(".");
  if (dot <= 0 || dot === base.length - 1) return "(no ext)";
  return base.slice(dot).toLowerCase();
}

function scrubFolderSegment(segment: string): string {
  if (!segment) return segment;
  // Redact email addresses or long personal IDs in folder names
  if (segment.includes("@")) return "[account]";
  if (/\d{6,}/.test(segment)) {
    return segment.replace(/\d{6,}/g, "[id]");
  }
  return segment;
}

export function anonymizeEntryPath(rawPath: string, index: number): string {
  const normalized = rawPath.replace(/\\/g, "/").replace(/^\/+/, "");
  const isDir = normalized.endsWith("/");
  const segments = normalized.split("/").filter(Boolean);
  if (segments.length === 0) return "/";

  if (isDir) {
    return `${segments.slice(0, 3).map(scrubFolderSegment).join("/")}/`;
  }

  const fileName = segments[segments.length - 1];
  const lower = fileName.toLowerCase();
  const folderParts = segments.slice(0, -1).slice(0, 3).map(scrubFolderSegment);
  const ext = extractExtension(fileName);

  const safeFile = SAFE_STRUCTURAL_BASENAMES.has(lower)
    ? fileName
    : ext === "(no ext)"
      ? `file_${String(index + 1).padStart(3, "0")}`
      : `file_${String(index + 1).padStart(3, "0")}${ext}`;

  return folderParts.length > 0 ? `${folderParts.join("/")}/${safeFile}` : safeFile;
}

function readUint64AsNumber(view: DataView, offset: number): number {
  const low = view.getUint32(offset, true);
  const high = view.getUint32(offset + 4, true);
  return high * 0x100000000 + low;
}

function findEocdOffset(tail: DataView): number {
  // EOCD is at least 22 bytes; comment length is up to 65535 bytes
  for (let i = tail.byteLength - 22; i >= 0; i--) {
    if (tail.getUint32(i, true) === SIG_EOCD) {
      const commentLen = tail.getUint16(i + 20, true);
      if (i + 22 + commentLen === tail.byteLength) {
        return i;
      }
    }
  }
  return -1;
}

function parseCentralDirectoryBytes(
  cdBytes: Uint8Array,
  archiveName: string,
  archiveSizeBytes: number,
  expectedEntries: number
): ZipInspectionReport {
  const view = new DataView(cdBytes.buffer, cdBytes.byteOffset, cdBytes.byteLength);
  const decoder = new TextDecoder("utf-8", { fatal: false });

  let offset = 0;
  let totalEntries = 0;
  let totalFiles = 0;
  let totalDirectories = 0;
  let totalUncompressedBytes = 0;
  let maxDirectoryDepth = 0;
  let hasDataDictionaryReadme = false;

  const extCounts = new Map<string, { count: number; bytes: number }>();
  const topFolderCounts = new Map<string, number>();
  const sampleEntries: ZipEntryMetadata[] = [];
  const MAX_SAMPLE_ENTRIES = 120;

  while (offset + 46 <= cdBytes.byteLength) {
    const sig = view.getUint32(offset, true);
    if (sig !== SIG_CENTRAL_DIR_HEADER) break;

    let compressedSize = view.getUint32(offset + 20, true);
    let uncompressedSize = view.getUint32(offset + 24, true);
    const nameLen = view.getUint16(offset + 28, true);
    const extraLen = view.getUint16(offset + 30, true);
    const commentLen = view.getUint16(offset + 32, true);

    const nameStart = offset + 46;
    const extraStart = nameStart + nameLen;
    const nextOffset = extraStart + extraLen + commentLen;
    if (nextOffset > cdBytes.byteLength) break;

    const rawPath = decoder.decode(cdBytes.subarray(nameStart, nameStart + nameLen));

    // Handle ZIP64 extra field (0x0001) when sizes overflow 32-bit
    if (
      (uncompressedSize === 0xffffffff || compressedSize === 0xffffffff) &&
      extraLen >= 4
    ) {
      let ex = extraStart;
      const exEnd = extraStart + extraLen;
      while (ex + 4 <= exEnd) {
        const headerId = view.getUint16(ex, true);
        const dataSize = view.getUint16(ex + 2, true);
        const dataPos = ex + 4;
        if (headerId === 0x0001 && dataPos + dataSize <= exEnd) {
          let cursor = dataPos;
          if (uncompressedSize === 0xffffffff && cursor + 8 <= dataPos + dataSize) {
            uncompressedSize = readUint64AsNumber(view, cursor);
            cursor += 8;
          }
          if (compressedSize === 0xffffffff && cursor + 8 <= dataPos + dataSize) {
            compressedSize = readUint64AsNumber(view, cursor);
          }
          break;
        }
        ex = dataPos + dataSize;
      }
    }

    const normalized = rawPath.replace(/\\/g, "/").replace(/^\/+/, "");
    const isDirectory = normalized.endsWith("/");
    const parts = normalized.split("/").filter(Boolean);

    // Skip macOS resource fork noise (__MACOSX) from skewing diagnostics
    const isMacJunk =
      parts[0] === "__MACOSX" || (parts.length > 0 && parts[parts.length - 1] === ".DS_Store");

    if (!isMacJunk && parts.length > 0) {
      totalEntries += 1;
      const depth = isDirectory ? parts.length : Math.max(0, parts.length - 1);
      if (depth > maxDirectoryDepth) maxDirectoryDepth = depth;

      if (isDirectory) {
        totalDirectories += 1;
      } else {
        totalFiles += 1;
        totalUncompressedBytes += uncompressedSize;

        const baseName = parts[parts.length - 1];
        if (
          /^(readme|data[-_ ]?dictionary|schema|archive_browser|index)\.(txt|md|html|htm|json|csv)$/i.test(
            baseName
          )
        ) {
          hasDataDictionaryReadme = true;
        }

        const ext = extractExtension(baseName);
        const prev = extCounts.get(ext) ?? { count: 0, bytes: 0 };
        prev.count += 1;
        prev.bytes += uncompressedSize;
        extCounts.set(ext, prev);

        const topFolder = parts.length > 1 ? scrubFolderSegment(parts[0]) : "(root)";
        topFolderCounts.set(topFolder, (topFolderCounts.get(topFolder) ?? 0) + 1);

        if (sampleEntries.length < MAX_SAMPLE_ENTRIES) {
          sampleEntries.push({
            rawPath: normalized,
            anonymizedPath: anonymizeEntryPath(normalized, totalFiles - 1),
            extension: ext,
            isDirectory: false,
            compressedSize,
            uncompressedSize,
          });
        }
      }
    }

    offset = nextOffset;
  }

  const extensionBreakdown: ExtensionSummary[] = Array.from(extCounts.entries())
    .map(([extension, info]) => ({
      extension,
      count: info.count,
      uncompressedBytes: info.bytes,
      mappedFormat: mapExtensionToFormat(extension),
    }))
    .sort((a, b) => b.count - a.count || a.extension.localeCompare(b.extension));

  const detectedFormatSet = new Set<FileFormat>();
  for (const item of extensionBreakdown) {
    if (item.mappedFormat) detectedFormatSet.add(item.mappedFormat);
  }
  const detectedFormats = Array.from(detectedFormatSet);

  const hasStructuredMachineReadable = detectedFormats.some((fmt) =>
    STRUCTURED_FORMATS.has(fmt)
  );
  const hasPdf = detectedFormats.includes("PDF");
  const isPdfFlatDump =
    totalFiles > 0 && hasPdf && !hasStructuredMachineReadable && !detectedFormats.includes("MEDIA_ORIGINAL");

  const topLevelFolders: FolderSummary[] = Array.from(topFolderCounts.entries())
    .map(([folder, fileCount]) => ({ folder, fileCount }))
    .sort((a, b) => b.fileCount - a.fileCount || a.folder.localeCompare(b.folder))
    .slice(0, 15);

  return {
    archiveName: archiveName.replace(/[^a-zA-Z0-9._-]/g, "_"),
    archiveSizeBytes,
    totalEntries,
    totalFiles,
    totalDirectories,
    totalUncompressedBytes,
    maxDirectoryDepth,
    detectedFormats,
    extensionBreakdown,
    topLevelFolders,
    hasDataDictionaryReadme,
    isPdfFlatDump,
    hasStructuredMachineReadable,
    sampleEntries,
    truncatedCentralDirectory: expectedEntries > 0 && totalEntries === 0,
  };
}

/**
 * Inspects a File or Blob locally by slicing ONLY the ZIP End-of-Central-Directory
 * and Central Directory headers. Works cleanly on multi-GB archives without reading file payloads.
 */
export async function inspectZipBlob(
  blob: Blob,
  archiveName = "takeout.zip"
): Promise<ZipInspectionReport> {
  if (blob.size < 22) {
    throw new Error("File is too small to be a valid ZIP archive.");
  }

  const tailSize = Math.min(blob.size, 65_557);
  const tailStart = blob.size - tailSize;
  const tailBuffer = await blob.slice(tailStart, blob.size).arrayBuffer();
  const tailView = new DataView(tailBuffer);

  const eocdRelOffset = findEocdOffset(tailView);
  if (eocdRelOffset < 0) {
    throw new Error(
      "Could not locate a valid ZIP End-of-Central-Directory header. Ensure the file is a standard .zip archive."
    );
  }

  let totalEntries = tailView.getUint16(eocdRelOffset + 10, true);
  let cdSize = tailView.getUint32(eocdRelOffset + 12, true);
  let cdOffset = tailView.getUint32(eocdRelOffset + 16, true);

  // Check for ZIP64 EOCD Locator immediately preceding EOCD (20 bytes)
  if (
    (cdOffset === 0xffffffff || cdSize === 0xffffffff || totalEntries === 0xffff) &&
    eocdRelOffset >= 20
  ) {
    const locOffset = eocdRelOffset - 20;
    if (tailView.getUint32(locOffset, true) === SIG_ZIP64_EOCD_LOCATOR) {
      const zip64EocdOffset = readUint64AsNumber(tailView, locOffset + 8);
      if (zip64EocdOffset >= 0 && zip64EocdOffset + 56 <= blob.size) {
        const z64Buf = await blob.slice(zip64EocdOffset, zip64EocdOffset + 56).arrayBuffer();
        const z64View = new DataView(z64Buf);
        if (z64View.getUint32(0, true) === SIG_ZIP64_EOCD) {
          totalEntries = readUint64AsNumber(z64View, 32);
          cdSize = readUint64AsNumber(z64View, 40);
          cdOffset = readUint64AsNumber(z64View, 48);
        }
      }
    }
  }

  if (cdOffset < 0 || cdSize <= 0 || cdOffset + cdSize > blob.size) {
    throw new Error("ZIP Central Directory bounds are invalid or corrupted.");
  }

  // Guardrail against pathological > 64 MB central directories in browser memory
  const MAX_CD_BYTES = 64 * 1024 * 1024;
  if (cdSize > MAX_CD_BYTES) {
    throw new Error("ZIP Central Directory exceeds 64 MB browser inspection limit.");
  }

  const cdBuffer = await blob.slice(cdOffset, cdOffset + cdSize).arrayBuffer();
  return parseCentralDirectoryBytes(
    new Uint8Array(cdBuffer),
    archiveName,
    blob.size,
    totalEntries
  );
}

/**
 * Convenience wrapper for Node/Vitest unit testing using an ArrayBuffer or Uint8Array.
 */
export async function inspectZipBuffer(
  buffer: ArrayBuffer | Uint8Array,
  archiveName = "takeout.zip"
): Promise<ZipInspectionReport> {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return inspectZipBlob(new Blob([copy]), archiveName);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes / 1024;
  let unitIdx = 0;
  while (value >= 1024 && unitIdx < units.length - 1) {
    value /= 1024;
    unitIdx += 1;
  }
  return `${value.toFixed(value >= 100 ? 0 : 1)} ${units[unitIdx]}`;
}

export interface EvidenceReportOptions {
  serviceName?: string;
  serviceSlug?: string;
  expectedFormats?: FileFormat[];
  turnaroundHours?: string;
  usState?: string;
}

export function formatZipEvidenceMarkdown(
  report: ZipInspectionReport,
  options: EvidenceReportOptions = {}
): string {
  const lines: string[] = [
    "### Zero-PII Takeout ZIP Manifest Report",
    "> Generated locally in-browser via OpenTakeout ZIP Inspector (Central Directory headers only — zero file contents read or uploaded).",
    "",
  ];

  if (options.serviceName) {
    lines.push(
      `- **Product:** ${options.serviceName}${
        options.serviceSlug ? ` (\`data/services/${options.serviceSlug}.json\`)` : ""
      }`
    );
  }
  if (options.turnaroundHours) {
    lines.push(`- **Observed Turnaround Time:** ${options.turnaroundHours} hours`);
  }
  if (options.usState) {
    lines.push(`- **Requester US State:** ${options.usState.toUpperCase()}`);
  }

  lines.push(
    `- **Archive Size:** ${formatBytes(report.archiveSizeBytes)} (${formatBytes(
      report.totalUncompressedBytes
    )} uncompressed)`,
    `- **Total Files / Folders:** ${report.totalFiles.toLocaleString()} files · ${report.totalDirectories.toLocaleString()} folders (max depth ${report.maxDirectoryDepth})`,
    `- **Detected OpenTakeout Formats:** ${
      report.detectedFormats.length > 0 ? report.detectedFormats.join(", ") : "None recognized"
    }`,
    `- **Data Dictionary / README Detected:** ${report.hasDataDictionaryReadme ? "Yes" : "No"}`,
    `- **PDF Flat Dump Flag Triggered:** ${report.isPdfFlatDump ? "YES (PDF_FLAT_DUMP)" : "No"}`
  );

  if (options.expectedFormats && options.expectedFormats.length > 0) {
    const missing = options.expectedFormats.filter(
      (f) => !report.detectedFormats.includes(f)
    );
    const unexpected = report.detectedFormats.filter(
      (f) => !options.expectedFormats!.includes(f)
    );
    lines.push(
      `- **Indexed Expected Formats:** ${options.expectedFormats.join(", ")}`,
      `- **Format Diff:** ${
        missing.length === 0 && unexpected.length === 0
          ? "Exact match with indexed record"
          : [
              missing.length > 0 ? `Not seen in this archive: ${missing.join(", ")}` : "",
              unexpected.length > 0 ? `Newly observed: ${unexpected.join(", ")}` : "",
            ]
              .filter(Boolean)
              .join(" · ")
      }`
    );
  }

  lines.push("", "#### Extension Histogram (Zero-PII)", "| Extension | File Count | Mapped Format |", "| --- | ---: | --- |");
  for (const ext of report.extensionBreakdown.slice(0, 15)) {
    lines.push(
      `| \`${ext.extension}\` | ${ext.count.toLocaleString()} | ${ext.mappedFormat ?? "Other"} |`
    );
  }

  if (report.topLevelFolders.length > 0) {
    lines.push("", "#### Top-Level Directory Structure (Scrubbed)");
    for (const folder of report.topLevelFolders.slice(0, 10)) {
      lines.push(`- \`${folder.folder}/\` (${folder.fileCount.toLocaleString()} files)`);
    }
  }

  return lines.join("\n");
}

// Minimal CRC-32 table + uncompressed ZIP builder for in-browser Demo Archives & Unit Tests
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function buildSyntheticZip(
  entries: Array<{ path: string; content?: string }>
): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const cdParts: Uint8Array[] = [];
  let offset = 0;

  for (const item of entries) {
    const nameBytes = encoder.encode(item.path);
    const dataBytes = item.path.endsWith("/")
      ? new Uint8Array(0)
      : encoder.encode(item.content ?? "sample");
    const checksum = crc32(dataBytes);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, SIG_LOCAL_FILE_HEADER, true);
    lv.setUint16(4, 20, true); // version needed
    lv.setUint16(6, 0x0800, true); // UTF-8
    lv.setUint16(8, 0, true); // store
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    const cdHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cdHeader.buffer);
    cv.setUint32(0, SIG_CENTRAL_DIR_HEADER, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    cdHeader.set(nameBytes, 46);
    cdParts.push(cdHeader);

    offset += localHeader.length + dataBytes.length;
  }

  const cdOffset = offset;
  const cdSize = cdParts.reduce((sum, part) => sum + part.length, 0);

  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, SIG_EOCD, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, cdOffset, true);

  const totalLength = cdOffset + cdSize + eocd.length;
  const output = new Uint8Array(totalLength);
  let cursor = 0;
  for (const part of localParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  for (const part of cdParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  output.set(eocd, cursor);
  return output;
}
