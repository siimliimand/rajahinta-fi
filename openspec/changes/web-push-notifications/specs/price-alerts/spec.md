## MODIFIED Requirements

### Requirement: Delivery through the email Worker with an intent log

Each alert SHALL carry a delivery channel of `email`, `push`, or `both`, defaulting to `email`. Alert emails SHALL be dispatched through the existing email Worker send path, and alert pushes through the push sender. The system SHALL write an `alertNotifications` row per channel before sending and mark the outcome after, so a retried evaluation cannot double-send a notification whose row is already marked delivered. One trigger SHALL produce at most one notification per channel.

#### Scenario: Crash-safe delivery

- **WHEN** the evaluation job retries after a failure mid-delivery
- **THEN** notifications already marked delivered SHALL be skipped and no duplicate email or push SHALL be sent for the same trigger

#### Scenario: Both channels

- **WHEN** an alert with channel `both` triggers
- **THEN** one email intent and one push intent are written and each is delivered at most once

#### Scenario: Default channel unchanged

- **WHEN** an existing alert created before this change triggers
- **THEN** it is delivered by email exactly as before
