# OpenTakeout — US Data Portability Index

*Made by [Intus Labs](https://intuslabs.com).*

An independent, fact-based public ratings index evaluating the real-world CCPA/CPRA data export ("takeout") experience across the **everyday apps and services used by 95% of the US population** (living index, beyond 200 audited products).

- **Deterministic Grading (`A`–`F` + `0–100`):** Raw JSON records in `data/services/*.json` never store hand-assigned grades. Every letter grade, 5-step rating circle, hard-cap override, and *"Path to an A"* vendor engineering checklist is computed at build time by a pure, unit-tested TypeScript engine (`src/engine/scorer.ts`).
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

## Auto-Deploying on Vercel (Backed by GitHub)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fmathewar%2Fopentakeout&project-name=opentakeout&repository-name=opentakeout&env=NEXT_PUBLIC_SITE_URL,NEXT_PUBLIC_GITHUB_REPO_URL,NEXT_PUBLIC_ENABLE_USER_REPORTS&envDefaults=%7B%22NEXT_PUBLIC_GITHUB_REPO_URL%22%3A%22https%3A%2F%2Fgithub.com%2Fmathewar%2Fopentakeout%22%2C%22NEXT_PUBLIC_ENABLE_USER_REPORTS%22%3A%22false%22%7D)

For automatic continuous deployment directly from `mathewar/opentakeout`:

1. Visit **[vercel.com/new](https://vercel.com/new)** and connect your GitHub account.
2. Click **Import** next to **`mathewar/opentakeout`** (`Framework Preset: Next.js` and `vercel.json` are detected automatically; `npm run build` automatically runs `prebuild` → `validate:data` + `compile:index` before `next build`).
3. Configure optional environment variables (see `.env.example`):
   - `NEXT_PUBLIC_SITE_URL` — Your production domain (e.g. `https://opentakeout.vercel.app` or `https://opentakeout.org`)
   - `NEXT_PUBLIC_GITHUB_REPO_URL` — `https://github.com/mathewar/opentakeout` (powers *"Suggest Policy Update (GitHub PR)"* links)
   - `NEXT_PUBLIC_ENABLE_USER_REPORTS=false` — Keep `false` for Phase 1 static mode.
4. Click **Deploy**. Going forward, every push/merge to `main` auto-deploys to **Production**, and every Pull Request receives a live **Preview Deployment** alongside GitHub Actions CI (`.github/workflows/ci.yml`).
5. `vercel.json` automatically configures `npm ci`, CORS, and edge caching headers for `/api/v1/*` and `/api/og/*`.

## Enabling Phase 2 Crowdsourced User Ratings

When ready to allow consumers to contribute wait-time reports and zero-PII client-side ZIP manifest verifications:

1. Create a Supabase project and apply `supabase/migrations/001_user_reports.sql`.
2. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and set `NEXT_PUBLIC_ENABLE_USER_REPORTS=true` in Vercel Environment Variables.
3. Pair inserts with bot protection / rate limiting (e.g., Cloudflare Turnstile or a Next.js Route Handler) before opening to public traffic.

## License

- **Code & Scoring Engine:** [MIT License](./LICENSE)
- **Open Benchmark Dataset (`data/`, `/api/v1/index.{json,csv}`):** CC-BY-4.0
