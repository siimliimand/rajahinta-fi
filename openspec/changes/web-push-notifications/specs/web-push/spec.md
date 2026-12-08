## ADDED Requirements

### Requirement: Installable app shell without offline caching

The site SHALL serve a web app manifest and a service worker that handles only push display and notification clicks. The service worker SHALL NOT intercept fetches or cache responses. The service worker SHALL be registered only when a signed-in user enables push notifications.

#### Scenario: No fetch interception

- **WHEN** the service worker is installed and the user navigates the site
- **THEN** every request is served by the network path exactly as without the service worker

### Requirement: Account-scoped push subscriptions

A signed-in user SHALL be able to enable push on up to 5 devices after an explicit in-page action that precedes the browser permission prompt; the permission prompt SHALL never appear on page load. Subscriptions SHALL be stored per account, upserted by endpoint, removable by the user, and deleted with the account.

#### Scenario: Permission prompt only after user action

- **WHEN** a signed-in user opens the alerts page
- **THEN** no browser permission prompt appears until the user activates the enable control

#### Scenario: Device cap

- **WHEN** an account with 5 subscriptions adds a sixth device
- **THEN** the API answers 400 naming the 5-device limit

#### Scenario: Erasure cascades

- **WHEN** an account is deleted
- **THEN** its push subscriptions are deleted

### Requirement: Standards-compliant encrypted delivery

Push messages SHALL be encrypted per RFC 8291 (aes128gcm) and authenticated with VAPID per RFC 8292, using only platform WebCrypto. The implementation SHALL reproduce the RFC 8291 test vector. VAPID private keys SHALL be stored only as Worker secrets.

#### Scenario: RFC test vector

- **WHEN** the encryption module runs with the RFC 8291 Appendix A inputs
- **THEN** its output equals the RFC's expected ciphertext

### Requirement: Subscription hygiene

A push service response of 404 or 410 SHALL delete the corresponding subscription. A notification whose account has no remaining subscriptions SHALL be recorded as failed with reason `NO_PUSH_SUBSCRIPTION`.

#### Scenario: Expired endpoint removed

- **WHEN** the push service answers 410 for a subscription
- **THEN** that subscription is deleted and other devices of the account still receive the notification

### Requirement: Factual push content

Push notification text SHALL state the product, the observed figure and the alert condition, SHALL pass the content-policy lint, and SHALL open a same-origin product page carrying the `src=push` marker.

#### Scenario: Tap opens the product

- **WHEN** a user taps a price-alert push notification
- **THEN** the product page opens with the `src=push` marker
