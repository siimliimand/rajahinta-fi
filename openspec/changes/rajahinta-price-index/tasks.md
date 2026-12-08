# Tasks: rajahinta-price-index

## 1. Domain and data

- [ ] 1.1 Pure `packages/core-domain/src/priceindex/` (design D2/D3: median convention, floor, matched-cohort change with closed reason union) with exhaustive tests. Verify: `pnpm vitest run packages/core-domain/src/priceindex`. <!-- agent: platform-engineer.build, depends_on: [], touches: [packages/core-domain/src/priceindex/**, packages/core-domain/src/index.ts] -->
- [ ] 1.2 `priceIndexWeekly` table + next free migration; repository (basis-day snapshot reads by category, upsert, history read). Verify: repository tests. <!-- agent: platform-engineer.build, depends_on: [], touches: [packages/data-platform/src/d1/schema.ts, packages/data-platform/src/d1/migrations/**, packages/data-platform/src/repositories/d1/price-index.repository.ts, packages/data-platform/src/repositories/d1/__tests__/price-index.repository.test.ts] -->

## 2. Cron, backfill, API

- [ ] 2.1 Cron `apps/api-worker/src/cron/price-index.ts` on new `0 3 * * 1` pattern (router + wrangler triggers + comment), plus `scripts/price-index-backfill.ts` (dry-run-first). Verify: cron tests (idempotent, completed-week only). <!-- agent: platform-engineer.build, depends_on: [1.1, 1.2], touches: [apps/api-worker/src/cron/price-index.ts, apps/api-worker/src/cron/router.ts, apps/api-worker/src/cron/__tests__/price-index.test.ts, apps/api-worker/wrangler.jsonc, scripts/price-index-backfill.ts] -->
- [ ] 2.2 Routes `GET /api/v1/price-index` and `/api/v1/price-index.csv` (`price-index.routes.ts`), registration, guards coverage, display-only compliance test. Verify: route + compliance tests. <!-- agent: platform-engineer.build, depends_on: [1.2], touches: [apps/api-worker/src/routes/price-index.routes.ts, apps/api-worker/src/routes/__tests__/price-index.routes.test.ts, apps/api-worker/src/index.ts] -->

## 3. Frontend

- [ ] 3.1 Page `app/[locale]/price-index/page.tsx` (headline, table, chart via existing chart component, transport-reliability share, methodology, citation), localized path `/hintaindeksi`, sitemap, footer link; homepage index line. Verify: page tests. <!-- agent: platform-engineer.build, depends_on: [2.2], touches: [apps/frontend/src/app/[locale]/price-index/**, apps/frontend/src/lib/i18n/localized-paths.ts, apps/frontend/src/lib/i18n/route-namespaces.ts, apps/frontend/src/app/sitemaps/**, apps/frontend/src/app/[locale]/page.tsx, apps/frontend/src/app/[locale]/components/SiteFooter.tsx, apps/frontend/src/lib/server-api.ts, apps/frontend/src/lib/types.ts] -->
- [ ] 3.2 i18n `PriceIndex` namespace FI/EN, glossary "Rajahinta-indeksi", lint clean. <!-- agent: platform-engineer.fast, depends_on: [3.1], touches: [apps/frontend/src/messages/fi.json, apps/frontend/src/messages/en.json, docs/fi-copy-glossary.md] -->

## 4. Docs and verification

- [ ] 4.1 Methodology doc `docs/price-index-methodology.md`, `ARCHITECTURE.md`, README. <!-- agent: platform-engineer.fast, depends_on: [2.1, 3.1], touches: [docs/price-index-methodology.md, ARCHITECTURE.md, README.md] -->
- [ ] 4.2 Full checks; staging backfill dry run then apply; review the last 8 weeks' figures with the owner before production publication. <!-- agent: platform-engineer.fast, depends_on: [3.2, 4.1], touches: [] -->
