## ADDED Requirements

### Requirement: Occasion records as closed-vocabulary dated data

The system SHALL store seasonal occasions with a slug from the closed set `pikkujoulut | joulu | uusivuosi | vappu | ylioppilasjuhlat | juhannus | rapujuhlat`, a year, a start and end date, Finnish and English title and summary, an optional event-calculator profile, an optional curated-list slug, and a set of canonical categories. Slugs outside the set, or rows missing either locale's text, SHALL be rejected at the persistence boundary. Operators SHALL create, update and publish occasions through the ops console behind the ops access guard, and every change SHALL be recorded in the audit trail. Only PUBLISHED occasions SHALL be served publicly.

#### Scenario: Unknown slug rejected

- **WHEN** an occasion with slug "halloween" is created
- **THEN** the persistence boundary rejects it naming the valid slugs

#### Scenario: Draft occasion not public

- **WHEN** an occasion is stored as DRAFT
- **THEN** the public occasion read does not return it

### Requirement: Occasion page

The site SHALL serve a localized page per occasion slug (`/juhlat/{slug}`, English `/en/occasions/{slug}`) for the next published instance not yet ended. The page SHALL show the days until the occasion (or that it is ongoing), a link into the event calculator with the occasion's profile, public price drops and observed Alko differences limited to the occasion's categories, the linked curated list when set, the next price-change calendar event, and a weekly-email signup. Each section SHALL degrade independently when its read fails. All copy SHALL pass the content-policy lint in both locales and SHALL contain no purchase advice.

#### Scenario: Countdown before the occasion

- **WHEN** the juhannus page is opened 12 days before the published date
- **THEN** it states 12 days remain and links to the event calculator with the juhannus profile

#### Scenario: One failing section does not break the page

- **WHEN** the price-drop read fails while the page renders
- **THEN** the price-drop section is hidden and every other section renders

### Requirement: Occasions hub and homepage strip

The site SHALL serve an occasions hub listing published upcoming occasions in date order. The homepage SHALL show a single strip naming the earliest published occasion that is ongoing or starts within 45 days, with its date and days remaining, linking to its page. No strip SHALL render when none qualifies.

#### Scenario: No occasion near

- **WHEN** no published occasion starts within 45 days
- **THEN** the homepage renders no occasion strip

### Requirement: Occasion event profiles

The event calculator SHALL accept the profiles `pikkujoulut`, `joulu` and `uusivuosi`. Their consumption norms SHALL follow the existing norms governance (source citation, confirmation before publication). Until a profile has published norms, selecting it SHALL produce the existing no-published-norms result, never fabricated quantities.

#### Scenario: Unpublished profile

- **WHEN** the event calculator is opened with `?occasion=pikkujoulut` before its norms are published
- **THEN** it shows the no-published-norms state and no quantities

### Requirement: Merchant-stated delivery terms

The system SHALL store each merchant's stated delivery time to Finland as minimum and maximum business days with a mandatory source URL and observed date, appended rather than overwritten, and SHALL use only rows an operator has confirmed through an audited action. A merchant without a confirmed row SHALL be shown as having no confirmed delivery time.

#### Scenario: Unconfirmed terms unused

- **WHEN** a merchant's only delivery-terms row is PENDING
- **THEN** no order-by date is shown for that merchant and the page states that the delivery time is not confirmed

### Requirement: Order-by dates from stated delivery times

For a published occasion and a merchant with confirmed delivery terms, the system SHALL compute the latest order day such that the merchant's stated maximum business days, counted over Monday-to-Friday days excluding public holidays of Finland and the merchant's country from a versioned holiday dataset, end before the occasion's start date. The computation SHALL be pure. Every displayed order-by date SHALL state that it derives from the merchant's stated delivery time and is not a delivery guarantee.

#### Scenario: Holidays are skipped

- **WHEN** an occasion starts on 24 December 2026 and a merchant states at most 5 business days
- **THEN** the order-by date skips weekends and listed public holidays and the date is shown with the merchant-statement disclaimer
