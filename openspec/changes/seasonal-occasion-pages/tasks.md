# Tasks: seasonal-occasion-pages

## 1. Phase 1 — data and domain

- [ ] 1.1 Add `seasonalOccasions` table (design D1) + next free migration; `D1SeasonalOccasionRepository` (persistence-boundary vocabulary + locale validation, published-next read, ops CRUD); seed 2026–2027 DRAFT rows for all slugs in `packages/data-platform/src/seed/`. Verify: repository tests. <!-- agent: platform-engineer.build, depends_on: [], touches: [packages/data-platform/src/d1/schema.ts, packages/data-platform/src/d1/migrations/**, packages/data-platform/src/repositories/d1/seasonal-occasion.repository.ts, packages/data-platform/src/repositories/d1/__tests__/seasonal-occasion.repository.test.ts, packages/data-platform/src/seed/**] -->
- [ ] 1.2 Add `pikkujoulut | joulu | uusivuosi` to `EVENT_CALC_EVENT_PROFILES` and `SEASONAL_CONSUMPTION_NORM_EVENT_PROFILES`; seed PENDING_CONFIRMATION norm rows with citations (design D6); event templates for the three occasions in the event page. Verify: eventcalc tests incl. NO_PUBLISHED_NORMS for the new profiles. <!-- agent: platform-engineer.build, depends_on: [], touches: [packages/core-domain/src/eventcalc/eventcalc.types.ts, packages/data-platform/src/seed/**, apps/frontend/src/app/[locale]/event/**] -->

## 2. Phase 1 — API

- [ ] 2.1 Public `GET /api/v1/occasions` and `/api/v1/occasions/:slug` plus ops CRUD/publish routes (audited, ops guard) in `apps/api-worker/src/routes/occasions.routes.ts`; guards coverage. Verify: route tests. <!-- agent: platform-engineer.build, depends_on: [1.1], touches: [apps/api-worker/src/routes/occasions.routes.ts, apps/api-worker/src/routes/__tests__/occasions.routes.test.ts, apps/api-worker/src/routes/ops.routes.ts, apps/api-worker/src/index.ts] -->

## 3. Phase 1 — frontend

- [ ] 3.1 Occasion page `app/[locale]/occasions/[slug]/page.tsx` (design D2 sections, independent degradation, `generateStaticParams` over the vocabulary) and hub `app/[locale]/occasions/page.tsx`; localized paths `/juhlat`, `/juhlat/[slug]`; sitemap pages tree. Verify: page tests per spec scenarios. <!-- agent: platform-engineer.build, depends_on: [2.1], touches: [apps/frontend/src/app/[locale]/occasions/**, apps/frontend/src/lib/i18n/localized-paths.ts, apps/frontend/src/lib/i18n/route-namespaces.ts, apps/frontend/src/app/sitemaps/**] -->
- [ ] 3.2 Homepage `OccasionStrip` (design D3) mounted in `app/[locale]/page.tsx`. Verify: tests for none / upcoming / ongoing. <!-- agent: platform-engineer.build, depends_on: [2.1], touches: [apps/frontend/src/app/[locale]/components/OccasionStrip.tsx, apps/frontend/src/app/[locale]/components/OccasionStrip.test.tsx, apps/frontend/src/app/[locale]/page.tsx] -->
- [ ] 3.3 Ops console page `ops/occasions` (list, edit, publish). Verify: page tests. <!-- agent: platform-engineer.build, depends_on: [2.1], touches: [apps/frontend/src/app/[locale]/ops/occasions/**, apps/frontend/src/app/[locale]/ops/page.tsx] -->
- [ ] 3.4 i18n `Occasions` namespace FI/EN (native register, glossary), content lint clean. Verify: parity + lint. <!-- agent: platform-engineer.fast, depends_on: [3.1, 3.2, 3.3], touches: [apps/frontend/src/messages/fi.json, apps/frontend/src/messages/en.json, docs/fi-copy-glossary.md] -->
- [ ] 3.5 Phase 1 verification: full checks; staging review of the pikkujoulut/joulu/uusivuosi pages; operator publishes 2026 rows. <!-- agent: platform-engineer.fast, depends_on: [1.2, 3.4], touches: [] -->

## 4. Phase 2 — delivery terms and order-by dates

- [ ] 4.1 Pure `packages/core-domain/src/businessdays/` (`lastOrderDay`, design D5) with tests over weekends, FI/EE holidays, and year boundaries. <!-- agent: platform-engineer.build, depends_on: [], touches: [packages/core-domain/src/businessdays/**, packages/core-domain/src/index.ts] -->
- [ ] 4.2 Tables `merchant_delivery_terms` (append-only) and `public_holidays` (versioned, cited) + migration + repositories; seed FI/EE 2026–2027 holidays with official sources. Verify: repository tests. <!-- agent: platform-engineer.build, depends_on: [1.1], touches: [packages/data-platform/src/d1/schema.ts, packages/data-platform/src/d1/migrations/**, packages/data-platform/src/repositories/d1/merchant-delivery-terms.repository.ts, packages/data-platform/src/repositories/d1/public-holiday.repository.ts, packages/data-platform/src/seed/**] -->
- [ ] 4.3 Ops entry + confirm actions for delivery terms (audited) and `GET /api/v1/occasions/:slug/order-by` computing per-merchant dates from confirmed rows only. Verify: route tests incl. unconfirmed-absent. <!-- agent: platform-engineer.build, depends_on: [4.1, 4.2, 2.1], touches: [apps/api-worker/src/routes/occasions.routes.ts, apps/api-worker/src/routes/ops.routes.ts, apps/api-worker/src/routes/__tests__/occasions.routes.test.ts] -->
- [ ] 4.4 Order-by section on the occasion page with the merchant-statement disclaimer and an ops form page `ops/delivery-terms`. Verify: page tests. <!-- agent: platform-engineer.build, depends_on: [4.3, 3.1], touches: [apps/frontend/src/app/[locale]/occasions/[slug]/**, apps/frontend/src/app/[locale]/ops/delivery-terms/**, apps/frontend/src/messages/fi.json, apps/frontend/src/messages/en.json] -->

## 5. Docs

- [ ] 5.1 Update `ARCHITECTURE.md`, README routes, `docs/curation-criteria.md` (delivery-terms sourcing rules). <!-- agent: platform-engineer.fast, depends_on: [3.5, 4.4], touches: [ARCHITECTURE.md, README.md, docs/curation-criteria.md] -->
