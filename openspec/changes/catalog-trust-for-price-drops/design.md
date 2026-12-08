# Design: catalog-trust-for-price-drops

## Context

- Volume parsing lives per adapter (`alks.parser.ts:159`,
  `kuhns.parser.ts:193`, `bottleofitaly.parser.ts:208` tag variant,
  `name-quality.ts:66` detection). Guardrail: unit volume is canonical
  litres, `0 < unit_volume < 100`; unparseable stays ESTIMATED.
- `match_review` (migration 0026, `match-review.repository.ts`) is the
  proven review-queue shape: pair-unique enqueue, PENDING refresh, frozen
  context, immutable decisions, audited ops decide action.
- `PRODUCT_LISTING_UNIVERSE_SQL` is the single listing predicate;
  `review_hold_reason` is the hold mechanism ("hold for review, never
  delete").
- Daily product-wide summaries (`price_history_summaries`, merchant NULL,
  granularity daily) are the series every insight surface reads.

## Decisions

### D1. Spaced decimals are normalized only when unambiguous

`"0. 7 l"`, `"0 ,75 l"`: a single digit `0` followed by a separator and
whitespace before digits is collapsed to `0.7`. Any other spaced form
(`"1 5 l"`) is not guessed: volume capture yields null and the row stays
ESTIMATED with the existing zero-volume path. One shared helper
`normalizeSpacedDecimal()` in `packages/data-acquisition/src/adapters/
volume-text.ts` is used by every adapter that has its own pattern, so
the adapters cannot drift.

### D2. Sweep is dry-run-first and audited

`scripts/spaced-volume-audit.ts` follows `scripts/nonalcoholic-catalog-
audit.ts`: dry run prints candidate rows (id, name, stored litres,
reparsed litres); `--apply` writes corrected `unit_volume` plus an
`audit_events` row per product. Never a migration.

### D3. Merge proposals: scored, thresholded, review-only

Score inputs: brand equality (required), normalized name token Jaccard
(after merchant-annotation stripping, which already exists), volume equal
within 1 ml, ABV equal within 0.1 pp, same canonical category (required).
Propose when Jaccard ≥ 0.8 and volume/ABV equal. Scoring is a pure
function in `packages/core-domain/src/catalog-trust/merge-score.ts`.
EAN-equal products never reach the queue (upsertByEan already unifies
them). The proposal runs in the ingestion workflow's normalization stage
for newly created products only, bounded by a brand+category index
lookup — no full-catalog pairwise scan on the request path. A one-time
backfill proposes pairs across the existing catalog via a chunked script.

### D4. Merge action semantics

`POST /api/v1/ops/catalog/merge-review/:id/decide {decision: MERGE|REJECT,
canonicalId}`, bearer fail-closed, audited. MERGE, in one D1 batch:
- `retail_offers.product_id` duplicate → canonical,
- `account_favorites` and `price_alerts` re-pointed (UNIQUE conflict →
  keep canonical row, drop duplicate's row),
- duplicate `product_master.review_hold_reason = 'merged_duplicate'`,
  `merged_into_id = canonical` (new nullable column).
Summaries stay as recorded; the aggregation pass produces the canonical
product's future buckets from the re-pointed offers. The product route
answers 301 to the canonical slug when `merged_into_id` is set (FI and EN
trees, `/tuotteet/[id]` included).

### D5. Price-step anomaly classifier

Pure `classifyPriceStep({prevCloseCents, closeCents, prevUnitVolume,
unitVolume})` → `NORMAL | SUSPECT` with a closed reason set
`LARGE_SINGLE_STEP | VOLUME_CHANGED`. Threshold 6000 bp (60 %) is a named
constant. The classifier never changes stored data; consumers decide.
An ops read `GET /api/v1/ops/catalog/suspect-steps?asOf=` lists the
latest day's suspect steps (computed by daily-price-drops' pass; this
change ships the classifier + the ops page shell reading that change's
HELD rows once present).

## Risks

- Merge mistakes are costly: mitigated by review-only, frozen context,
  audit trail, and an UNMERGE action is explicitly NOT provided — a wrong
  merge is corrected by a new reviewed split script (documented in the
  runbook). Flagged so the operator reviews conservatively.
- Re-pointing alerts changes what a user watches: the canonical product
  is by definition the same physical product, so the user intent is kept.
