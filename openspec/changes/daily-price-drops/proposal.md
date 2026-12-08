# Proposal: daily-price-drops

## Why

People return to a site when it has something new for them. Rajahinta's
public surfaces describe price *levels*: the landed cost, the gap to Alko
(the homepage "observed difference" section, `/savings`), and the €/g
ranking. Nothing describes *change*: which prices fell since yesterday.
Price change is the one fact that is new every day, and it is also the
question a regular buyer actually has ("did anything I buy get cheaper?").

The data already exists. Hourly ingestion feeds the 30-minute aggregation
that materializes daily product-wide buckets in `price_history_summaries`.
The price-context module already computes 90-day window statistics, and
the digest already defines a "notable new low" fact. Today only the
product page (one product at a time) and the account digest (few
recipients) read these facts.

## What Changes

- **Pure `pricedrop` module** (core-domain): given a product's daily
  product-wide closes, decides whether the latest close is a *confirmed
  drop*: at least 5 % below the median of the prior reference window,
  holding on two consecutive daily buckets, still matched by a fresh
  in-stock offer, and not classified SUSPECT by the catalog-trust anomaly
  classifier. Flags `isNew` (first confirmed within the last two days) and
  `isWindowLow` (at or below the 90-day minimum, using the existing
  price-context gate).
- **Daily materialization** into `price_drop_snapshots` (one row per
  product per as-of day, status PUBLIC | HELD), on its own daily cron slot,
  cursor-chunked like the savings pass, with 90-day retention.
- **Public read** `GET /api/v1/price-drops` (latest as-of day, PUBLIC only,
  category filter, deterministic order, limit/cursor).
- **Homepage section "Hinnat laskeneet"** (up to five rows, as-of date,
  designed pending/unavailable states) placed above the existing observed-
  difference section.
- **Page `/hinnanlaskut`** (EN `/price-drops`): full feed with category
  pills, ISR, sitemap entry, JSON-LD-free (no offers markup on drops).
- **Ops view** of HELD (suspect) drops in the console.

All copy is factual ("Hinta laski 12 % 30 päivän mediaanista"), passes the
content-policy lint, and never says "deal", "cheapest", or "buy now".

## Capabilities

### New Capabilities

- `price-drops`: confirmed-drop computation, daily snapshot
  materialization, public read, homepage section and feed page.

### Modified Capabilities

(none — the homepage gains an ADDED requirement in `price-drops`; the
existing web-application homepage requirements are unchanged)

## Non-goals

- Drops in landed cost driven by transport-rate changes (shelf price only;
  landed cost is shown as context).
- Per-merchant drop rows (product-wide only; the merchant is cited).
- Notifications. Email and push consume the snapshot in their own changes.
- Any influence on calculator, ranking, basket, or savings inputs.

## Dependencies

- `catalog-trust-for-price-drops` (anomaly classifier; duplicates merged).
  Without it, HELD logic cannot run, so this change starts after that
  change's task 2.1 lands.

## Impact

core-domain (new module), data-platform (table, repository, migration),
api-worker (cron handler + route + new cron pattern), frontend (homepage
section, new page, localized path, sitemap, messages), docs.
