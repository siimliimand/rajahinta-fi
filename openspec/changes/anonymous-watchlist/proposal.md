# Proposal: anonymous-watchlist

## Why

Every return-visit feature today (favorites, alerts, digest, saved
baskets) sits behind registration, email verification, and onboarding.
Most visitors never cross that fence, so they never get a reason to come
back. The monetization plan's own principle is "proof before the wall".

A watchlist that lives in the visitor's browser gives the payoff with no
account: tap ♥ on a product, and on the next visit the site says "3
seuraamaasi tuotetta on halventunut sitten viime käynnin" (3 of your
watched products are cheaper since your last visit). That is a personal
reason to return, and it needs no personal data on the server.

Owner decision (2026-12-07): the signed-out heart saves to the browser
watchlist instead of opening the login modal; account sync is offered
afterwards. This supersedes the 2026-10-08 "login required" decision for
the signed-out tap only. Signed-in behavior is unchanged.

## What Changes

- **Browser watchlist "Seuratut"**: up to 50 entries in `localStorage`
  (`rh.watchlist.v1`): product id, added day, price at add, last-seen price
  and day. Never sent to the server as a list, never read by analytics.
- **Batch price read** `GET /api/v1/products/prices?ids=` (≤ 50 ids): the
  current best fresh in-stock price, latest daily close, and window-low flag
  per id. Stateless, age-gated, rate-limited.
- **Signed-out heart → local save** with an inline confirmation and a
  "Tallenna tilille" (save to account) action that opens the existing
  LoginModal; after login, local entries can be imported into account
  favorites (cap and duplicate semantics unchanged).
- **`/seuratut` page** (EN `/watchlist`): current price, change since added,
  change since last visit, remove, clear all, and a plain statement that the
  list is stored only in this browser.
- **Homepage "since last visit" strip** (client-only, renders nothing when
  the watchlist is empty) linking to `/seuratut`.
- Add-to-watchlist control on price-drop feed rows when that change has
  landed.

## Capabilities

### New Capabilities

- `anonymous-watchlist`: browser-stored product watchlist, batch price
  read, since-last-visit comparison, and account import.

### Modified Capabilities

- `product-favorites`: "Sign-in gating through the login modal" changes:
  the signed-out tap saves locally and offers sign-in instead of opening
  the modal immediately.

## Non-goals

- Notifications for watchlist entries (alerts remain the notifying
  feature; favorites/watchlist never notify).
- Cross-device sync without an account.
- Server-side storage of anonymous lists or any identifier.

## Impact

api-worker (one public route), frontend (storage module, heart action,
new page, homepage strip, import flow, messages, localized path), footer
privacy copy, product-favorites spec delta.
