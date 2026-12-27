import fs from "node:fs";
import path from "node:path";
import { ServiceRecordSchema } from "../src/schema/service";
import { TIER_1_FLAGSHIPS } from "./seed-tier1-flagships";
import { buildTier2Records } from "./seed-tier2-catalog";

const ROOT = process.cwd();
const SERVICES_DIR = path.join(ROOT, "data", "services");

function main() {
  const allRecords = [...TIER_1_FLAGSHIPS, ...buildTier2Records()];

  if (allRecords.length !== 200) {
    console.error(`Expected 200 records to seed, got ${allRecords.length}`);
    process.exit(1);
  }

  fs.mkdirSync(SERVICES_DIR, { recursive: true });

  // Clean any stale JSON files not in the 200 set
  const expectedFiles = new Set(allRecords.map((r) => `${r.slug}.json`));
  for (const existing of fs.readdirSync(SERVICES_DIR)) {
    if (existing.endsWith(".json") && !expectedFiles.has(existing)) {
      fs.unlinkSync(path.join(SERVICES_DIR, existing));
    }
  }

  for (const record of allRecords) {
    const validated = ServiceRecordSchema.parse(record);
    const outPath = path.join(SERVICES_DIR, `${validated.slug}.json`);
    fs.writeFileSync(outPath, `${JSON.stringify(validated, null, 2)}\n`, "utf8");
  }

  console.log(
    `✅ Seeded ${allRecords.length} service records into data/services/ (${TIER_1_FLAGSHIPS.length} Tier 1 verified + ${
      allRecords.length - TIER_1_FLAGSHIPS.length
    } Tier 2 baseline).`
  );
}

main();
