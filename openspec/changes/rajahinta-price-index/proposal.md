# Proposal: rajahinta-price-index

## Why

A single weekly number is something people check, quote, and share:
"Rajahinta-indeksi: ulkomailta tilattu olut maksoi tällä viikolla
mediaanina 24 % vähemmän kuin Alkossa" (beer ordered from abroad cost a
median 24 % less than at Alko this week). It gives regular visitors a
weekly reason to look, gives journalists and forums a citable figure
(acquisition), and turns the daily savings snapshots, which today exist
only as per-product rows, the top-N list, and a point-in-time market
overview, into a time series.

The data exists: `savings_snapshots` stores per product per day the landed
total, the Alko reference, and `gap_basis_points`, already restricted to
the shared listing universe.

## What Changes

- **Weekly materialization** `price_index_weekly`: for each ISO week and
  each category (plus `all`), the median `gap_basis_points` over the
  week's last snapshot day, the product count, and the matched-cohort
  week-over-week change (computed only over products present in both
  weeks, reported only when the cohort holds ≥ 80 % of the current week's
  products).
- **Count floor**: cells under 10 products are count-only (no median), the
  same floor rule as the accuracy breakdowns.
- **Public read** `GET /api/v1/price-index` (latest + history ≤ 104
  weeks) and a stable CSV (`/api/v1/price-index.csv`) for journalists.
- **Page `/hintaindeksi`** (EN `/en/price-index`): headline, per-category
  table, history chart (the existing neutral chart component), a
  methodology section (composition, median, cohort rule, floor, landed
  total includes estimated transport), a citation line, and a "previous
  weeks" archive.
- **Homepage**: one index line linking to the page; weekly email includes
  the headline (weekly-price-email consumes it).

## Capabilities

### New Capabilities

- `price-index`: weekly median landed-cost gap index with cohort change,
  floor, public read/CSV, and the index page.

### Modified Capabilities

(none)

## Non-goals

- Forecasts or commentary on tax policy.
- Weighting by sales volume (no sales data; the median is unweighted and
  says so).
- Per-merchant indices (neutrality: no merchant league table).

## Dependencies

- `catalog-trust-for-price-drops` (duplicate merges keep cohorts clean).
  It can start in parallel, but publication waits for that change's merge
  backfill review.

## Impact

core-domain (pure index computation), data-platform (table), api-worker
(weekly cron step, routes), frontend (page, homepage line, sitemap),
docs (methodology).
