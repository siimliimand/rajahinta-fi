# Tasks: tax-change-impact-preview

## 1. Domain

- [ ] 1.1 Pure `packages/core-domain/src/taxpreview/` (`previewConfirmedRateChange`, design D2) reusing the excise/container sub-engines and import-VAT logic, plus a versioned FI/EN disclaimer constant pair; tests for traceability, VAT on foreign sellers, unchanged container rule, rounding. Verify: `pnpm vitest run packages/core-domain/src/taxpreview`. <!-- agent: platform-engineer.build, depends_on: [], touches: [packages/core-domain/src/taxpreview/**, packages/core-domain/src/index.ts] -->

## 2. API

- [ ] 2.1 Availability resolution (design D1) + routes `GET /api/v1/products/:id/tax-change-preview` and `POST /api/v1/tax-change-preview/batch` in `apps/api-worker/src/routes/tax-preview.routes.ts`; registration; guards coverage; display-only compliance test. Verify: route tests incl. EXPECTED-only and no-future-rule paths. <!-- agent: platform-engineer.build, depends_on: [1.1], touches: [apps/api-worker/src/routes/tax-preview.routes.ts, apps/api-worker/src/routes/__tests__/tax-preview.routes.test.ts, apps/api-worker/src/index.ts] -->
- [ ] 2.2 Ops calendar-events read exposes the linked future rule version labels (or "no matching rule") for CONFIRMED excise events. Verify: ops route test. <!-- agent: platform-engineer.build, depends_on: [2.1], touches: [apps/api-worker/src/routes/calendar.routes.ts, apps/api-worker/src/routes/ops.routes.ts] -->

## 3. Notices

- [ ] 3.1 Add nullable `notice_key` + UNIQUE(alert_id, notice_key) to `alert_notifications` (next free migration) and repository support. Verify: repository tests. <!-- agent: platform-engineer.build, depends_on: [], touches: [packages/data-platform/src/d1/schema.ts, packages/data-platform/src/d1/migrations/**, packages/data-platform/src/repositories/d1/alert-notification.repository.ts] -->
- [ ] 3.2 Daily pre-change notice step (design D5) in `apps/api-worker/src/cron/tax-change-prenotice.ts`, dispatched from the hourly alert pattern with a once-per-day watermark; email template in `apps/email-worker/src/templates.ts`. Verify: cron tests (exactly-once, zero-delta skip, cooldown). <!-- agent: platform-engineer.build, depends_on: [2.1, 3.1], touches: [apps/api-worker/src/cron/tax-change-prenotice.ts, apps/api-worker/src/cron/router.ts, apps/api-worker/src/cron/__tests__/tax-change-prenotice.test.ts, apps/email-worker/src/templates.ts] -->

## 4. Frontend

- [ ] 4.1 Product page `TaxChangePreviewPanel` + favorites column + saved-basket delta line + calendar row typical-basket delta (design D4), with tests for available/unavailable. Verify: component tests. <!-- agent: platform-engineer.build, depends_on: [2.1], touches: [apps/frontend/src/app/[locale]/products/[id]/components/TaxChangePreviewPanel.tsx, apps/frontend/src/app/[locale]/products/[id]/page.tsx, apps/frontend/src/app/[locale]/account/favorites/page.tsx, apps/frontend/src/app/[locale]/account/saved-baskets/**, apps/frontend/src/app/[locale]/veromuutokset/**, apps/frontend/src/lib/api.ts, apps/frontend/src/lib/types.ts] -->
- [ ] 4.2 Ops calendar-events page shows the linkage indicator. <!-- agent: platform-engineer.build, depends_on: [2.2], touches: [apps/frontend/src/app/[locale]/ops/calendar-events/**] -->
- [ ] 4.3 i18n `TaxChangePreview` namespace FI/EN, lint clean. <!-- agent: platform-engineer.fast, depends_on: [4.1], touches: [apps/frontend/src/messages/fi.json, apps/frontend/src/messages/en.json] -->

## 5. Docs and verification

- [ ] 5.1 Update `ARCHITECTURE.md`, `docs/tax-source-mapping.md` (future-version seed procedure + calendar linkage). <!-- agent: platform-engineer.fast, depends_on: [3.2, 4.1], touches: [ARCHITECTURE.md, docs/tax-source-mapping.md] -->
- [ ] 5.2 Full checks; staging: seed a test future rule + CONFIRMED event, verify panel, batch, and a 14-day notice end-to-end; remove the test rows. <!-- agent: platform-engineer.fast, depends_on: [4.2, 4.3, 5.1], touches: [] -->
