# Design: anonymous-watchlist

## Context

- `ProductFavoriteAction` (product page) has a phase ladder: signed-out /
  favorited / error. A signed-out tap opens `LoginModal` and completes the
  pending favorite after login.
- Favorites API: `POST /api/v1/account/favorites` (409 duplicate, 400 over
  the 100 cap). Favorites never notify (guardrail); the watchlist inherits
  that rule.
- Footer privacy copy promises anonymous, session-scoped analytics. The
  watchlist is user-requested functional storage (strictly necessary for
  the service the user asked for), so it needs no consent banner. It must
  never feed analytics, and design D5 enforces that.

## Decisions

### D1. Storage schema and module

`apps/frontend/src/lib/watchlist/storage.ts` owns the key
`rh.watchlist.v1`, a versioned JSON array of
`{productId:number, addedOn:'YYYY-MM-DD', addCents:number|null,
seenCents:number|null, seenOn:'YYYY-MM-DD'|null}`. Cap 50 (newest add
rejected with a visible message). Corrupt or unknown-version data is
discarded, never repaired. All access is guarded (`typeof window`,
try/catch for Safari private mode): unavailable storage hides the
feature, it does not error. A `useWatchlist()` hook exposes
add/remove/clear/has and subscribes to the `storage` event for multi-tab
consistency.

### D2. Batch price endpoint

`GET /api/v1/products/prices?ids=1,2,3`: zod-validated (1..50 unique
positive ints). The response is one row per requested id: `{productId,
name, volumeLitres, currentBestCents|null, currentStatus, latestCloseCents
|null, latestCloseDay|null, isWindowLow}`. Unknown or held ids come back
as `{productId, available:false}` (no 404 for the batch). Implemented as one
D1 batch reusing `current-best-price.ts` selection (fresh, in-stock first,
the same rule as the product page) and the summaries repository. The
route is placed in `search.routes.ts`'s module family with age gate and a
`SEARCH` rate-limit profile. Not cached at the edge (query varies per
visitor).

### D3. Since-last-visit semantics

On `/seuratut` and the homepage strip, the client fetches prices, computes
`down = currentBestCents < seenCents` per entry, renders, and **then**
updates `seenCents/seenOn` to the current values. The update happens only
on `/seuratut` view or when the visitor dismisses the strip, so a mere
homepage visit does not silently reset the comparison. Entries with
`seenCents = null` count as "new since added".

### D4. Signed-out heart and account import

Signed-out tap → `watchlist.add(productId, currentBestCents)` → inline
confirmation "Lisätty seurattuihin tässä selaimessa" with a secondary
"Tallenna tilille" button that opens LoginModal. Successful login from
that button creates the favorite (existing pending-favorite path). On the
`/account/favorites` page, when local entries exist, an import banner
offers "Tuo {n} seurattua tuotetta suosikkeihin": sequential POSTs, 409
counts as imported, stop on 400 cap with a message. Imported entries stay
in local storage until the visitor removes them; the two lists are not
silently reconciled.

### D5. Analytics separation

The watchlist module exports no data to telemetry. The only telemetry is
the `watchlist_add` funnel event (added in return-visit-measurement),
which carries no product id and no count. A unit test asserts that
`lib/telemetry/**` does not import `lib/watchlist/**`.

## Risks

- Storage cleared by the browser loses the list: stated on the page; the
  account import is the durable path.
- 50 ids per batch read: bounded; rate-limited like search.
