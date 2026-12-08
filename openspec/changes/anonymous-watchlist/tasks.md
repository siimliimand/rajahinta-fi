# Tasks: anonymous-watchlist

## 1. API

- [ ] 1.1 Add `GET /api/v1/products/prices` (design D2) in `apps/api-worker/src/routes/product-prices.routes.ts` reusing `current-best-price.ts` and the summaries repository in one D1 batch; register in `index.ts`; guards coverage; tests for mixed/unknown/held ids, 51-id 400, age gate. Verify: route tests green. <!-- agent: platform-engineer.build, depends_on: [], touches: [apps/api-worker/src/routes/product-prices.routes.ts, apps/api-worker/src/routes/__tests__/product-prices.routes.test.ts, apps/api-worker/src/index.ts] -->

## 2. Frontend foundations

- [ ] 2.1 Create `apps/frontend/src/lib/watchlist/storage.ts` + `useWatchlist.ts` (design D1: versioned key, cap 50, corrupt-discard, guarded access, `storage` event sync) and a test asserting `lib/telemetry/**` never imports `lib/watchlist/**`. Verify: `pnpm vitest run apps/frontend/src/lib/watchlist` green. <!-- agent: platform-engineer.build, depends_on: [], touches: [apps/frontend/src/lib/watchlist/**] -->
- [ ] 2.2 Add batch-price types + browser-safe client in `lib/types.ts` / `lib/api.ts`. Verify: typecheck. <!-- agent: platform-engineer.build, depends_on: [1.1], touches: [apps/frontend/src/lib/types.ts, apps/frontend/src/lib/api.ts] -->

## 3. UI

- [ ] 3.1 Change `ProductFavoriteAction` signed-out path per design D4 and the MODIFIED spec (local add + inline confirmation + "Tallenna tilille" → LoginModal); update its tests (all four scenarios). Verify: `pnpm vitest run apps/frontend/src/app/[locale]/products/[id]/components/ProductFavoriteAction.test.tsx` green. <!-- agent: platform-engineer.build, depends_on: [2.1], touches: [apps/frontend/src/app/[locale]/products/[id]/components/ProductFavoriteAction.tsx, apps/frontend/src/app/[locale]/products/[id]/components/ProductFavoriteAction.test.tsx] -->
- [ ] 3.2 Watchlist page `app/[locale]/watchlist/page.tsx` (+ layout) with localized path `/seuratut`, route namespaces, `noindex` metadata (personal, client-rendered), since-last-visit update rule (design D3). Verify: page tests for rows, no-price state, remove, clear, seen update. <!-- agent: platform-engineer.build, depends_on: [2.1, 2.2], touches: [apps/frontend/src/app/[locale]/watchlist/**, apps/frontend/src/lib/i18n/localized-paths.ts, apps/frontend/src/lib/i18n/route-namespaces.ts] -->
- [ ] 3.3 Homepage `WatchlistStrip` client component (renders nothing when empty; dismiss updates seen values) mounted in `app/[locale]/page.tsx`. Verify: component tests incl. "homepage visit does not reset". <!-- agent: platform-engineer.build, depends_on: [2.1, 2.2], touches: [apps/frontend/src/app/[locale]/components/WatchlistStrip.tsx, apps/frontend/src/app/[locale]/components/WatchlistStrip.test.tsx, apps/frontend/src/app/[locale]/page.tsx] -->
- [ ] 3.4 Import banner on `/account/favorites` (design D4: sequential POST, 409 = imported, stop at 400 cap). Verify: favorites page tests. <!-- agent: platform-engineer.build, depends_on: [2.1], touches: [apps/frontend/src/app/[locale]/account/favorites/page.tsx, apps/frontend/src/app/[locale]/account/favorites/*.test.tsx] -->
- [ ] 3.5 Header link "Seuratut" with entry count badge (client island) in `SiteHeader.tsx`; watch control on price-drop rows if `PriceDropsSection`/feed page exist. <!-- agent: platform-engineer.build, depends_on: [2.1], touches: [apps/frontend/src/app/[locale]/components/SiteHeader.tsx] -->

## 4. Copy, docs, verification

- [ ] 4.1 i18n `Watchlist` namespace FI/EN, update `SiteFooter.privacyAnalytics`-adjacent copy with a watchlist storage sentence, glossary entry "seuratut tuotteet". Verify: parity + content lint. <!-- agent: platform-engineer.fast, depends_on: [3.1, 3.2, 3.3, 3.4], touches: [apps/frontend/src/messages/fi.json, apps/frontend/src/messages/en.json, docs/fi-copy-glossary.md] -->
- [ ] 4.2 Update `ARCHITECTURE.md` and `ob-guardrails-project` favorites line (signed-out tap now local) plus README routes. <!-- agent: platform-engineer.fast, depends_on: [3.1], touches: [ARCHITECTURE.md, README.md, .agents/skills/ob-guardrails-project/SKILL.md] -->
- [ ] 4.3 Full lint/typecheck/unit/e2e run; add a browser e2e: add → reload → strip shows cheaper count with a mocked price change. <!-- agent: platform-engineer.fast, depends_on: [3.5, 4.1, 4.2], touches: [tests/e2e/**] -->
