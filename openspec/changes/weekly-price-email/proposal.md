# Proposal: weekly-price-email

## Why

A weekly email is the cheapest return loop there is: one message, at the
moment people plan purchases, that brings them back to the site. Two
things stop Rajahinta from having one today.

1. **No email reaches users at all.** Every environment of
   `apps/email-worker/wrangler.jsonc`, production included, binds
   `send_email` with `destination_address` set to the operator inbox. The
   binding delivers every message there, whatever the intended recipient.
   That means price alerts, the preference digest, newsletter double opt-in
   confirmations, and account verification emails cannot reach real users
   (found 2026-12-07). The digest additionally requires `emailVerifiedAt`,
   which a user cannot obtain if the verification email never arrives.
   This affects existing features, not only this change.
2. **The digest only reaches registered, verified, onboarded accounts with
   consent**, and it runs Monday 06:00 UTC, not when people buy (Thursday
   and Friday before the weekend).

## What Changes

- **Phase 0 (owner-approved deployment change): user-deliverable email.**
  Decide the transport: Cloudflare Email Service sending to arbitrary
  recipients (no `destination_address` pin), or, if the account cannot,
  a transactional provider behind the existing `EmailTransport` port (that
  path needs a `cloudflare-email-service` spec change and a dependency
  decision). Keep the operator-only pin for operational alerts on a
  separate binding. Verify SPF/DKIM/DMARC and add RFC 8058 one-click
  `List-Unsubscribe` headers on every bulk message.
- **"Viikon hintakooste" (weekly price summary)**, a double opt-in
  subscription with its own consent record, separate from the blog
  newsletter and from account digest consent. No account needed. Optional
  category selection (default: all).
- **Content (factual, cited, lint-clean):** per selected category, the
  category minimum and notable new low (the existing `computePreferenceDigest`
  facts), up to three confirmed price drops from `price_drop_snapshots`,
  the next price-change calendar event (with the rhythm disclaimer when
  EXPECTED), and the Rajahinta-indeksi headline when available. Every link
  carries `?src=weekly` for return measurement.
- **Schedule:** Thursday 13:00 UTC (`0 13 * * 4`, 15:00/16:00 Helsinki).
  The account preference digest moves to the same pattern, and an address
  that received the account digest that ISO week is skipped by the weekly
  email (no double mail).
- **Signup surfaces:** homepage, price-drop feed page, watchlist page,
  footer, each with one email field, category checkboxes, and explicit
  consent text.

## Capabilities

### New Capabilities

- `weekly-price-email`: separate-consent weekly summary subscription,
  Thursday delivery through the intent-log pipeline, factual content
  composition, and the user-deliverable email precondition.

### Modified Capabilities

(none in this change. If Phase 0 selects a non-Cloudflare provider, a
follow-up delta on `cloudflare-email-service` is required before apply.)

## Non-goals

- Personalized product-level content (that is alerts/favorites).
- Marketing or merchant-sponsored content of any kind.
- Daily email.

## Owner decisions (recorded 2026-12-07)

- **Email deployment configuration: APPROVED.** The owner approved
  unpinning user-facing email from the operator inbox and splitting the
  operator-only `OPS_EMAIL` binding (AGENTS.md: deployment configuration
  changes need explicit approval). Task 0.1 still verifies that the
  Cloudflare account supports arbitrary recipients before 0.2 is applied.
  If it does not, the provider route is a separate change.
- **Legal coverage: CONFIRMED by the owner.** The owner confirmed that the
  launch legal opinion covers proactive weekly price emails, including
  facts naming strong (> 22 %) products. No category exclusion applies.
  Content remains factual and lint-governed.

## Impact

email-worker (transport/config, headers, template), data-platform (two
tables), core-domain (composer), api-worker (routes, cron, digest slot
move), frontend (signup form variants, confirm/unsubscribe pages), docs.
