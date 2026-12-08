# Design: seasonal-occasion-pages

## Context

- Event calculator: closed `EVENT_CALC_EVENT_PROFILES` (incl. juhannus,
  vappu, rapujuhlat, talkoot), with norms resolving only against PUBLISHED
  `consumption_norms` rows (`NO_PUBLISHED_NORMS` otherwise). The `?occasion=`
  deep link is spec'd.
- Curated lists: `curated_entries` by `list_slug`, operator-managed,
  served at `/lists/[slug]`.
- Calendar events: closed-vocabulary, audited ops CRUD, public read. This
  is the template for occasion records.
- Curated carrier datasets: append-only, governance-gated, synced monthly.
  This is the template for delivery terms.

## Decisions

### D1. Occasion records

`seasonal_occasions(id, slug, year, starts_on, ends_on, title_fi,
title_en, summary_fi, summary_en, event_profile NULL, curated_list_slug
NULL, categories JSON, status DRAFT|PUBLISHED, created_at, updated_at)`,
UNIQUE(slug, year). The slug vocabulary is closed (persistence-boundary
rejection, as with calendar events). The date for movable occasions
(juhannus = Saturday between 20 and 26 June; vappu = 1 May; pikkujoulut =
the range 15 Nov–20 Dec) is entered by an operator, never computed. A
seed provides 2026–2027 rows as DRAFT, and an operator publishes them.

### D2. Page composition (server, ISR)

`/juhlat/[slug]` resolves the next PUBLISHED instance whose `ends_on ≥
today`, otherwise the most recent one with a "seuraava {year}" notice. The
sections are each independently degradable (a failed read hides that
section only):
1. Header with days-until or "käynnissä" (ongoing) during the range.
2. Event calculator call to action → `/event?occasion={profile}`.
3. Price drops filtered to `categories` (latest PUBLIC drops, max 5).
4. Observed differences vs Alko filtered to `categories` (savings top).
5. Curated list teaser when `curated_list_slug` is set.
6. Order-by dates (Phase 2, rendered only when ≥ 1 confirmed delivery
   term exists).
7. Next calendar event + weekly email signup.

`generateStaticParams` returns the slug vocabulary (ISR gate),
`revalidate: 900`.

### D3. Homepage strip

When a PUBLISHED occasion starts within 45 days (or is ongoing), a
one-line server strip appears under the hero: "Juhannus 20.6. — 12 päivää"
linking to the occasion page. When several qualify, the earliest one is
shown.

### D4. Delivery terms dataset (Phase 2)

`merchant_delivery_terms(id, merchant_id, destination 'FI', min_business_
days, max_business_days, source_url, observed_on, status PENDING|
CONFIRMED, confirmed_by, confirmed_at, created_at)` is append-only: the
latest CONFIRMED row per merchant is current. Rows are entered through an
audited ops form. Merchants without a confirmed row show "Toimitusaikaa ei
ole vahvistettu" (delivery time not confirmed) and no date.

### D5. Business-day calculator (pure)

`packages/core-domain/src/businessdays/`: `lastOrderDay({occasionDate,
maxBusinessDays, holidays})` walks backwards over Mon–Fri non-holiday days
so that day + maxBusinessDays business days ≤ the day before
`occasionDate`. Holidays come from a versioned dataset table
`public_holidays(country, day, name, dataset_version)` seeded for FI and
EE 2026–2027 with an official source citation. Order day = the merchant's
calendar day (the merchant's order cut-off hour is unknown, so the copy
says "viimeistään" with the disclaimer).

### D6. Norms for new profiles

The profiles `pikkujoulut`, `joulu`, `uusivuosi` are added to the pure
vocabulary and to `SEASONAL_CONSUMPTION_NORM_EVENT_PROFILES`. Norm rows
are seeded as PENDING_CONFIRMATION with citations taken from the existing
seasonal norms' sources. An operator publishes them, and until then the
page's calculator section explains that the occasion estimate is not yet
available and links to the generic `celebration` profile.

## Risks

- Christmas timing: Phase 1 tasks are ordered to ship first; Phase 2 is
  not needed for this season's value.
- Delivery-time claims: always merchant-stated, sourced, confirmed, and
  disclaimed. Absent data shows absence, never an estimate.
