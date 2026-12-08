## ADDED Requirements

### Requirement: Identity-free message return redirect

The site SHALL provide a first-party redirect for links in its own messages that records one count per arrival labelled with the message source from the closed set `weekly | digest | alert | prenotice | push | pwa` and a destination group from a closed set, and then redirects to the requested same-origin relative path. The redirect SHALL NOT set cookies, SHALL NOT store anything on the device, SHALL NOT record any identifier, product id, or full path, and SHALL redirect even when counting fails. A target that is not a same-origin relative path SHALL redirect to the homepage.

#### Scenario: Counted return

- **WHEN** a recipient follows `/r/weekly?to=/hinnanlaskut`
- **THEN** one arrival is counted with source weekly and destination group price-drops, and the response is a 302 to `/hinnanlaskut` with no cookie set

#### Scenario: Open redirect refused

- **WHEN** the redirect is requested with `to=//evil.example`
- **THEN** it redirects to the homepage

#### Scenario: Metrics failure does not break the link

- **WHEN** the metrics write fails
- **THEN** the visitor is still redirected to the requested path

### Requirement: Usage counters with closed labels

Return-oriented features SHALL record usage counts through a single helper whose counter names and label values are closed enumerations or numeric buckets. No counter SHALL carry an account id, email, product id, or free-text value.

#### Scenario: Watchlist read counted without ids

- **WHEN** a watchlist batch price read with 7 ids is served
- **THEN** one count is recorded with the id-count bucket 6-20 and no ids

### Requirement: Daily stock counts

The system SHALL record once per day the counts of accounts, verified accounts, active alerts by kind and channel, favorites, active weekly subscriptions, newsletter subscribers, and push subscriptions, keyed by day and metric, and SHALL expose them to operators only.

#### Scenario: Idempotent daily write

- **WHEN** the daily step runs twice on the same day
- **THEN** each metric has exactly one row for that day

### Requirement: Retention dashboard

The repository SHALL provision a dashboard presenting message click-through by source, feature usage trends, and stock trends, where every panel states its definition and its blind spots.

#### Scenario: Panel definitions present

- **WHEN** the dashboard is provisioned
- **THEN** every panel has a description stating what it counts and what it cannot see
