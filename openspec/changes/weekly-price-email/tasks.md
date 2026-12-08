# Tasks: weekly-price-email

## 0. User-deliverable email (blocking; owner approved 2026-12-07)

- [x] 0.1 Confirm the transport option (design D1) on the Cloudflare account: can the `send_email` binding send to arbitrary recipients without `destination_address`, and what are the daily limits? Record findings and the owner's decision in `openspec/changes/weekly-price-email/phase0-decision.md`. STOP if option 2 is required (new change). — DONE 2026-12-07: option 1; BLOCKER: rajahinta.fi is not onboarded to Email Sending (see phase0-decision.md). <!-- agent: devops-engineer.fast, depends_on: [], touches: [openspec/changes/weekly-price-email/phase0-decision.md] -->
- [ ] 0.2 Split bindings in `apps/email-worker/wrangler.jsonc` (user `EMAIL` unpinned, `OPS_EMAIL` pinned to the operator inbox) for every environment; route operational alerts to `OPS_EMAIL` in `apps/email-worker/src/index.ts`/`app.ts`; tests for routing by message class. Deploy to staging only. — CODE DONE 2026-12-07 (stream routing, fail-closed ops, error-code logging, replyTo fix); staging deploy + external-inbox check pending domain onboarding. Verify: a staging verification email arrives at an external test inbox and a freshness alert arrives only at the operator inbox. <!-- agent: devops-engineer.build, depends_on: [0.1], touches: [apps/email-worker/wrangler.jsonc, apps/email-worker/src/**] -->
- [ ] 0.3 Verify SPF/DKIM/DMARC for rajahinta.fi sending and add `List-Unsubscribe`/`List-Unsubscribe-Post` header support to the MIME builder (`apps/email-worker/src/mime.ts`) with tests. — headers DONE 2026-12-07 (`unsubscribeUrl` → List-Unsubscribe + One-Click); Email Sending SPF/DKIM and DMARC absent until onboarding. <!-- agent: devops-engineer.build, depends_on: [0.2], touches: [apps/email-worker/src/mime.ts, apps/email-worker/src/__tests__/**] -->

## 1. Data layer

- [ ] 1.1 Add `weeklyEmailSubscriptions` and `weeklyEmailNotifications` tables (design D2) with the next free migration; repositories mirroring `newsletter-subscriber.repository.ts` and `digest-notification.repository.ts`, plus an "address digested this week" read over `digest_notifications` joined to accounts. Verify: repository tests. <!-- agent: platform-engineer.build, depends_on: [], touches: [packages/data-platform/src/d1/schema.ts, packages/data-platform/src/d1/migrations/**, packages/data-platform/src/repositories/d1/weekly-email*.repository.ts, packages/data-platform/src/repositories/d1/__tests__/weekly-email*.test.ts] -->

## 2. Domain

- [ ] 2.1 Pure composer `packages/core-domain/src/weekly/` (design D3) reusing `computePreferenceDigest`, covering all six categories (no category exclusion; legal coverage confirmed by the owner 2026-12-07); tests incl. empty result and content-lint over FI/EN rendered strings. Verify: `pnpm vitest run packages/core-domain/src/weekly`. <!-- agent: platform-engineer.build, depends_on: [], touches: [packages/core-domain/src/weekly/**, packages/core-domain/src/index.ts] -->

## 3. API and cron

- [ ] 3.1 Routes `apps/api-worker/src/routes/weekly-email.routes.ts`: subscribe (rate-limited, idempotent for existing PENDING, uniform response to avoid address enumeration), confirm, GET+POST unsubscribe (one-click); register and add guards coverage. Verify: route tests. <!-- agent: platform-engineer.build, depends_on: [1.1], touches: [apps/api-worker/src/routes/weekly-email.routes.ts, apps/api-worker/src/routes/__tests__/weekly-email.routes.test.ts, apps/api-worker/src/index.ts] -->
- [ ] 3.2 Email template for confirmation + weekly body in `apps/email-worker/src/templates.ts` (FI/EN, plain + HTML, disclaimer, src=weekly links, unsubscribe headers). Verify: template snapshot + lint tests. <!-- agent: platform-engineer.build, depends_on: [0.3, 2.1], touches: [apps/email-worker/src/templates.ts, apps/email-worker/src/weekly-email.ts, apps/email-worker/src/__tests__/**] -->
- [ ] 3.3 Cron `apps/api-worker/src/cron/weekly-price-email.ts` (design D4) and move `preference-digest` to `0 13 * * 4` running first in `cron/router.ts`; update `wrangler.jsonc` triggers and comment block in all environments. Verify: cron tests for idempotency, digest-dedupe, empty-content skip, chunk continuation. <!-- agent: platform-engineer.build, depends_on: [1.1, 2.1, 3.2], touches: [apps/api-worker/src/cron/weekly-price-email.ts, apps/api-worker/src/cron/router.ts, apps/api-worker/src/cron/__tests__/weekly-price-email.test.ts, apps/api-worker/wrangler.jsonc] -->
- [ ] 3.4 Retention: delete UNSUBSCRIBED weekly subscriptions after 30 days (retention sweep framework, chunked). Verify: retention tests. <!-- agent: platform-engineer.build, depends_on: [1.1], touches: [apps/api-worker/src/cron/retention-sweep.ts] -->

## 4. Frontend

- [ ] 4.1 `WeeklyEmailSignup` component (email, category checkboxes, consent text, states) placed on homepage, price-drop feed page, watchlist page, footer; confirm and unsubscribe pages under `app/[locale]/weekly-email/`; localized paths. Verify: component + page tests. <!-- agent: platform-engineer.build, depends_on: [3.1], touches: [apps/frontend/src/app/[locale]/components/WeeklyEmailSignup.tsx, apps/frontend/src/app/[locale]/components/WeeklyEmailSignup.test.tsx, apps/frontend/src/app/[locale]/weekly-email/**, apps/frontend/src/app/[locale]/page.tsx, apps/frontend/src/app/[locale]/components/SiteFooter.tsx, apps/frontend/src/lib/i18n/localized-paths.ts] -->
- [ ] 4.2 i18n `WeeklyEmail` namespace FI/EN, glossary entry "viikon hintakooste". Verify: parity + lint. <!-- agent: platform-engineer.fast, depends_on: [4.1], touches: [apps/frontend/src/messages/fi.json, apps/frontend/src/messages/en.json, docs/fi-copy-glossary.md] -->

## 5. Docs and verification

- [ ] 5.1 Update `ARCHITECTURE.md` (bindings, tables, cron), `RUNBOOK`/README email section, `cloudflare-email-service` notes on the two bindings. <!-- agent: platform-engineer.fast, depends_on: [0.2, 3.3], touches: [ARCHITECTURE.md, README.md] -->
- [ ] 5.2 Full checks; staging end-to-end: subscribe → confirm → manual sweep trigger → external inbox receives the email with working one-click unsubscribe. Record the result. <!-- agent: platform-engineer.fast, depends_on: [3.4, 4.2, 5.1], touches: [] -->
