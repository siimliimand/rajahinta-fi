## ADDED Requirements

### Requirement: Pre-change notices for tax-change alerts

An active TAX_CHANGE alert whose product has an available confirmed-future-rate preview with a non-zero difference SHALL receive one notice 14 days and one notice 3 days before the effective date. Each notice SHALL be delivered at most once per alert, calendar event and offset, through the alert intent log, and SHALL respect the existing 24-hour notification limit. The notice SHALL cite the calendar event's official source, both rule versions, and the preview's assumptions, and SHALL pass the content-policy lint. No new alert kind SHALL be introduced.

#### Scenario: Notice sent once at 14 days

- **WHEN** the daily step runs on two consecutive days that both resolve to 14 days before the effective date
- **THEN** exactly one 14-day notice is delivered for the alert

#### Scenario: Zero difference sends nothing

- **WHEN** the future rule leaves a product's landed cost unchanged
- **THEN** no pre-change notice is sent for that product's alerts
