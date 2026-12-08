## ADDED Requirements

### Requirement: Confirmed price-drop computation

The system SHALL compute, for a product and an as-of day, a confirmed price drop only when: the product has at least 14 daily product-wide buckets in the reference window of the 30 days ending two days before the as-of day; the closing prices on the as-of day and the preceding day are both at least 5 percent below the median of that reference window; and the product's current best fresh in-stock offer price is also at or below that threshold. All figures SHALL be integer cents or basis points. The computation SHALL be pure and SHALL NOT read a clock.

#### Scenario: Two-day confirmed drop

- **WHEN** a product's reference median is 3,000 cents and its closes on the as-of day and the day before are 2,700 and 2,690 cents, with a fresh in-stock offer at 2,700 cents
- **THEN** a confirmed drop of 1,000 basis points is produced for the as-of day

#### Scenario: Single-day dip is not a drop

- **WHEN** only the as-of day's close is below the threshold
- **THEN** no drop is produced

#### Scenario: Thin history produces nothing

- **WHEN** the reference window holds fewer than 14 daily buckets
- **THEN** the result is unavailable with reason INSUFFICIENT_HISTORY and no drop is produced

#### Scenario: Out-of-stock price does not count

- **WHEN** the closes qualify but every offer at or below the threshold is out of stock
- **THEN** no drop is produced

### Requirement: Drop flags

A confirmed drop SHALL carry `isNew` true when the close two days before the as-of day was absent or above the threshold, and `isWindowLow` true when the as-of close is at or below the 90-day window minimum as computed by the price-context module under its own minimum-history gate.

#### Scenario: Window-low flag follows price-context

- **WHEN** the price-context window is unavailable for insufficient history
- **THEN** `isWindowLow` is false

### Requirement: Suspect drops are held

A confirmed drop whose most recent day-over-day step is classified SUSPECT by the price-step anomaly classification SHALL be stored with status HELD, SHALL NOT appear on any public surface, and SHALL be visible to operators through the ops console.

#### Scenario: Glitch drop held from the public feed

- **WHEN** a product's close falls 70 percent in one step and otherwise qualifies
- **THEN** its snapshot row has status HELD and the public read does not return it

### Requirement: Daily idempotent materialization

The system SHALL materialize drop snapshots once per as-of day (the last complete UTC day), keyed by as-of day and product, off the request path, in bounded chunks with a job-scoped cursor. Re-running the same day SHALL converge to the same rows. Snapshot rows older than 90 days SHALL be deleted by the retention sweep.

#### Scenario: Re-run is a no-op

- **WHEN** the pass runs twice for the same as-of day
- **THEN** each qualifying product has exactly one row for that day with identical values

### Requirement: Public price-drop read

The public read SHALL return only PUBLIC rows of the latest as-of day that has any, optionally filtered by canonical category, ordered by new drops first, then larger drop basis points, then ascending product id. The response SHALL carry the as-of day. When the latest as-of day is more than two days old, the read SHALL answer a stale status with no rows. The read SHALL be behind the API age gate and rate limiting. No price-drop data SHALL be an input to any calculation, ranking, basket, or savings result.

#### Scenario: Deterministic order

- **WHEN** two drops share the same flags and basis points
- **THEN** the lower product id is listed first

#### Scenario: Stale snapshot is not presented as current

- **WHEN** the newest snapshot day is three days old
- **THEN** the read answers a stale status and returns no rows

#### Scenario: Calculator unaffected

- **WHEN** a calculation runs for a product with a PUBLIC drop row
- **THEN** its result is byte-identical to the result without the drop row

### Requirement: Homepage price-drop section

The homepage SHALL render a server-side section showing up to five public drops with product name, previous reference and current price, the percentage, the flags, and the as-of date, each row linking to the product page, plus a link to the full feed page. The section SHALL render a designed pending state when no rows exist and a designed unavailable state when the read fails or is stale. All strings SHALL pass the content-policy lint in both locales.

#### Scenario: Pending state

- **WHEN** the latest snapshot day has no public drops
- **THEN** the section states that no confirmed drops were observed for that day and shows no figures

### Requirement: Price-drop feed page

The site SHALL serve a localized feed page (`/hinnanlaskut`, English `/en/price-drops`) listing the public drops with category filtering, the as-of date, a short methodology note stating the definition of a confirmed drop, and the structural estimate disclaimer. The page SHALL be included in the sitemap.

#### Scenario: Category filter

- **WHEN** a visitor selects the beer category
- **THEN** only beer drops of the latest as-of day are listed
