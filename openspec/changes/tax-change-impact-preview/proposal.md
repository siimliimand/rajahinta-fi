# Proposal: tax-change-impact-preview

## Why

Confirmed excise changes are the single most predictable event that moves
every alcohol price in Finland, and a regular buyer wants to know one
thing: "what will my usual purchases cost after the change?" The
tax-change calendar (`/veromuutokset`) shows *when* a change happens and
links the official source, but not *what it does* to a product the visitor
cares about. Existing TAX_CHANGE alerts fire only after a new rate has
already reached shelf prices (attribution over observations), and their
trigger is still unwired (the rate-confirmation action is a 503 stub).

The data to answer the question ahead of time exists. Tax rules are
versioned with `effective_from`, the D1 tax-rate repository already
resolves versions by `asOf`, and future versions enter through reviewed
seed changes (rates are never auto-published).

## What Changes

- **Impact preview computation**: for a CONFIRMED `FI_EXCISE_CHANGE`
  calendar event whose effective date has a matching confirmed future tax
  rule version, compute a product's landed cost under the future version
  while holding today's foreign price and transport constant. The output
  is the excise and container-duty difference per unit, labelled
  `CONFIRMED_FUTURE_RATE` (not HYPOTHETICAL: the rate is enacted, the price
  assumption is stated).
- **Surfaces** (read-time, display-only): product page panel "Vahvistettu
  veromuutos {date}: arvioitu kokonaishinta +{x} € / pullo nykyisellä
  ulkomaisella hinnalla" (confirmed tax change on {date}: estimated total
  price +€x per bottle at today's foreign price); favorites page column;
  saved baskets total; the calendar event row shows the impact on a typical
  basket (the existing blog typical-basket definition).
- **Pre-change notices for TAX_CHANGE alerts**: holders of a TAX_CHANGE
  alert on an affected product get one notice 14 days and one 3 days
  before the effective date (intent-logged, existing 24 h cooldown),
  through email (and push once web-push-notifications lands).
- **Calendar ↔ rule linkage check**: the ops calendar view shows whether a
  CONFIRMED excise event has a matching future rule version, so the
  operator sees when the preview cannot run.

Copy is factual. It never says "osta ennen" (buy before) or "nyt kannattaa"
(now is a good time); it states the confirmed rate, the date, and the
computed difference with its assumptions.

## Capabilities

### New Capabilities

- `tax-change-impact`: confirmed-future-rate landed-cost preview and its
  product, favorites, basket and calendar surfaces.

### Modified Capabilities

- `price-alerts`: ADDED requirement for pre-change TAX_CHANGE notices
  (existing requirements unchanged).

## Non-goals

- Predicting Alko's post-change prices or the post-change gap.
- Previews for EXPECTED (rhythm) events or unconfirmed proposals.
- Changing the post-hoc TAX_CHANGE attribution path.
- Implementing the D1 rate-review confirmation store (separate debt).
  This change relies on reviewed seed changes for future versions.

## Impact

core-domain (preview function over existing excise/container engines),
api-worker (preview route, notice cron step), data-platform (notice
intent reuse), frontend (four surfaces, ops indicator), email template.
