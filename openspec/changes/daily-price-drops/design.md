# Design: daily-price-drops

## Context

- Daily product-wide buckets: `price_history_summaries` rows with
  `granularity='daily'`, `merchant IS NULL`, `period_start` = UTC day,
  `price_close_cents` = latest observation of the day.
- `computePriceContextWindow` (90-day window, `PRICE_CONTEXT_MIN_BUCKETS
  = 14`) supplies the window-low fact and the insufficient-history gate.
- `savings-snapshots.ts` is the template for a cursor-chunked daily pass
  with `(as_of, product_id)` upsert idempotence and a job-scoped cursor
  row in `aggregation_watermarks`.
- Guardrails: insight surfaces are display-only (compliance tests pin
  byte-identity of calculator/ranking/basket); copy lint; one listing
  universe predicate; out-of-stock offers never become defaults; D1 read
  budget matters (d1-read-cost-reduction brought reads to ~38.5 M/day).

## Decisions

### D1. Definition of a confirmed drop (pure, integer arithmetic)

Inputs: closes for days `[asOf-30, asOf]`, the current best fresh in-stock
offer price, and the catalog-trust step classification for
`asOf-1 → asOf`.

- `referenceCents` = median of closes in `[asOf-30, asOf-2]`; requires
  ≥ 14 buckets in that range, otherwise `INSUFFICIENT_HISTORY` (no row).
- `thresholdCents` = `referenceCents × (10000 − 500) / 10000`, floored.
- Confirmed when `close(asOf) ≤ threshold` AND `close(asOf-1) ≤ threshold`
  AND `currentBestInStockCents ≤ threshold`.
- `dropBasisPoints` = `(reference − close(asOf)) × 10000 / reference`,
  rounded half away from zero.
- `isNew` = `close(asOf-2)` absent or `> threshold`.
- `isWindowLow` = price-context result `computed` and
  `close(asOf) ≤ minCents` of the 90-day window.
- `status` = `HELD` when the step classification is SUSPECT, else
  `PUBLIC`.

Constants are named exports (`DROP_MIN_BASIS_POINTS = 500`,
`DROP_REFERENCE_DAYS = 30`). Two-day confirmation trades one day of latency
for robustness against single-scrape glitches. That is deliberate:
yesterday's confirmed drop is worth more than today's maybe-drop.

### D2. As-of day and schedule

`asOf` = the last complete UTC day. New cron pattern `30 4 * * *`
(06:30/07:30 Helsinki), deliberately NOT sharing the 03:30 slot (guardrail:
shared cron slots pollute each other's evidence). The pass is chunked
(≤ 400 products per tick, cursor row `price-drops-cursor`) and continues on
the `*/30` tick until the day's walk wraps, mirroring the savings
protocol. Candidate selection is a single indexed query per chunk over
`(granularity, product_id, period_start)` restricted to products in the
listing universe with a daily bucket on `asOf`. Estimated reads: catalog
~3.8 k products × ~31 buckets ≈ 120 k rows/day. Negligible against the
current budget, and recorded as a metric.

### D3. Storage

`price_drop_snapshots(id, as_of, product_id, category, reference_cents,
close_cents, drop_basis_points, is_new, is_window_low, status,
landed_cost_close_cents NULL, merchant NULL, created_at)`,
UNIQUE(as_of, product_id), index (as_of, status, category). `merchant`
is the merchant of the current best in-stock offer (citation only).
Retention: rows older than 90 days deleted by the existing retention
sweep framework (chunked ≤ 90 bound variables per statement).

### D4. Read API and ordering

`GET /api/v1/price-drops?category=&limit=(1..50, default 20)&cursor=`
serves the latest `as_of` with any PUBLIC row (never mixes days). Order:
`is_new DESC, drop_basis_points DESC, product_id ASC`. That is fully
deterministic and contains no commercial input. Response carries `asOf`, and
each row carries product name, volume, category, reference/close cents,
basis points, flags, cited merchant, and landed-cost close when present.
Freshness: if latest `as_of` is older than 2 days, response
`status: "stale"` with no rows; the UI renders the unavailable state.
Age gate and `requireRateLimit('SAVINGS')` as on `/api/v1/savings`.

### D5. Frontend

- Homepage: server section after the hero, before "observed difference",
  fetched via `lib/server-api.ts` (service binding), `revalidate: 900`,
  no per-request headers in the cache key (stable fetch-cache rule).
- `/hinnanlaskut` / `/en/price-drops`: localized path entry in
  `localized-paths.ts`, route namespaces, `generateStaticParams` returning
  `[]` so ISR engages, sitemap pages tree entry.
- Row copy (FI): "{name} {volume} — {close} € (oli 30 pv mediaani
  {reference} €, −{pct} %)"; badges "Uusi" and "90 päivän alin havaittu
  hinta". As-of line: "Havainnot {date}". EN mirrors in spec register.
  Glossary updated with "hinnanlasku".

## Risks

- Thin data → empty feed on some days. Designed pending state ("Ei
  vahvistettuja hinnanlaskuja {date}") is acceptable and honest.
- Merchant "list price games" (raise then lower): the 30-day median
  reference absorbs short spikes. Documented in methodology text.
