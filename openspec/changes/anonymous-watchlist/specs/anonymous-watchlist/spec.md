## ADDED Requirements

### Requirement: Browser-stored watchlist

A visitor SHALL be able to add products to a watchlist stored only in the visitor's browser, without an account. The watchlist SHALL hold at most 50 entries; an add beyond the cap SHALL be refused with a visible message. Each entry SHALL record the product id, the day added, the price observed at add, and the last-seen price and day. The watchlist SHALL never be transmitted to the server as a list, and SHALL NOT be read by any analytics or telemetry code. When browser storage is unavailable the watchlist controls SHALL be hidden and no error SHALL be shown.

#### Scenario: Add without an account

- **WHEN** a signed-out visitor adds a product to the watchlist
- **THEN** the entry is stored in the browser with the current price and today's date, and no server write occurs

#### Scenario: Cap enforced

- **WHEN** a visitor with 50 entries adds another product
- **THEN** the add is refused with a message naming the 50-entry limit

#### Scenario: Storage unavailable

- **WHEN** browser storage throws on access
- **THEN** watchlist controls are not rendered and the page works normally

### Requirement: Batch current-price read

The API SHALL provide a public read accepting 1 to 50 unique product ids and returning, per id, the current best fresh in-stock price selected by the same rule as the product page, the latest daily product-wide close with its day, and the 90-day window-low flag. Ids that are unknown or held from listings SHALL be returned as unavailable rather than failing the request. The read SHALL be behind the API age gate and rate limiting and SHALL store nothing.

#### Scenario: Mixed known and unknown ids

- **WHEN** the read is called with two listed ids and one unknown id
- **THEN** it answers 200 with two priced rows and one row marked unavailable

#### Scenario: Too many ids rejected

- **WHEN** the read is called with 51 ids
- **THEN** it answers 400 naming the 50-id limit

### Requirement: Since-last-visit comparison

The watchlist page and the homepage watchlist strip SHALL compare each entry's current best price with its last-seen price and SHALL state how many entries are lower. The last-seen values SHALL be updated only when the visitor views the watchlist page or dismisses the homepage strip. The homepage strip SHALL render nothing when the watchlist is empty.

#### Scenario: Returning visitor sees cheaper entries

- **WHEN** a visitor whose watchlist holds three entries with last-seen prices returns and two now have lower current prices
- **THEN** the homepage strip states that two watched products are cheaper since the last visit and links to the watchlist page

#### Scenario: Homepage visit does not reset the comparison

- **WHEN** the visitor leaves the homepage without opening the watchlist page or dismissing the strip
- **THEN** the stored last-seen prices are unchanged

### Requirement: Watchlist page

The site SHALL serve a localized watchlist page (`/seuratut`, English `/en/watchlist`) listing each entry with the current price or an explicit no-current-price state, the change since added, the change since the last visit, a remove control, a clear-all control, and a statement that the list is stored only in this browser.

#### Scenario: Entry without a current price

- **WHEN** an entry's product has no fresh in-stock offer
- **THEN** the row shows a no-current-price state and no change figure

### Requirement: Import into account favorites

A signed-in visitor with watchlist entries SHALL be offered an import into account favorites. The import SHALL create favorites through the existing favorites API, SHALL treat an already-favorited product as imported, and SHALL stop at the account favorites cap with a message. The import SHALL NOT remove local entries.

#### Scenario: Import stops at the cap

- **WHEN** a signed-in visitor with 98 favorites imports 5 watchlist entries
- **THEN** two favorites are created and the visitor is told the cap was reached
