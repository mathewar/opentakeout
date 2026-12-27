import fs from "node:fs";
import path from "node:path";
import { ServiceRecordSchema, type VerticalSlug } from "../src/schema/service";

const ROOT = process.cwd();
const SERVICES_DIR = path.join(ROOT, "data", "services");

function main() {
  const files = fs
    .readdirSync(SERVICES_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort();

  const stats = new Map<
    VerticalSlug,
    { total: number; handsOn: number; docsVerified: number; pending: number }
  >();

  let totalHandsOn = 0;
  let totalDocs = 0;
  let totalPending = 0;

  for (const file of files) {
    const rec = ServiceRecordSchema.parse(
      JSON.parse(fs.readFileSync(path.join(SERVICES_DIR, file), "utf8"))
    );
    const entry = stats.get(rec.vertical) ?? {
      total: 0,
      handsOn: 0,
      docsVerified: 0,
      pending: 0,
    };
    entry.total += 1;
    if (rec.audit_metadata.verification_level === "hands_on_tested") {
      entry.handsOn += 1;
      totalHandsOn += 1;
    } else if (rec.audit_metadata.verification_level === "policy_and_docs_verified") {
      entry.docsVerified += 1;
      totalDocs += 1;
    } else {
      entry.pending += 1;
      totalPending += 1;
    }
    stats.set(rec.vertical, entry);
  }

  const totalVerified = totalHandsOn + totalDocs;
  const pct = files.length > 0 ? Math.round((totalVerified / files.length) * 100) : 0;

  console.log("\nOpenTakeout Deep-Audit Progress Tracker");
  console.log("========================================");
  console.log(
    `Overall: ${totalVerified}/${files.length} deep-verified (${pct}%) | Hands-on: ${totalHandsOn} | Docs: ${totalDocs} | Pending: ${totalPending}\n`
  );
  console.log(
    "Vertical".padEnd(22) +
      "Total".padStart(7) +
      "Hands-On".padStart(10) +
      "Docs".padStart(8) +
      "Pending".padStart(10)
  );
  console.log("-".repeat(57));
  for (const [slug, s] of [...stats.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    console.log(
      slug.padEnd(22) +
        String(s.total).padStart(7) +
        String(s.handsOn).padStart(10) +
        String(s.docsVerified).padStart(8) +
        String(s.pending).padStart(10)
    );
  }
  console.log("");
}

main();
