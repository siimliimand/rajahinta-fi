# Design: weekly-price-email

## Context

- Email path: api-worker → `EMAIL_WORKER` service binding → email-worker
  `POST /send` (token-authenticated) → `SendEmailBindingTransport` →
  `send_email` binding. All bindings pin `destination_address` to the
  operator inbox.
- Intent-log pattern: `newsletter_notifications`, `digest_notifications`
  (pending row before dispatch, outcome marked after, crash-safe).
- `newsletter_subscribers` is the double opt-in template (lowercase unique
  email, SHA-256 token hash, PENDING/ACTIVE/UNSUBSCRIBED).
- `computePreferenceDigest` (pure) yields CATEGORY_MINIMUM and
  NOTABLE_NEW_LOW facts from daily summaries within 7 days.
- Preference digest cron `0 6 * * 1`, gated by `PREFERENCE_DIGEST_ENABLED`
  (a kill-switch var, not a feature flag).

## Decisions

### D1. Phase 0 transport decision (blocking)

Order of preference:
1. Cloudflare Email Service sending to arbitrary verified-domain
   recipients: remove `destination_address` from the user-mail binding
   `EMAIL`; add a second binding `OPS_EMAIL` keeping the operator pin for
   freshness/ops alerts. Check the account's sending limits and daily
   quota against the projected volume (subscribers × 1/week + alerts).
2. If (1) is unavailable on the account: a transactional provider
   implemented as a second `EmailTransport` adapter, behind the same
   email-worker contract (single-sender architecture preserved). This
   requires a spec delta and a dependency approval. It is out of scope
   for this change's apply and becomes its own change.

Task 0.x verifies a real external inbox receives a staging message before
any later phase starts. Until Phase 0 passes, no other task of this
change ships to production.

### D2. Separate consent tables

`weekly_email_subscriptions(id, email, status, confirmation_token_hash,
unsubscribe_token_hash, category_tags JSON default '[]', confirmed_at,
unsubscribed_at, created_at)` with a lower(email) unique index, and
`weekly_email_notifications(id, subscription_id FK cascade, digest_week,
channel 'email', delivery_status, created_at, marked_at)` with
UNIQUE(subscription_id, digest_week). Separate from the newsletter by
design: the newsletter's consent was given for rate-change posts, so it
cannot be reused for a weekly price email. Unsubscribe tokens are distinct
from confirmation tokens and do not expire.

### D3. Pure composer

`packages/core-domain/src/weekly/compose.ts`:
`composeWeeklyEmail({categoryTags, summaryRows, drops, nextEvent,
indexHeadline})` → `{sections, isEmpty}`. It reuses
`computePreferenceDigest` for the two facts, takes at most three PUBLIC
drops per category in the feed's own order, and attaches the next calendar
event verbatim with the versioned rhythm disclaimer for EXPECTED events.
An empty result means no send and no intent row. A content-lint assertion
runs over every rendered string in tests (FI + EN).

### D4. Sweep

`apps/api-worker/src/cron/weekly-price-email.ts` on `0 13 * * 4`.
Week key = ISO week at sweep start. It reads ACTIVE subscriptions in id
chunks (≤ 200 per tick, cursor `weekly-email-cursor`), loads shared inputs
once per tick (summaries by category, latest drops, next event, index), and
then per subscriber: skip if an intent row exists for the week, skip if the
same lowercase address has a pending/delivered `digest_notifications` row
for the week, compose, write the intent, dispatch, mark. Continuation runs
on the `*/30` tick until the cursor wraps. Per-subscriber error isolation
and counters follow the digest.

The preference digest's pattern moves from `0 6 * * 1` to `0 13 * * 4`
and runs before the weekly sweep in the router, so the dedupe read sees
its rows. Its spec does not name a weekday, so it is unchanged.

### D5. Email format

FI default with an EN variant chosen at signup by the page locale.
Subject: "Rajahinta viikko {ISO week}: hintahavainnot". Plain-text plus
minimal HTML from `apps/email-worker/src/templates.ts` style. Headers:
`List-Unsubscribe: <https://rajahinta.fi/api/v1/weekly-email/unsubscribe
?token=…>, <mailto:…>` and `List-Unsubscribe-Post: List-Unsubscribe=One-
Click`. Every link carries `src=weekly`. The footer contains the structural
estimate disclaimer and the reason the recipient gets the email.

## Risks

- Deliverability (spam folder) on a new sending pattern: start with a
  small confirmed cohort, monitor bounces, and keep the frequency at one
  per week.
- Legal scope: confirmed by the owner on 2026-12-07 (see proposal).
  No category exclusion; content stays factual and lint-governed.
