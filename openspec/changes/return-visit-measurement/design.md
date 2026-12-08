# Design: return-visit-measurement

## Context

- `apps/api-worker/src/observability/metrics.ts` writes Analytics Engine
  points to the `METRICS` binding (per-environment datasets). AE sampling
  applies, and queries use `_sample_interval`.
- The frontend has no AE binding. Faro is build-time configured (presence
  of `NEXT_PUBLIC_FARO_URL`). Production presence is unverified.
- `FUNNEL_EVENTS` is a closed `as const` union in
  `apps/frontend/src/lib/telemetry/funnel-events.ts`.
- Outbound click counting (`/api/v1/outbound/:offerId`) is the precedent
  for a counting redirect.

## Decisions

### D1. Return redirect

Route `GET /r/:src` on the **frontend** host is required so that links
look first-party. Implementation: the frontend middleware matcher excludes
`/r/*`, and a frontend Route Handler `app/r/[src]/route.ts` forwards one
fire-and-forget call to the API Worker via the `API_WORKER` service binding
(`POST /api/v1/metrics/return` with `{src, kind, pathGroup}`), then
returns a 302 to `to`. Validation: `src` in the closed set, otherwise 302
to `/` without counting. `to` must match `^/(?!/)[^\s]*$` and be at most
512 chars, otherwise `/`. `pathGroup` is the first path segment mapped to a
closed set (`product | price-drops | watchlist | occasions | index |
calendar | home | other`), so no product ids reach metrics. The
redirect never fails because of metrics (errors are swallowed). Response:
`Cache-Control: no-store`, `Referrer-Policy: no-referrer`.

### D2. Counter helper

`recordUsage(env, name: UsageCounter, labels: closed record)`, where
`UsageCounter` is a closed union. Labels are only enumerations or small
buckets (e.g. watchlist id-count bucket `1 | 2-5 | 6-20 | 21-50`). A unit
test asserts that no label value can be a free string.

### D3. Daily stock counts

`ops_daily_counts(day, metric, value)` with UNIQUE(day, metric). It is
written once per day by a step on the existing `0 2 * * *` pattern and
retained indefinitely (one row per metric per day). The metric names are
a closed set. It is read by an ops route and the Grafana JSON API data
source, or by the ops console page `ops/metrics`.

### D4. Funnel events

The closed union is extended with the six events. Each is emitted exactly
once at its success point (feed rendered with ≥ 1 row; watchlist add
succeeded; weekly confirm page success; push subscription stored;
occasion page rendered; index page rendered). Attributes are limited to
closed enumerations (e.g. `category`), with no ids.

### D5. Dashboard

`infra/grafana/retention-dashboard.json`: panels for weekly click-through
by src (AE: returns ÷ sends from the send counters), daily feature usage,
daily stock trends, and Faro cohort panel "sessions on distinct days"
(Faro's own cohort view, no ids). Each panel description states its
definition and known blind spots (sampling, blocked JS, no device
storage).

### D6. Faro production check

Task 1.1 confirms the production build variable. If it is absent, the
owner decides whether to enable it. The footer copy already describes
anonymous session analytics, so enabling it changes no promise.

## Risks

- Without device storage, organic returns (bookmark, typed URL) are not
  distinguishable from new visits. This is accepted and documented as the
  dashboard's main blind spot. Feature-usage trends (watchlist reads,
  drops reads) serve as the proxy.
