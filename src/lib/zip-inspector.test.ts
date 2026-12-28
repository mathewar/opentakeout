import { describe, expect, it } from "vitest";
import {
  anonymizeEntryPath,
  buildSyntheticZip,
  formatZipEvidenceMarkdown,
  inspectZipBuffer,
} from "./zip-inspector";

describe("Zero-PII Browser ZIP Central Directory Inspector", () => {
  it("parses structured JSON/CSV/media archives, detects README, and classifies formats accurately", async () => {
    const zipBytes = buildSyntheticZip([
      { path: "Takeout/" },
      { path: "Takeout/archive_browser.html", content: "<html>index</html>" },
      { path: "Takeout/Google Photos/Photos from 2025/IMG_8831_JaneDoe.JPG", content: "jpeg" },
      {
        path: "Takeout/Google Photos/Photos from 2025/IMG_8831_JaneDoe.JPG.supplemental-metadata.json",
        content: '{"title":"IMG_8831"}',
      },
      { path: "Takeout/Billing/orders.csv", content: "id,total\n1,42.00" },
    ]);

    const report = await inspectZipBuffer(zipBytes, "takeout-2026.zip");
    expect(report.totalFiles).toBe(4);
    expect(report.totalDirectories).toBe(1);
    expect(report.maxDirectoryDepth).toBe(3);
    expect(report.hasDataDictionaryReadme).toBe(true);
    expect(report.isPdfFlatDump).toBe(false);
    expect(report.hasStructuredMachineReadable).toBe(true);
    expect(report.detectedFormats).toEqual(
      expect.arrayContaining(["HTML", "MEDIA_ORIGINAL", "JSON", "CSV"])
    );

    // Anonymization scrubs personal photo filenames while keeping safe structural index names
    const anonymized = report.sampleEntries.map((e) => e.anonymizedPath);
    expect(anonymized).toContain("Takeout/archive_browser.html");
    expect(anonymized.join("\n")).not.toContain("JaneDoe");
  });

  it("flags PDF-only archives as PDF_FLAT_DUMP", async () => {
    const zipBytes = buildSyntheticZip([
      { path: "DSAR_Response/Account_Summary_JohnSmith.pdf", content: "%PDF-1.7" },
      { path: "DSAR_Response/Billing_History_2025.pdf", content: "%PDF-1.7" },
    ]);

    const report = await inspectZipBuffer(zipBytes, "dsar-dump.zip");
    expect(report.totalFiles).toBe(2);
    expect(report.detectedFormats).toEqual(["PDF"]);
    expect(report.isPdfFlatDump).toBe(true);
    expect(report.hasStructuredMachineReadable).toBe(false);
    expect(report.hasDataDictionaryReadme).toBe(false);

    const md = formatZipEvidenceMarkdown(report, {
      serviceName: "Example Bank",
      serviceSlug: "example-bank",
      expectedFormats: ["CSV", "PDF"],
      turnaroundHours: "120",
      usState: "ca",
    });
    expect(md).toContain("PDF_FLAT_DUMP");
    expect(md).toContain("Not seen in this archive: CSV");
    expect(md).not.toContain("JohnSmith");
  });

  it("scrubs email addresses and long numeric IDs in folder segments", () => {
    expect(anonymizeEntryPath("jane.doe@example.com/user_987654321/messages.json", 0)).toBe(
      "[account]/user_[id]/file_001.json"
    );
  });

  it("rejects non-ZIP buffers cleanly", async () => {
    const badBytes = new TextEncoder().encode("not a zip file at all — plain text payload");
    await expect(inspectZipBuffer(badBytes, "fake.zip")).rejects.toThrow(
      /End-of-Central-Directory/i
    );
  });
});
