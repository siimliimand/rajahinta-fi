# Proposal: catalog-trust-for-price-drops

## Why

The retention roadmap (daily price drops, watchlist, weekly email, price
index) turns stored prices into things people return for. That only works
if a "price drop" is a real drop. Three known catalog defects from
`docs/next-improvements.md` would surface as false drops or split histories
the moment change-over-time becomes a public surface:

1. **Spaced-decimal volume parsing.** `VOLUME_PATTERN` in
   `alks.parser.ts` and `kuhns.parser.ts`
   (`/(\d+(?:[.,]\d+)?)\s*(ml|cl|l)(?![a-z])/`) reads "0. 7 l" as 7.0 l.
   Still open on `master` (verified 2026-12-07).
2. **Foreign-to-foreign duplicates.** The same bottle from two feeds
   without EAN becomes two `product_master` rows (Corona/Saku residue).
   The existing `match_review` queue only pairs foreign products with Alko
   references; there is no review path for foreign↔foreign duplicates, so
   the product-normalization requirement "Cross-merchant deduplication" is
   unmet for EAN-less feeds. A duplicate splits price history, so one row
   can show a "drop" that is just the other merchant's price.
3. **No price-step anomaly signal.** A feed glitch (missing digit, pack
   price vs unit price) becomes a one-day 70 % "drop". Nothing flags it.

Offer VERIFIED is operator-only, so almost every live offer is ESTIMATED by
design. "Show only VERIFIED drops" (the first analysis) is not viable; the
trust has to come from data hygiene and an anomaly guard instead.

## What Changes

- **Parser fix + re-sweep**: spaced decimals ("0. 7 l", "0 ,7 l") are
  normalized or rejected (row stays ESTIMATED) in every adapter sharing the
  pattern; a dry-run-first audited sweep script corrects affected rows.
- **Duplicate-merge review queue** (`product_merge_review` table, mirroring
  `match_review` invariants: pair-unique idempotent enqueue, frozen review
  context, decision immutability). Ingestion proposes pairs scored on
  brand + normalized name tokens + volume + ABV; EAN equality is
  authoritative and never needs review. **Never auto-merges.**
- **Audited operator merge action**: re-points the duplicate's retail
  offers, favorites, and alerts to the canonical product, holds the
  duplicate out of the listing universe (`review_hold_reason =
  'merged_duplicate'`), and 301-redirects its product page to the
  canonical page. Historical summaries are not rewritten.
- **Price-step anomaly classifier** (pure core-domain): classifies a
  product's day-over-day product-wide close change; a drop of ≥ 60 % in one
  step, or a step that coincides with a unit-volume change, is `SUSPECT`.
  Consumers (daily-price-drops) hold SUSPECT steps from public surfaces;
  an ops list shows them.

## Capabilities

### New Capabilities

- `catalog-trust`: spaced-decimal volume handling, foreign↔foreign
  duplicate-merge review with an audited merge action, and the price-step
  anomaly classification consumed by change-over-time surfaces.

### Modified Capabilities

(none — product-normalization's "Cross-merchant deduplication" and
"Deterministic and fuzzy matching" requirements are fulfilled, not changed)

## Non-goals

- A maintained carrier-rate source (next-improvements #8, transport
  UNAVAILABLE). That is an owner data-source decision, not code; the drops
  feed is shelf-price based and states transport separately.
- Automatic merging at any score.
- Rewriting historical price summaries of merged duplicates.
- Seller-country correction for kippis (next-improvements #5).

## Impact

- `packages/data-acquisition` parsers + tests, new sweep script.
- `packages/data-platform`: new table + migration, repository.
- `packages/core-domain`: new `catalog-trust` module (pure).
- `apps/api-worker`: ingestion proposal hook, ops routes for the queue,
  merge action, suspect list.
- `apps/frontend`: ops console page; product route 301 for merged rows.
- Blocks: `daily-price-drops` (consumes the anomaly classifier),
  `rajahinta-price-index` (duplicate-free cohorts).
