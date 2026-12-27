# Contributing to OpenTakeout (US Data Portability Index)

OpenTakeout is MIT-licensed and Git-backed so anyone—consumers, researchers, privacy engineers, or company teams—can submit verified updates to our Top 200 service audits.

## Core Principles

1. **Deterministic Scoring Only:** Never edit grades or point totals manually. Edit structured facts in `data/services/<slug>.json`, and the scoring engine (`src/engine/scorer.ts`) recomputes grades deterministically.
2. **Zero Fabricated Policy Claims:** Only add `example_filenames`, exact confirmation email windows, or hands-on wait times when verified directly or cited in official primary documentation.
3. **Always Cite Primary Sources:** Every update must include working source URLs under `audit_metadata.sources` and update `audit_metadata.last_verified_date`.

## Submitting a Deep Audit or Policy Correction

1. Fork this repository and create a branch (`git checkout -b audit/<slug>`).
2. Edit `data/services/<slug>.json` (for example, upgrading `verification_level` from `pending_deep_audit` to `hands_on_tested` after downloading your own takeout ZIP).
3. If the update changes a service's letter grade, append an entry to `data/changelog.json`.
4. Run the verification commands locally:

```bash
npm run validate:data
npm run compile:index
npm test
npm run lint
```

5. Check overall deep-audit progress with:

```bash
npm run audit:status
```

6. Open a Pull Request—GitHub Actions will automatically validate the Zod schema, scoring tests, and full Vercel/Next.js static build.
