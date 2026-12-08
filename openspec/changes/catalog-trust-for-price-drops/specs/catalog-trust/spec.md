## ADDED Requirements

### Requirement: Spaced-decimal volume handling

Every ingestion adapter that captures unit volume from product names SHALL normalize a spaced decimal of the form zero, separator, optional whitespace, digits (for example "0. 7 l" or "0 ,75 l") to its decimal value before litre conversion. Any other whitespace-split numeric volume SHALL yield no captured volume, leaving the product's volume ESTIMATED through the existing unparseable-volume path. No adapter SHALL read a spaced decimal as its integer part.

#### Scenario: Spaced decimal normalized

- **WHEN** a feed name contains "Viina 0. 7 l"
- **THEN** the captured unit volume is 0.7 litres

#### Scenario: Ambiguous spacing is not guessed

- **WHEN** a feed name contains "1 5 l"
- **THEN** no unit volume is captured and the product's volume status is ESTIMATED

### Requirement: Audited volume correction sweep

Existing rows mis-parsed by the spaced-decimal defect SHALL be corrected only through a dry-run-first script that lists every candidate before any write and records one audit event per corrected product. The correction SHALL NOT be performed by a schema migration.

#### Scenario: Dry run writes nothing

- **WHEN** the sweep runs without the apply option
- **THEN** it lists candidate products with stored and reparsed volumes and writes no data

### Requirement: Duplicate-merge review queue

The system SHALL propose foreign-to-foreign duplicate product pairs into a review queue when two products share brand and canonical category, have equal unit volume and ABV within the defined tolerances, and their normalized name tokens meet the similarity threshold. Enqueue SHALL be idempotent per unordered product pair, SHALL freeze both sides' name, brand, ABV and volume at enqueue, and a decided pair SHALL never re-enter the queue. The system SHALL NOT merge products automatically at any score.

#### Scenario: Similar products are proposed, not merged

- **WHEN** ingestion creates a product whose brand, category, volume, ABV and name tokens match an existing product above the threshold
- **THEN** a PENDING merge-review row exists for the pair and both products remain separate and listed

#### Scenario: Re-proposal of a decided pair is ignored

- **WHEN** a pair that an operator rejected is proposed again
- **THEN** the queue row remains REJECTED and no new row is created

### Requirement: Audited operator merge

An authenticated operator SHALL be able to decide a PENDING pair as MERGE (naming the canonical product) or REJECT. A MERGE SHALL atomically re-point the duplicate's retail offers, favorites and alerts to the canonical product, resolve uniqueness conflicts by keeping the canonical row, hold the duplicate out of every product listing with the hold reason `merged_duplicate`, and record the canonical id on the duplicate. Every decision SHALL be recorded in the audit trail. Stored price-history summaries SHALL NOT be rewritten.

#### Scenario: Merge re-points offers and holds the duplicate

- **WHEN** an operator merges product B into product A
- **THEN** B's offers belong to A, B is absent from search and catalog listings, and an audit event names both ids and the operator

#### Scenario: Unauthenticated decide is rejected

- **WHEN** a request without valid ops credentials attempts a merge decision
- **THEN** it is rejected by the ops access guard and nothing changes

### Requirement: Merged product pages redirect

A product page request for a product merged into another SHALL answer a permanent redirect to the canonical product's page in the same locale.

#### Scenario: Old product URL redirects

- **WHEN** a visitor opens the page of a merged duplicate
- **THEN** the response is a 301 to the canonical product's page

### Requirement: Price-step anomaly classification

The system SHALL provide a pure classification of a product's day-over-day product-wide closing price change as NORMAL or SUSPECT, with a reason from the closed set `LARGE_SINGLE_STEP | VOLUME_CHANGED`. A single-step decrease of at least 60 percent, or a step across which the product's unit volume changed, SHALL be SUSPECT. The classification SHALL never modify stored prices, offers or summaries.

#### Scenario: Implausible single-day drop is suspect

- **WHEN** a product's daily close falls from 2,990 to 990 cents in one day
- **THEN** the step is classified SUSPECT with reason LARGE_SINGLE_STEP

#### Scenario: Ordinary drop is normal

- **WHEN** a product's daily close falls from 2,990 to 2,690 cents
- **THEN** the step is classified NORMAL
