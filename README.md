# OpenTakeout — US Data Portability Index

A *Consumer Reports*-style public ratings index evaluating the real-world CCPA/CPRA data export ("takeout") experience across the **Top 200 consumer apps and websites in the United States**.

- **Deterministic Grading (`A`–`F` + `0–100`):** Raw JSON records in `data/services/*.json` never store hand-assigned grades. Every letter grade, 5-step Consumer Reports rating circle, hard-cap override, and *"Path to an A"* vendor engineering checklist is computed at build time by a pure, unit-tested TypeScript engine (`src/engine/scorer.ts`).
- **Actionable Utility:** Direct takeout portal deep links, post-login navigation paths, file format inventories, and dark-pattern warnings (`CONFIRMATION_EMAIL_TRAP`, `PDF_FLAT_DUMP`, `CA_RESIDENTS_ONLY`, `GOV_ID_REQUIRED`, etc.).
- **Open Dataset Dogfooding:** Every build compiles machine-readable exports at `/api/v1/index.json`, `/api/v1/index.csv`, and `/api/v1/schema.json` (CC-BY-4.0).
- **Phase 2 Ready (Crowdsourced Ratings):** Clean repository interfaces (`src/lib/repository.ts`), Supabase PostgreSQL migration (`supabase/migrations/001_user_reports.sql`), SLA drift calculator (`src/schema/report.ts`), and feature-flagged UI drawer (`NEXT_PUBLIC_ENABLE_USER_REPORTS=false` by default).

## Quick Start

```bash
npm install
npm run validate:data   # Validate all 200 JSON records, unique slugs/domains, and vertical counts
npm run compile:index   # Compile src/generated/compiled-index.json + public/api/v1/index.{json,csv}
npm test                # Run Vitest unit tests (scoring, hard caps, remediations, CSV, SLA drift)
npm run dev             # Launch local dev server
```

## Verification & Utility Commands

| Command | Description |
| :--- | :--- |
| `npm run validate:data` | Validates all 200 files in `data/services/` against `ServiceRecordSchema`, taxonomy counts, and honesty rules |
| `npm run compile:index` | Runs deterministic scoring engine and emits compiled index JSON, CSV, and JSON Schema |
| `npm run audit:status` | Prints deep-audit completion progress toward 200/200 by vertical |
| `npm test` | Runs Vitest suite |
| `npm run lint` | Runs `tsc --noEmit` and ESLint |
| `npm run build` | Validates, compiles index, and builds the static Next.js production site + OG routes |

## Deploying on Vercel (Backed by GitHub)

1. Push this repository to GitHub (CI automatically runs `.github/workflows/ci.yml` on every push and PR).
2. Import the GitHub repository in **Vercel** (`Framework Preset: Next.js`).
3. Configure optional environment variables (see `.env.example`):
   - `NEXT_PUBLIC_SITE_URL` — Your production domain (e.g. `https://opentakeout.org`)
   - `NEXT_PUBLIC_GITHUB_REPO_URL` — Your GitHub repository URL (powers *"Suggest Policy Update (GitHub PR)"* links)
   - `NEXT_PUBLIC_ENABLE_USER_REPORTS=false` — Keep `false` for Phase 1 static mode.
4. `vercel.json` automatically configures CORS and edge caching headers for `/api/v1/*` and `/api/og/*`.

## Enabling Phase 2 Crowdsourced User Ratings

When ready to allow consumers to contribute wait-time reports and zero-PII client-side ZIP manifest verifications:

1. Create a Supabase project and apply `supabase/migrations/001_user_reports.sql`.
2. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and set `NEXT_PUBLIC_ENABLE_USER_REPORTS=true` in Vercel Environment Variables.
3. Pair inserts with bot protection / rate limiting (e.g., Cloudflare Turnstile or a Next.js Route Handler) before opening to public traffic.

## License

- **Code & Scoring Engine:** [MIT License](./LICENSE)
- **Open Benchmark Dataset (`data/`, `/api/v1/index.{json,csv}`):** CC-BY-4.0
