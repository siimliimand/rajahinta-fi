# Design: tax-change-impact-preview

## Context

- `D1TaxRateRepository.findEffectiveVersion(asOf)` and
  `findByCategory(taxType, category, asOf)` resolve versions by date.
- The calculator composes excise (category/ABV bands) and container duty
  (deposit exemption) with traceable rule versions.
- `whatif` substitutes hypothetical rates with a HYPOTHETICAL
  disclaimer. The preview is NOT hypothetical, so it gets its own label
  and disclaimer constant pair.
- `calendar_events`: CONFIRMED events carry exact `occurs_on` and a
  source URL. Type `FI_EXCISE_CHANGE`.
- Alert pipeline: `alert_notifications` intent log, 24 h cooldown per
  alert, kind-guarded branches.

## Decisions

### D1. Preview availability

Preview for date D is available iff (a) a PUBLISHED CONFIRMED
`FI_EXCISE_CHANGE` event has `occurs_on = D > today`, and (b) for the
product's category, `findByCategory('EXCISE', category, D)` returns a rule
whose version label differs from today's. If either fails, the result is
`unavailable` with reason `NO_CONFIRMED_FUTURE_RATE`. Container duty is
looked up the same way, and an unchanged container rule contributes 0.

### D2. Computation

Pure `previewConfirmedRateChange({product, currentRules, futureRules,
foreignPriceCents, transportCents})` → `{currentLandedCents,
futureLandedCents, deltaCents, currentVersion, futureVersion,
effectiveOn, assumptions:['FOREIGN_PRICE_HELD','TRANSPORT_HELD']}`. It
reuses the excise and container-duty sub-engine functions directly (no
calculator orchestration, no records written) and import-VAT logic for
foreign sellers on the changed base. Every figure is traceable to both
rule versions.

### D3. Read API

`GET /api/v1/products/:id/tax-change-preview` → the nearest previewable
date's result, or `unavailable`. `POST /api/v1/tax-change-preview/batch`
(≤ 50 ids) for favorites and baskets. Age-gated, rate-limited, no
persistence, cacheable per product for 900 s (keyed on id only).

### D4. Surfaces

- Product page: a panel under price context, rendered only when
  available. Copy (FI): "Vahvistettu veromuutos {date} ({lähde}):
  arvioitu kokonaishinta {future} € (nyt {current} €, {±delta} €).
  Laskettu nykyisellä ulkomaisella hinnalla ja kuljetuksella." A
  disclaimer constant pair is versioned like the rhythm disclaimer.
- Favorites page: "Veromuutos {date}" column using the batch read
  (read-time, no notification; the favorites guardrail holds).
- Saved baskets: total delta line.
- Calendar page: the CONFIRMED excise row shows the typical-basket delta
  using the content module's existing typical-basket definition.

### D5. Pre-change notices

A daily step in the existing alert evaluation cron (hourly pattern, once
per UTC day guarded by a job watermark) selects ACTIVE TAX_CHANGE alerts
whose product has an available preview with `effectiveOn - today ∈
{14, 3}` and `deltaCents ≠ 0`. Per alert per (event, offset) it writes
an intent row with a new nullable `notice_key` column
(`{eventId}:{offset}`) and a UNIQUE(alert_id, notice_key) index for
exactly-once delivery. The existing 24 h cooldown still applies. The email
cites the event source URL and both rule versions. This adds no new alert
kind: the closed set is unchanged.

## Risks

- A future rule entered with a wrong band would publish a wrong preview.
  Mitigation: the ops calendar view shows the linked future version
  labels for review, and seed changes go through PR review.
- Notices name products: legal coverage was confirmed by the owner on
  2026-12-07 (see weekly-price-email). No category exclusion applies.
