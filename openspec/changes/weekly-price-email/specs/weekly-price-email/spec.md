## ADDED Requirements

### Requirement: User-facing email reaches the recipient

Email addressed to a user (verification, password reset, alerts, digests, newsletter, weekly email) SHALL be delivered to the recipient address the sender specifies. Operational alerts SHALL continue to be delivered only to the operator inbox through a separate binding. Before this change's subscriptions are offered publicly, a message sent from staging SHALL have been confirmed received at an external inbox.

#### Scenario: Verification email reaches the user

- **WHEN** a user registers with an external email address
- **THEN** the verification email is delivered to that address and not to the operator inbox

#### Scenario: Ops alert stays internal

- **WHEN** a freshness alert is sent
- **THEN** it is delivered only to the operator inbox

### Requirement: Separate double opt-in weekly subscription

A visitor SHALL be able to subscribe to the weekly price summary with an email address and optional category selection, without an account. The subscription SHALL become active only after the visitor confirms through a single-use link sent to that address. Its consent SHALL be stored separately from blog-newsletter consent and from account digest consent, and existing newsletter subscribers SHALL NOT be enrolled automatically. Every weekly email SHALL carry a one-click unsubscribe link and RFC 8058 List-Unsubscribe headers, and an unsubscribe SHALL take effect immediately.

#### Scenario: Unconfirmed subscription receives nothing

- **WHEN** the weekly sweep runs and a subscription is still PENDING
- **THEN** no intent row is written and no email is sent to it

#### Scenario: Newsletter subscriber is not enrolled

- **WHEN** an ACTIVE blog-newsletter subscriber has never subscribed to the weekly summary
- **THEN** the weekly sweep sends them nothing

#### Scenario: One-click unsubscribe

- **WHEN** a recipient's mail client posts the List-Unsubscribe one-click request
- **THEN** the subscription becomes UNSUBSCRIBED and no further weekly email is sent

### Requirement: Thursday cadence with weekly idempotency

The weekly email SHALL be sent on Thursdays, at most once per subscription per ISO week, through an intent log written before dispatch with the outcome marked after. A re-run in the same week SHALL skip subscriptions holding a pending or delivered intent for that week. An address that received the account preference digest in the same ISO week SHALL be skipped.

#### Scenario: Crash-safe re-run

- **WHEN** the sweep crashes after dispatch and re-runs the same week
- **THEN** already-intended subscriptions are skipped and nobody receives two weekly emails

#### Scenario: No double mail with the account digest

- **WHEN** an address received the account digest this ISO week and also holds an active weekly subscription
- **THEN** the weekly email is not sent to that address that week

### Requirement: Factual weekly content

Weekly email content SHALL consist only of: per selected category, the category minimum shelf price and the notable new low computed from daily summaries within seven days; up to three public confirmed price drops per category from the latest drop snapshot; the next price-change calendar event with its rhythm disclaimer when EXPECTED; and the price-index headline when one exists. Every figure SHALL cite its product and merchant or source, every link SHALL carry the `src=weekly` marker, and all text SHALL pass the content-policy lint in both locales. A subscription whose composed content is empty SHALL receive no email and no intent row.

#### Scenario: Empty week sends nothing

- **WHEN** none of a subscriber's categories has a fresh fact or drop
- **THEN** no email is sent and no intent row is written

#### Scenario: Every figure is cited and lint-clean

- **WHEN** a weekly email is composed for a subscriber following beer and spirits
- **THEN** every figure names its product and merchant or source, and every string passes the content-policy lint in the subscriber's locale

### Requirement: Subscription data erasure

A subscriber SHALL be able to have the subscription and its notification rows deleted by unsubscribing and requesting deletion through the contact path, and unsubscribed rows SHALL be deleted by the retention sweep after 30 days.

#### Scenario: Retention removes old unsubscribed rows

- **WHEN** the retention sweep runs and a subscription has been UNSUBSCRIBED for 31 days
- **THEN** the subscription and its notification rows are deleted
