# Tasks: catalog-trust-for-price-drops

## 1. Volume parsing

- [ ] 1.1 Add `normalizeSpacedDecimal()` in `packages/data-acquisition/src/adapters/volume-text.ts` per design D1 and use it in `alks.parser.ts` and `kuhns.parser.ts` (and any other adapter with its own `VOLUME_PATTERN`; grep before editing); parser tests for "0. 7 l", "0 ,75 l", "1 5 l" (no capture) and unchanged existing fixtures. Verify: `pnpm vitest run packages/data-acquisition` green. <!-- agent: platform-engineer.build, depends_on: [], touches: [packages/data-acquisition/src/adapters/volume-text.ts, packages/data-acquisition/src/adapters/alks.parser.ts, packages/data-acquisition/src/adapters/kuhns.parser.ts, packages/data-acquisition/src/__tests__/**] -->
- [ ] 1.2 Add `scripts/spaced-volume-audit.ts` (dry-run default, `--apply` writes corrected `unit_volume` + one `audit_events` row per product) modelled on `scripts/nonalcoholic-catalog-audit.ts`; unit test the candidate selection. Verify: dry run against local D1 lists the two known "0. 7 l" rows. <!-- agent: platform-engineer.build, depends_on: [1.1], touches: [scripts/spaced-volume-audit.ts, scripts/__tests__/spaced-volume-audit.test.ts] -->

## 2. Pure domain

- [ ] 2.1 Create `packages/core-domain/src/catalog-trust/` with `merge-score.ts` (design D3 scoring, named threshold constants) and `price-step.ts` (`classifyPriceStep`, design D5, closed reason union) plus barrel export; exhaustive unit tests incl. threshold edges (5999/6000 bp) and volume-change path. Verify: `pnpm vitest run packages/core-domain/src/catalog-trust` green. <!-- agent: platform-engineer.build, depends_on: [], touches: [packages/core-domain/src/catalog-trust/**, packages/core-domain/src/index.ts] -->

## 3. Data layer

- [ ] 3.1 Add `productMergeReview` table (pair-unique on ordered (low_id, high_id), PENDING|MERGED|REJECTED CHECK, frozen context columns, decided_at) and nullable `product_master.merged_into_id` to `packages/data-platform/src/d1/schema.ts` with the next free migration number; extend the `review_hold_reason` vocabulary with `merged_duplicate`. Verify: migration applies on local D1; schema tests green. <!-- agent: platform-engineer.build, depends_on: [], touches: [packages/data-platform/src/d1/schema.ts, packages/data-platform/src/d1/migrations/**] -->
- [ ] 3.2 Implement `D1ProductMergeReviewRepository` mirroring `match-review.repository.ts` invariants (idempotent enqueue, PENDING refresh, immutable decisions) and a `mergeProducts(duplicateId, canonicalId)` D1-batch method per design D4 (offers, favorites, alerts re-point with conflict resolution, hold + merged_into_id). Tests cover conflicts and atomicity. Verify: `pnpm vitest run packages/data-platform/src/repositories/d1/__tests__/product-merge-review*` green. <!-- agent: platform-engineer.build, depends_on: [3.1, 2.1], touches: [packages/data-platform/src/repositories/d1/product-merge-review.repository.ts, packages/data-platform/src/repositories/d1/__tests__/product-merge-review.repository.test.ts, packages/data-platform/src/index.ts] -->

## 4. Ingestion and ops API

- [ ] 4.1 Hook merge proposal into the ingestion workflow's normalization stage for newly created products only (brand+category bounded lookup, design D3); add `scripts/merge-proposal-backfill.ts` (chunked, dry-run-first). Verify: workflow tests show a proposal row for a seeded near-duplicate and none for an EAN-equal pair. <!-- agent: platform-engineer.build, depends_on: [3.2], touches: [apps/api-worker/src/workflows/**, scripts/merge-proposal-backfill.ts] -->
- [ ] 4.2 Add ops routes in `apps/api-worker/src/routes/ops.routes.ts`: list PENDING merge reviews, decide (MERGE|REJECT, audited, bearer fail-closed), and `GET /api/v1/ops/catalog/suspect-steps`; update the guards route-coverage enumeration. Verify: ops route tests incl. 401 path green. <!-- agent: platform-engineer.build, depends_on: [3.2], touches: [apps/api-worker/src/routes/ops.routes.ts, apps/api-worker/src/routes/__tests__/ops*.test.ts] -->

## 5. Frontend

- [ ] 5.1 Ops console page `apps/frontend/src/app/[locale]/ops/merge-review/page.tsx` (side-by-side frozen context, MERGE choosing canonical, REJECT) and nav entry, following `ops/name-quality`. Verify: page tests green. <!-- agent: platform-engineer.build, depends_on: [4.2], touches: [apps/frontend/src/app/[locale]/ops/merge-review/**, apps/frontend/src/app/[locale]/ops/page.tsx] -->
- [ ] 5.2 Product pages (`products/[id]` and `tuotteet/[id]`) answer 301 to the canonical page when the product detail carries `mergedIntoId`; expose `mergedIntoId` on the product detail payload at day-precision-safe shape. Verify: route tests for both trees. <!-- agent: platform-engineer.build, depends_on: [3.1], touches: [apps/frontend/src/app/[locale]/products/[id]/page.tsx, apps/frontend/src/app/tuotteet/[id]/page.tsx, apps/api-worker/src/routes/search.routes.ts] -->

## 6. Docs and verification

- [ ] 6.1 Update `ARCHITECTURE.md` (table list, catalog-trust module), `docs/ingestion-runbook.md` (merge review + split procedure), and mark items 1 and 7 resolved in `docs/next-improvements.md`. <!-- agent: platform-engineer.fast, depends_on: [4.1, 4.2], touches: [ARCHITECTURE.md, docs/ingestion-runbook.md, docs/next-improvements.md] -->
- [ ] 6.2 Run lint, typecheck, unit + D1 suites; run both scripts in dry-run against staging and record counts in the change folder. <!-- agent: platform-engineer.fast, depends_on: [1.2, 4.1, 5.1, 5.2, 6.1], touches: [] -->
