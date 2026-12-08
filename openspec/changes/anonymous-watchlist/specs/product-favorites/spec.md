## MODIFIED Requirements

### Requirement: Sign-in gating through the login modal

A signed-out favorite tap SHALL add the product to the browser-stored watchlist and show an inline confirmation that offers saving to an account; it SHALL NOT navigate away from the page. Choosing to save to an account SHALL open the login modal, and a successful sign-in through the modal SHALL complete the pending favorite from held state without further user action. The modal's failure states SHALL mirror the login page's handling (uniform 401 for unknown email or wrong password, 429 for the AUTH rate limit). Register and forgot-password affordances in the modal SHALL navigate to their existing pages.

#### Scenario: Signed-out tap saves to the browser watchlist

- **WHEN** a signed-out visitor taps the favorite heart on a product page
- **THEN** the product is added to the browser-stored watchlist, an inline confirmation offers saving to an account, and no navigation occurs

#### Scenario: Save-to-account opens the modal

- **WHEN** the visitor chooses to save to an account from the inline confirmation
- **THEN** the login modal opens

#### Scenario: Successful login completes the favorite

- **WHEN** the visitor signs in through the modal after choosing to save to an account
- **THEN** the modal closes and the pending favorite is created, with the heart shown active

#### Scenario: Failed login stays in the modal

- **WHEN** sign-in through the modal fails with 401 or 429
- **THEN** the modal shows the same failure message as the login page and stays open
