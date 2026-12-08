# Tasks: web-push-notifications

## 1. Crypto and sender

- [ ] 1.1 `apps/api-worker/src/push/{vapid,encrypt,send}.ts` per design D1 using WebCrypto only; tests reproducing the RFC 8291 Appendix A vector and VAPID JWT structure; no new dependency in any `package.json`. Verify: `pnpm vitest run apps/api-worker/src/push`. <!-- agent: platform-engineer.build, depends_on: [], touches: [apps/api-worker/src/push/**] -->

## 2. Data layer

- [ ] 2.1 `pushSubscriptions` table, `price_alerts.channel` column, and `alert_notifications` channel CHECK widening via table-rebuild migration (design D2); repository for subscriptions (cap 5, upsert by endpoint, delete by endpoint, list by account). Rehearse the migration on a staging data copy and record row counts. Verify: migration + repository tests. <!-- agent: platform-engineer.build, depends_on: [], touches: [packages/data-platform/src/d1/schema.ts, packages/data-platform/src/d1/migrations/**, packages/data-platform/src/repositories/d1/push-subscription.repository.ts, packages/data-platform/src/repositories/d1/price-alert.repository.ts, packages/data-platform/src/repositories/d1/alert-notification.repository.ts] -->

## 3. API and delivery

- [ ] 3.1 Routes (design D5): push subscription POST/DELETE, `GET /api/v1/push/public-key`, alert `channel` on create/patch; guards coverage. Verify: route tests incl. auth + cap. <!-- agent: platform-engineer.build, depends_on: [2.1], touches: [apps/api-worker/src/routes/push.routes.ts, apps/api-worker/src/routes/alerts.routes.ts, apps/api-worker/src/routes/__tests__/push.routes.test.ts, apps/api-worker/src/index.ts] -->
- [ ] 3.2 Channel-aware dispatch (design D3) in `price-alert-evaluation.ts`, `tax-change-alert-evaluation.ts`, and the pre-change notice step when present; 404/410 hygiene; counters. Verify: cron tests for email/push/both, retry exactly-once, 410 deletion, NO_PUSH_SUBSCRIPTION. <!-- agent: platform-engineer.build, depends_on: [1.1, 2.1], touches: [apps/api-worker/src/cron/price-alert-evaluation.ts, apps/api-worker/src/cron/tax-change-alert-evaluation.ts, apps/api-worker/src/cron/__tests__/**] -->
- [ ] 3.3 Document the `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY`/`VAPID_SUBJECT` secrets and vars in `apps/api-worker/wrangler.jsonc` comments and `env.ts`; generate keys per environment only after owner approval (never committed). <!-- agent: devops-engineer.fast, depends_on: [1.1], touches: [apps/api-worker/wrangler.jsonc, apps/api-worker/src/env.ts] -->

## 4. Frontend

- [ ] 4.1 `public/manifest.webmanifest`, icons, `public/sw.js` (push + notificationclick only, no fetch handler; design D4), manifest link in the per-tree root layouts via shared chrome. Verify: unit test of sw handlers in a worker-like harness; Lighthouse installability check on staging. <!-- agent: platform-engineer.build, depends_on: [], touches: [apps/frontend/public/manifest.webmanifest, apps/frontend/public/sw.js, apps/frontend/public/icons/**, apps/frontend/src/app/_chrome/**] -->
- [ ] 4.2 Alerts page push controls: enable (register SW → permission → subscribe → POST), disable, iOS install hint, per-alert channel selector. Verify: component tests incl. "no prompt on load". <!-- agent: platform-engineer.build, depends_on: [3.1, 4.1], touches: [apps/frontend/src/app/[locale]/account/alerts/**, apps/frontend/src/lib/push/**, apps/frontend/src/lib/api.ts, apps/frontend/src/lib/types.ts] -->
- [ ] 4.3 i18n `Push` namespace FI/EN, lint clean. <!-- agent: platform-engineer.fast, depends_on: [4.2], touches: [apps/frontend/src/messages/fi.json, apps/frontend/src/messages/en.json] -->

## 5. Docs and verification

- [ ] 5.1 `ARCHITECTURE.md` (push path, table, secrets), README, privacy copy on alerts page. <!-- agent: platform-engineer.fast, depends_on: [3.2, 4.2], touches: [ARCHITECTURE.md, README.md] -->
- [ ] 5.2 Full checks; staging device test on Android Chrome and iOS installed PWA, recorded in the change folder. <!-- agent: platform-engineer.fast, depends_on: [3.3, 4.3, 5.1], touches: [] -->
