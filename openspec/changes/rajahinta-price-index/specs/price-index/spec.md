## ADDED Requirements

### Requirement: Weekly median gap index

The system SHALL compute, for each completed ISO week, each canonical category and an all-categories cell, the median of the landed-cost-versus- Alko gap in basis points over the savings snapshot rows of the latest snapshot day within that week, together with the product count. A cell with fewer than 10 products SHALL be count-only and SHALL expose no median. The computation SHALL use integer arithmetic and SHALL be pure and deterministic.

#### Scenario: Floor makes a cell count-only

- **WHEN** a category has 7 snapshot rows on the week's basis day
- **THEN** its index cell carries the count 7 and no median

#### Scenario: Deterministic recomputation

- **WHEN** the index for a past week is recomputed from unchanged snapshots
- **THEN** every stored figure is identical

### Requirement: Composition-safe weekly change

The week-over-week change SHALL be computed only over products present on both weeks' basis days, and SHALL be reported only when that matched cohort holds at least 10 products and at least 80 percent of the current week's products; otherwise the change SHALL be absent with the reason `COMPOSITION_CHANGED` or `BELOW_FLOOR`.

#### Scenario: Catalog growth does not create a fake movement

- **WHEN** 30 percent of this week's products did not exist in last week's snapshot
- **THEN** no change figure is published for that cell and the reason is COMPOSITION_CHANGED

### Requirement: Public index read and CSV

The API SHALL serve the latest index and up to 104 weeks of history as JSON, and the same data as CSV with a fixed column order. Both SHALL be public, cacheable, and identical in content.

#### Scenario: CSV matches JSON

- **WHEN** the JSON and CSV reads are made for the same weeks
- **THEN** every value in the CSV equals the corresponding JSON value

### Requirement: Index page with methodology

The site SHALL serve a localized index page (`/hintaindeksi`, English `/en/price-index`) showing the latest headline with its week, product count and basis day, a per-category table, a history chart, the share of rows whose transport cost is estimated or unavailable, a methodology section describing the median, the matched-cohort rule and the floor, and a citation line. All copy SHALL be factual and pass the content-policy lint in both locales. The page SHALL be in the sitemap.

#### Scenario: Transport reliability disclosed

- **WHEN** the index page renders
- **THEN** it states the share of index rows whose transport component is estimated or unavailable

### Requirement: Index is display-only

No index figure SHALL be an input to any calculation, ranking, basket, savings, or alert result.

#### Scenario: Calculator unaffected

- **WHEN** a calculation runs before and after an index week is materialized
- **THEN** the results are byte-identical
