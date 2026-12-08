# Proposal: web-push-notifications

## Why

Alerts are the feature most likely to bring a user back at the right
moment, but email is a slow, crowded channel. Right now it is also
non-functional for users (the email binding is pinned to the operator
inbox; see weekly-price-email Phase 0). Browser push is free to send, needs
no address, reaches the phone on Android and on iOS when the site is
installed to the home screen, and is one tap away from the product page.

## What Changes

- **Installable web app**: `manifest.webmanifest`, icons, and a minimal
  service worker that handles only `push` and `notificationclick` (no
  offline caching, so it cannot interfere with ISR or the OpenNext cache).
- **Push subscriptions** (`push_subscriptions`, account-scoped, cascade
  erasure): endpoint, keys, user agent family, created/last-success, and a
  per-account cap of 5 devices. Enable/disable on `/account/alerts`, with
  an explicit permission prompt only after the user taps "Ota
  ilmoitukset käyttöön" (never on page load).
- **Push delivery** for price alerts (all four kinds) and the
  tax-change pre-change notices: per-alert channel choice `email | push |
  both`. Sent from the api-worker using RFC 8291 (aes128gcm) payload
  encryption and RFC 8292 VAPID, implemented with WebCrypto in a small
  module. **No new dependency.** VAPID keys are Worker secrets.
- **Delivery hygiene**: 404/410 responses delete the subscription; other
  failures mark the intent failed. The same 24 h cooldown and intent log
  apply as for email, with channel `push` allowed by the CHECK constraint.
- Notification text is factual: "{tuote}: {hinta} € (raja {raja} €)",
  "{tuote}: 90 päivän alin havaittu hinta", and on tap it opens the product
  page with `?src=push`.

## Capabilities

### New Capabilities

- `web-push`: installable app shell, account-scoped push subscriptions,
  WebCrypto push sender, and subscription hygiene.

### Modified Capabilities

- `price-alerts`: "Delivery through the email Worker with an intent log"
  becomes channel-aware (email, push, or both) on the same intent log.

## Non-goals

- Anonymous push (subscriptions without an account). That is a possible
  follow-up tied to the browser watchlist and needs its own privacy
  review.
- Marketing or broadcast pushes of any kind (the weekly summary stays
  email).
- Offline support / caching in the service worker.

## Preconditions

- Legal coverage: confirmed by the owner on 2026-12-07 (push
  notifications naming products, strong categories included). No
  category exclusion applies.
- Owner approval of the two new Worker secrets (`VAPID_PUBLIC_KEY`,
  `VAPID_PRIVATE_KEY`) per environment.

## Impact

data-platform (new table; CHECK constraint widening on
`alert_notifications.channel` via table rebuild migration), core-domain or
api-worker push crypto module, alert evaluation crons, account routes,
frontend (manifest, service worker, alerts page controls), wrangler secrets
documentation.
