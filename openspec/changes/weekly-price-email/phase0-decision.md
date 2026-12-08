# Phase 0 — user-deliverable email: findings and decision

Date: 2026-12-07. Owner approval for the email deployment configuration
change: given 2026-12-07 (see proposal "Owner decisions").

## Findings (task 0.1)

Source: Cloudflare Email Service docs (send-bindings, workers-api, headers,
limits, pricing, domains), read 2026-12-07.

- A `send_email` binding with **no restriction attribute** reaches **any
  recipient** on **Workers Paid** when the sender domain is **onboarded to
  Email Sending**. On Workers Free, only verified destination addresses.
  Refusals: `E_RECIPIENT_PLAN_RESTRICTED` (plan), `E_RECIPIENT_NOT_ALLOWED`
  (binding restriction, or unverified recipient when the domain is not
  onboarded to Email Sending), `E_SENDER_DOMAIN_NOT_AVAILABLE`,
  `E_EMAIL_SENDING_NOT_READY`.
- Workers Paid: satisfied in practice (the API Worker uses Queues,
  Workflows and 9 cron triggers).
- Pricing: 3,000 emails/month included on Paid, then $0.35 per 1,000. Sends
  to verified destination addresses are free and uncounted. A conservative
  daily quota applies to new senders and grows with reputation
  (`E_DAILY_LIMIT_EXCEEDED`).
- Workers API message field is `replyTo` (camelCase). The worker sent
  `reply_to`, which is now fixed. `headers` supports `List-Unsubscribe` and
  `List-Unsubscribe-Post` (must be exactly `List-Unsubscribe=One-Click`,
  HTTPS URI required).

## Blocking finding: rajahinta.fi is NOT onboarded to Email Sending

Public DNS (1.1.1.1 and 8.8.8.8, 2026-12-07):

| Record | Expected after Email Sending onboarding | Found |
|---|---|---|
| `MX cf-bounce.rajahinta.fi` | route1/2/3.mx.cloudflare.net | **absent** |
| `TXT cf-bounce.rajahinta.fi` | `v=spf1 include:_spf.mx.cloudflare.net ~all` | **absent** |
| `TXT cf-bounce._domainkey.rajahinta.fi` | DKIM key | **absent** |
| `TXT _dmarc.rajahinta.fi` | `v=DMARC1; p=reject;` (added if none) | **absent** |
| root MX / SPF / `cf2024-1._domainkey` | Email Routing records | present |

Only Email Routing is configured. That explains why the binding has been
pinned to the verified operator inbox: without Email Sending, unverified
recipients are refused. Removing the pin alone would make every user email
fail with `E_RECIPIENT_NOT_ALLOWED`.

## Decision

Option 1 (Cloudflare Email Service). The code and config are prepared on
`feature/weekly-price-email`:
- `EMAIL` is unrestricted in staging and production, and stays pinned in
  the default and dev environments.
- `OPS_EMAIL` is pinned to the operator inbox in every environment.
  `stream: "ops"` mail goes only through it and fails closed without it.
- Freshness alerts are sent with `stream: "ops"`.
- Refusals are logged with the Email Service error code.

**Deploy order (do not reorder):**
1. Owner onboards rajahinta.fi in the dashboard: Compute → Email Service →
   Email Sending → add domain. Rajahinta.fi has no other sender, so the
   auto-added `p=reject` DMARC policy is appropriate. Wait for the
   `cf-bounce` records to resolve.
2. Deploy the email worker to **staging**. Send a test (e.g. register a
   staging account) to an external, non-verified inbox and confirm
   delivery plus SPF/DKIM/DMARC pass in the received headers.
3. Deploy the email worker to **production**.

Until step 1, the unrestricted config must not be deployed to production:
user mail would fail instead of reaching the operator inbox.
