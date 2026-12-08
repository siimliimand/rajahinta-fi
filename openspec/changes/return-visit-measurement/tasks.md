# Tasks: return-visit-measurement

## 1. Baseline

- [ ] 1.1 Confirm whether `NEXT_PUBLIC_FARO_URL` is set for the production frontend build and whether Faro receives events; record the result and, if absent, the owner's decision in `openspec/changes/return-visit-measurement/faro-status.md`. Do not change build variables without approval. <!-- agent: devops-engineer.fast, depends_on: [], touches: [openspec/changes/return-visit-measurement/faro-status.md] -->

## 2. API Worker

- [ ] 2.1 `recordUsage` helper with closed `UsageCounter` union and bucket helpers in `apps/api-worker/src/observability/usage.ts` (design D2) + label-closure test; document in `src/observability/METRICS.md`. Verify: observability tests. <!-- agent: platform-engineer.build, depends_on: [], touches: [apps/api-worker/src/observability/usage.ts, apps/api-worker/src/observability/__tests__/usage.test.ts, apps/api-worker/src/observability/METRICS.md] -->
- [ ] 2.2 `POST /api/v1/metrics/return` (service-binding-only: reject when not from the frontend binding header contract), closed src/pathGroup validation, AE write; guards coverage. Verify: route tests. <!-- agent: platform-engineer.build, depends_on: [2.1], touches: [apps/api-worker/src/routes/metrics.routes.ts, apps/api-worker/src/routes/__tests__/metrics.routes.test.ts, apps/api-worker/src/index.ts] -->
- [ ] 2.3 `ops_daily_counts` table + migration + daily step on `0 2 * * *` + ops read route. Verify: idempotency test. <!-- agent: platform-engineer.build, depends_on: [], touches: [packages/data-platform/src/d1/schema.ts, packages/data-platform/src/d1/migrations/**, apps/api-worker/src/cron/ops-daily-counts.ts, apps/api-worker/src/cron/router.ts, apps/api-worker/src/routes/ops.routes.ts] -->
- [ ] 2.4 Instrument existing return-relevant paths: alert creation by kind, alert/digest/newsletter sends by kind (send counters feed the click-through denominator). Verify: tests assert counter calls. <!-- agent: platform-engineer.build, depends_on: [2.1], touches: [apps/api-worker/src/routes/alerts.routes.ts, apps/api-worker/src/cron/price-alert-evaluation.ts, apps/api-worker/src/cron/preference-digest.ts] -->

## 3. Frontend

- [ ] 3.1 Route Handler `apps/frontend/src/app/r/[src]/route.ts` (design D1: validation, fire-and-forget service-binding call, 302, no-store, no-referrer) and middleware matcher exclusion for `/r/`. Verify: handler tests incl. open-redirect and metrics-failure cases. <!-- agent: platform-engineer.build, depends_on: [2.2], touches: [apps/frontend/src/app/r/**, apps/frontend/src/middleware.ts] -->
- [ ] 3.2 Rewrite existing email links (alert, digest, newsletter templates) to `/r/{src}?to=…`. Verify: template tests. <!-- agent: platform-engineer.build, depends_on: [3.1], touches: [apps/email-worker/src/templates.ts, apps/email-worker/src/preference-digest-email.ts] -->
- [ ] 3.3 Extend `FUNNEL_EVENTS` with the six events (MODIFIED spec) and add a helper test that attributes are closed enumerations; emitters are wired in each feature's own change. Verify: telemetry tests. <!-- agent: platform-engineer.build, depends_on: [], touches: [apps/frontend/src/lib/telemetry/funnel-events.ts, apps/frontend/src/lib/telemetry/__tests__/**] -->

## 4. Dashboard and docs

- [ ] 4.1 `infra/grafana/retention-dashboard.json` (design D5) with panel descriptions; ops console `ops/metrics` page reading daily counts. <!-- agent: devops-engineer.build, depends_on: [2.3, 2.4], touches: [infra/grafana/retention-dashboard.json, apps/frontend/src/app/[locale]/ops/metrics/**] -->
- [ ] 4.2 Update `ARCHITECTURE.md`, `ob-guardrails-project` analytics rule (extended event set, `/r/` redirect, no device storage for measurement), footer privacy copy if wording needs it. <!-- agent: platform-engineer.fast, depends_on: [3.1, 3.3], touches: [ARCHITECTURE.md, .agents/skills/ob-guardrails-project/SKILL.md, apps/frontend/src/messages/fi.json, apps/frontend/src/messages/en.json] -->
- [ ] 4.3 Full checks; staging: follow a `/r/weekly` link and confirm one AE point; first daily counts row present. Record the production baseline (first 7 days) in the change folder. <!-- agent: platform-engineer.fast, depends_on: [1.1, 3.2, 4.1, 4.2], touches: [] -->
