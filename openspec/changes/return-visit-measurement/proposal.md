# Proposal: return-visit-measurement

## Why

The goal of the retention roadmap is people coming back daily or weekly.
Today nobody can say whether they do. Analytics are deliberately
identity-free and session-scoped (Faro RUM, a closed four-event funnel),
there is no consent banner, and the analysis on 2026-12-07 could not
establish even how many accounts, alerts or subscribers exist. Without a
baseline and a weekly read-out, the other eight changes cannot be judged.

Owner decision (2026-12-07): **no device storage for measurement.** Under
Finnish rules (Traficom's interpretation of the ePrivacy provisions),
storing a "last visit" value on the device for analytics generally needs
consent. Returns are therefore measured only from signals that need no
storage: arrivals from our own messages, server-side usage counts of
return-oriented features, and cohort-level funnel events.

## What Changes

- **Message return redirect** `GET /r/{src}?to=/path`, served by the API
  Worker: it writes one Analytics Engine point `{src, message_kind,
  path_group}` and answers 302 to the same-origin path. `src` is a closed set
  `weekly | digest | alert | prenotice | push | pwa`. `to` must be a
  relative path. There is no identifier, no cookie, no pixel, and no open
  tracking. Weekly email, digest, alert and push links use it.
- **Server-side usage counters** (Analytics Engine, counts only): price-drop
  feed reads, watchlist batch reads (bucketed by id count, never ids),
  weekly-email confirmations/unsubscribes, sends per kind, push
  subscriptions created/removed, alerts created by kind.
- **Daily ops snapshot** of stock figures (counts only): accounts, verified
  accounts, active alerts by kind and channel, favorites, ACTIVE weekly
  subscriptions, newsletter subscribers, and push subscriptions. Stored in
  a small `ops_daily_counts` table so trends survive Analytics Engine
  retention.
- **Funnel event set extended** (Faro, still identity-free and
  session-scoped): `drops_viewed`, `watchlist_add`, `weekly_signup`,
  `push_enabled`, `occasion_viewed`, `index_viewed`.
- **Grafana "Paluu" dashboard** (provisioned in `infra/grafana`): weekly
  message click-through (clicks ÷ sends per kind), feature usage trends,
  stock trends, and a written definition of each panel.
- **Verify Faro is configured in production** (build variables). If not,
  set it (an owner-approved configuration change) so the funnel events
  exist at all.

## Capabilities

### New Capabilities

- `return-measurement`: message return redirect, usage counters, daily
  stock counts, and the retention dashboard.

### Modified Capabilities

- `deployment-observability`: "Real-user monitoring and funnel events"
  extends the closed funnel event set.

## Non-goals

- Per-user tracking, fingerprinting, open-tracking pixels, or device
  storage for analytics.
- Consent management platform.
- Using any measurement as an input to calculations, ranking or content
  selection.

## Ordering

Ship this **first**: the baseline must exist before the drops feed,
watchlist and emails launch, or their effect is unmeasurable. The `/r/`
redirect and stock counts do not depend on any other change. The counters
for not-yet-built features are added in their own changes using the
helper introduced here.

## Impact

api-worker (redirect route, metrics helper, daily counts cron step,
table), frontend (funnel event union, emitters), infra/grafana (dashboard),
docs (METRICS.md, privacy copy).
