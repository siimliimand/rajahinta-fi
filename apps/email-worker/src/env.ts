/**
 * Environment bindings for the email Worker (migrate-to-cloudflare task 5.3).
 *
 * Kept as plain interfaces (no `@cloudflare/workers-types` coupling in the
 * domain of this app) so unit tests can construct fakes without the Workers
 * runtime.
 *
 * @module env
 */

/**
 * Structured message the Cloudflare Email Service `send_email` binding
 * consumes (Workers API `EmailMessageBuilder`: camelCase `replyTo`, custom
 * `headers` limited to the Email Service allowlist — List-Unsubscribe and
 * List-Unsubscribe-Post are on it; a disallowed header rejects the whole
 * send with E_HEADER_NOT_ALLOWED).
 */
export interface SendEmailBindingMessage {
  readonly from: string;
  readonly to: string;
  readonly subject: string;
  readonly text?: string;
  readonly html?: string;
  readonly replyTo?: string;
  readonly headers?: Readonly<Record<string, string>>;
}

/** Shape of the `send_email` binding under key `EMAIL` in wrangler.jsonc. */
export interface SendEmailBinding {
  send(message: SendEmailBindingMessage): Promise<unknown>;
}

/** Bindings and config the Worker reads from the request environment. */
export interface WorkerEnv {
  /**
   * User-mail `send_email` binding (SPF/DKIM managed by Cloudflare). In
   * staging and production it carries no recipient restriction, so mail
   * reaches the address the caller names (Workers Paid + a domain onboarded
   * to Email Sending — change weekly-price-email, phase 0).
   */
  readonly EMAIL: SendEmailBinding;
  /**
   * Operator-only binding, pinned by `destination_address` to the operator
   * inbox in every environment. Requests on the `ops` stream are sent
   * ONLY through this binding, so operational mail can never reach any
   * other address even if a caller misnames the recipient. Absent → ops
   * sends fail closed with 503.
   */
  readonly OPS_EMAIL?: SendEmailBinding;
  /**
   * Shared secret required in the `X-Email-Send-Secret` request header.
   * Worker Secret — set per environment via `wrangler secret put`; never a
   * committed var and never defaulted.
   */
  readonly EMAIL_SEND_SECRET: string;
  /**
   * Verified sender address used as the MIME `From` header. Must live on the
   * domain verified in Cloudflare Email Service (see RUNBOOK.md).
   */
  readonly EMAIL_FROM: string;
  /**
   * Frontend origin the mailed links point at — the digest footer's
   * `/onboarding` consent-change link. Same convention and fallback as the
   * API Worker's `APP_PUBLIC_URL` reads: an optional plain var (never a
   * secret); unset composes against the production origin.
   */
  readonly APP_PUBLIC_URL?: string;
}
