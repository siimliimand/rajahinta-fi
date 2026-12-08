# Design: rajahinta-price-index

## Context

- `savings_snapshots`: one row per product per as-of day with
  `gap_basis_points` (best foreign landed total vs Alko reference; the
  sign carries direction), `landed_reliability`, `confidence`, category.
  Universe = shared listing predicate.
- Accuracy breakdowns use a 10-outcome count-only floor. The index reuses
  that rule for consistency.
- The neutral chart component already renders price history.

## Decisions

### D1. Snapshot day per week

The index week W uses the latest `as_of` within W (Mon–Sun UTC) that has
snapshot rows. This avoids averaging days with partial coverage. That
day is stored as `basis_day`.

### D2. Level: median gap

For each category c and for `all`: `medianGapBp` = median of
`gap_basis_points` over rows on `basis_day` in c, with integer
half-away-from-zero rounding (the price-context median convention), and
`n` = row count. If n < 10, the cell is count-only (`medianGapBp = null`).
The displayed sign is inverted for readability: a positive figure means
"foreign landed total lower than Alko by x %". The inversion is done in
presentation only and documented.

### D3. Change: matched cohort

`cohort` = products present on both `basis_day(W)` and
`basis_day(W-1)` in c. When `|cohort| ≥ 10` and `|cohort| ≥ 0.8 × n(W)`,
`changeBp` = median(gap on W over cohort) − median(gap on W−1 over
cohort). Otherwise `changeBp = null` with reason `COMPOSITION_CHANGED`
or `BELOW_FLOOR`. Composition drift never masquerades as a price
movement.

### D4. Schedule and storage

`price_index_weekly(id, iso_week, basis_day, category, n, median_gap_bp
NULL, cohort_n NULL, change_bp NULL, change_unavailable_reason NULL,
computed_at)`, UNIQUE(iso_week, category). Computed Monday 03:00 UTC
for the completed week (new pattern `0 3 * * 1`, an otherwise unused
slot). Idempotent upsert. Reads per run: about 2 × catalog-matched rows
(a few thousand). A backfill script computes history from retained
snapshots.

### D5. Surfaces

API: `GET /api/v1/price-index?weeks=1..104` → `{latestWeek, rows[]}`.
CSV: same data, fixed column order, `text/csv; charset=utf-8`, cached
900 s. Page: ISR 900 s; headline copy pattern (FI): "Viikolla {W}
ulkomailta tilatun {kategoria} arvioitu kokonaishinta oli mediaanina {x}
% {alempi|korkeampi} kuin Alkon vertailuhinta ({n} tuotetta)." The
methodology note states that the landed total includes estimated or
unavailable transport (transport reliability is surfaced as the share of
rows with ESTIMATED/UNAVAILABLE transport). Lint-clean in both locales.

## Risks

- Transport UNAVAILABLE (€0) inflates the foreign advantage. Mitigation:
  the page shows the transport-reliability share prominently. A
  `transport_verified_only` variant is a follow-up once real carrier data
  exists.
- Small catalog → many count-only cells. That is acceptable and honest.
