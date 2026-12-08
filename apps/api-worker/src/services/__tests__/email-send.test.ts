/**
 * dispatchEmailToWorker body contract (change weekly-price-email, phase 0):
 * `stream` and `unsubscribeUrl` pass through only when set, so existing
 * user-mail callers keep their byte-identical request body.
 *
 * @module email-send.test
 */

import { describe, expect, it, vi } from 'vitest';
import { dispatchEmailToWorker } from '../email-send';

function bindingTarget() {
  const fetch = vi.fn(async () => new Response(null, { status: 202 }));
  return { fetch, target: { binding: { fetch } as unknown as Fetcher, sendSecret: 's' } };
}

async function sentBody(fetch: ReturnType<typeof bindingTarget>['fetch']): Promise<unknown> {
  const request = (fetch.mock.calls[0] as unknown as [Request])[0];
  return JSON.parse(await request.text());
}

describe('dispatchEmailToWorker', () => {
  it('omits stream and unsubscribeUrl when the caller does not set them', async () => {
    const { fetch, target } = bindingTarget();
    await dispatchEmailToWorker(target, { to: 'a@example.com', subject: 's', text: 't' });
    expect(await sentBody(fetch)).toEqual({ to: 'a@example.com', subject: 's', text: 't' });
  });

  it('passes stream and unsubscribeUrl through', async () => {
    const { fetch, target } = bindingTarget();
    await dispatchEmailToWorker(target, {
      to: 'a@example.com',
      subject: 's',
      text: 't',
      stream: 'ops',
      unsubscribeUrl: 'https://rajahinta.fi/u?token=x',
    });
    expect(await sentBody(fetch)).toEqual({
      to: 'a@example.com',
      subject: 's',
      text: 't',
      stream: 'ops',
      unsubscribeUrl: 'https://rajahinta.fi/u?token=x',
    });
  });
});
