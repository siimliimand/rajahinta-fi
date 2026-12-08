# Design: web-push-notifications

## Context

- Alert crons: `price-alert-evaluation.ts` (PRICE, LANDED_COST,
  CATEGORY), `tax-change-alert-evaluation.ts`, and the pre-change notice
  step from tax-change-impact-preview. All write `alert_notifications`
  (channel CHECK `IN ('email')`) before dispatch.
- No manifest or service worker exists in `apps/frontend/public`.
- Guardrails: no feature flags (rollout is deploy/rollback); stable
  fetch-cache keys; per-tree root layouts.

## Decisions

### D1. Crypto without dependencies

`apps/api-worker/src/push/` contains: `vapid.ts` (ES256 JWT via
`crypto.subtle.sign` with the P-256 private key in JWK, `aud` = endpoint
origin, `exp` ≤ 12 h, `sub` = `mailto:` operator contact from a var), and
`encrypt.ts` (RFC 8291: ECDH P-256 with an ephemeral key, HKDF-SHA-256
for the auth secret and content-encryption key/nonce, a single-record
aes128gcm body with 4096 rs). These are tested against the RFC 8291
Appendix A test vector and must reproduce it byte-for-byte. `send.ts`
POSTs with `TTL: 86400`, `Urgency: normal`, and `Content-Encoding:
aes128gcm`.

### D2. Storage and channel

`push_subscriptions(id, account_id FK cascade, endpoint UNIQUE,
p256dh, auth, ua_family, created_at, last_success_at NULL)`, cap 5 per
account (a 6th returns 400). `price_alerts` gains `channel TEXT NOT NULL
DEFAULT 'email' CHECK IN ('email','push','both')`. `alert_notifications`
channel CHECK widened to `('email','push')` through an SQLite table
rebuild migration (create new, copy, drop, rename, recreate indexes),
tested on a copy of staging data first. With `both`, two intent rows are
written (one per channel), and the cooldown is evaluated per alert across
channels, so one trigger leads to at most one notification per channel.

### D3. Delivery

For channel push: for each subscription of the account, send. The intent
is marked delivered if ≥ 1 device accepted (201/202). A 404/410 deletes
that subscription. Other 4xx/5xx count as failed for that device. If no
devices remain, the intent is marked failed with reason
`NO_PUSH_SUBSCRIPTION`. Payload JSON `{title, body, url}` stays under 3 KB,
and the URL is a same-origin path with `src=push`.

### D4. Frontend

`public/manifest.webmanifest` (name, short_name "Rajahinta", start_url
"/?src=pwa", display standalone, theme colors from design tokens, icons
192/512 + maskable). `public/sw.js` handles `push` → `showNotification`
and `notificationclick` → focus or open the URL; it has no fetch handler.
It is registered only from the alerts page component when the user
enables push (not globally), with scope `/`. On iOS, when not installed,
the page shows an instruction to add the site to the home screen instead
of the enable button. Public VAPID key exposure: `GET
/api/v1/push/public-key`.

### D5. Routes

`POST /api/v1/account/push-subscriptions` (subscribe, upsert by
endpoint), `DELETE /api/v1/account/push-subscriptions` (by endpoint),
`PATCH /api/v1/account/alerts/:id` adds `channel`. All on the
`sessionAuth → requireAccountRateLimit` chain.

## Risks

- Table rebuild migration on a live table: rehearsed on a staging copy,
  run in a low-traffic window, and verified via row counts before and after.
- Crypto bugs fail silently at the push service: mitigated by the RFC
  vector test and a staging device test (Android Chrome + iOS installed
  PWA) recorded in the change folder.
