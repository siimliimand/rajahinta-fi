# Proposal: seasonal-occasion-pages

## Why

Finnish drink purchases cluster around a handful of occasions:
pikkujoulut (pre-Christmas parties), joulu (Christmas), uusivuosi (New
Year), vappu (May Day), juhannus (Midsummer), and graduation parties. Each
is a dated, recurring, practical reason to visit: "how much for 30 people,
where from, and will it arrive in time?" The pieces exist (event
calculator occasion templates with `?occasion=` deep links, curated lists,
price-drop and savings data, the calendar), but nothing ties them to the
date or answers the timing question. People search for "juhannus juomat"
and "pikkujoulut juomat" every year, so seasonal pages are also the
cheapest organic acquisition channel the site has.

It is 7 December. Pikkujoulut, Christmas, and New Year are happening now,
so the change is split so that Phase 1 can ship within days.

## What Changes

**Phase 1 (no new data source):**
- **Occasion records** (`seasonal_occasions`): closed slug vocabulary
  `pikkujoulut | joulu | uusivuosi | vappu | ylioppilasjuhlat | juhannus |
  rapujuhlat`, yearly instances with an exact date or date range, FI/EN
  copy, the linked event-calculator profile, the linked curated-list slug,
  and the relevant categories. Ops-maintained and audited, like calendar
  events.
- **Occasion page** `/juhlat/[slug]` (EN `/en/occasions/[slug]`): days
  until the occasion; an event-calculator entry deep-linked with
  `?occasion=`; this occasion's categories from the price-drop feed and the
  observed-difference list; the linked curated list; the next calendar
  event; a weekly-email signup.
- **Occasions hub** `/juhlat` and a homepage "next occasion" strip when an
  occasion is within 45 days.
- **New event-calculator norm profiles** `pikkujoulut`, `joulu`,
  `uusivuosi` added to the profile vocabulary. Norm rows go through the
  existing PENDING_CONFIRMATION → PUBLISHED governance with a source
  citation, so until an operator publishes them the calculator shows its
  existing `NO_PUBLISHED_NORMS` state.

**Phase 2 (new curated dataset):**
- **Merchant delivery terms** (`merchant_delivery_terms`): the delivery
  time each merchant states to Finland (min/max business days), its source
  URL, observed date, and operator confirmation. Append-only and
  governance-gated, like the curated carrier datasets.
- **Order-by dates**: a pure business-day calculator (Finnish and
  Estonian public holidays as a versioned dataset) that computes, per
  merchant, the last order day by which the merchant's *stated* maximum
  delivery time still ends before the occasion. It is shown as "Kaupan
  ilmoittaman toimitusajan (3–5 arkipäivää) mukaan viimeinen tilauspäivä:
  ti 16.12." with a structural disclaimer that delivery times are the
  merchant's statement, not a guarantee.

## Capabilities

### New Capabilities

- `seasonal-occasions`: occasion records, occasion pages and hub, homepage
  strip, new norm profiles, merchant delivery terms, and order-by dates.

### Modified Capabilities

(none. The event-calculator "Event templates" requirement already allows
additional occasions through its closed profile set; the new profiles are
added, not changed.)

## Non-goals

- Guaranteed delivery claims or carrier tracking.
- Editorial "what to buy" recommendations (curated lists keep their
  documented criteria).
- Holiday-specific promotions or merchant placements.

## Impact

core-domain (business-day module, profile vocabulary), data-platform
(three tables: occasions, delivery terms, holidays dataset), api-worker
(public + ops routes), frontend (hub, occasion page, homepage strip, ops
pages, sitemap), seed (occasion rows for 2026–2027).
