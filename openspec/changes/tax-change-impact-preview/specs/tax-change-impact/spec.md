## ADDED Requirements

### Requirement: Confirmed-future-rate preview

The system SHALL compute a tax-change impact preview for a product only when a published CONFIRMED Finnish excise-change calendar event has a future exact date and the product's category has a confirmed tax rule version effective on that date that differs from today's version. The preview SHALL hold today's foreign price and transport cost constant, SHALL recompute excise, container duty and, for foreign sellers, import VAT under the future rule versions, and SHALL return the current and future landed cost, their difference, both rule version labels, the effective date, and the stated assumptions. When the conditions are not met, the result SHALL be unavailable with reason `NO_CONFIRMED_FUTURE_RATE`. The preview SHALL write no calculation record.

#### Scenario: Preview with a confirmed future rate

- **WHEN** a CONFIRMED excise event is dated 1 January and the beer excise rule effective that day differs from today's
- **THEN** a beer product's preview returns current and future landed cost, the difference, both version labels, and the assumptions FOREIGN_PRICE_HELD and TRANSPORT_HELD

#### Scenario: Expected event yields no preview

- **WHEN** the only upcoming excise event is EXPECTED
- **THEN** the preview is unavailable with reason NO_CONFIRMED_FUTURE_RATE

#### Scenario: Every figure traceable

- **WHEN** a preview is returned
- **THEN** it names the rule versions and inputs that produced each figure

### Requirement: Preview surfaces are factual and display-only

The product page, favorites page, saved baskets and calendar page SHALL show the preview only when it is available, with the effective date, the official source link, the difference, and a versioned disclaimer stating the held assumptions. Copy SHALL pass the content-policy lint in both locales and SHALL contain no purchase-timing advice. No preview figure SHALL be an input to any calculation, ranking, basket optimization, or savings result, and showing it on the favorites page SHALL NOT create any notification.

#### Scenario: No timing advice

- **WHEN** the preview panel strings are linted
- **THEN** they pass the content-policy lint and contain no buy-now or buy-before phrasing

#### Scenario: Unavailable preview renders nothing

- **WHEN** a product's preview is unavailable
- **THEN** no preview panel or column value is shown for it
