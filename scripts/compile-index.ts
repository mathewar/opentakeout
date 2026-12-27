import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { ServiceRecordSchema, type ServiceRecord } from "../src/schema/service";
import type { CompiledIndex } from "../src/schema/score";
import { compileServiceEntries } from "../src/engine/scorer";
import { serializeEntriesToCsv } from "../src/engine/csv";

const ROOT = process.cwd();
const SERVICES_DIR = path.join(ROOT, "data", "services");
const GENERATED_DIR = path.join(ROOT, "src", "generated");
const PUBLIC_API_DIR = path.join(ROOT, "public", "api", "v1");

function main() {
  const files = fs
    .readdirSync(SERVICES_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort();

  const records: ServiceRecord[] = files.map((file) => {
    const raw = JSON.parse(fs.readFileSync(path.join(SERVICES_DIR, file), "utf8"));
    return ServiceRecordSchema.parse(raw);
  });

  const { entries, summary, verticalBenchmarks } = compileServiceEntries(records);

  const compiled: CompiledIndex = {
    schemaVersion: "1.0.0",
    generatedAt: new Date().toISOString(),
    license: {
      code: "MIT",
      data: "CC-BY-4.0",
    },
    summary,
    verticalBenchmarks,
    services: entries,
  };

  fs.mkdirSync(GENERATED_DIR, { recursive: true });
  fs.mkdirSync(PUBLIC_API_DIR, { recursive: true });

  const compiledJson = JSON.stringify(compiled, null, 2);
  fs.writeFileSync(path.join(GENERATED_DIR, "compiled-index.json"), compiledJson, "utf8");
  fs.writeFileSync(path.join(PUBLIC_API_DIR, "index.json"), compiledJson, "utf8");

  const csv = serializeEntriesToCsv(entries);
  fs.writeFileSync(path.join(PUBLIC_API_DIR, "index.csv"), csv, "utf8");

  const jsonSchema = z.toJSONSchema(ServiceRecordSchema);
  fs.writeFileSync(
    path.join(PUBLIC_API_DIR, "schema.json"),
    JSON.stringify(jsonSchema, null, 2),
    "utf8"
  );

  const grades = summary.gradeDistribution;
  console.log(`✅ Compiled ${entries.length} services into:`);
  console.log("   - src/generated/compiled-index.json");
  console.log("   - public/api/v1/index.json");
  console.log("   - public/api/v1/index.csv");
  console.log("   - public/api/v1/schema.json");
  console.log(
    `   Summary: Median ${summary.medianScore} (${summary.medianGrade}) | Mean ${summary.meanScore} | Grades A:${grades.A} B:${grades.B} C:${grades.C} D:${grades.D} F:${grades.F}`
  );
}

main();
