/**
 * Stream routing + one-click unsubscribe (change weekly-price-email,
 * tasks 0.2/0.3): user mail goes through the unrestricted `EMAIL` binding,
 * `ops` mail ONLY through the operator-pinned `OPS_EMAIL` binding (fail
 * closed when absent), and an `unsubscribeUrl` becomes the RFC 2369 /
 * RFC 8058 List-Unsubscribe header pair on the Email Service message.
 *
 * @module stream-routing.test
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { createEmailWorkerApp, SEND_SECRET_HEADER } from '../app';
import { buildMimeMessage, LIST_UNSUBSCRIBE_POST_VALUE } from '../mime';
import { parseSendEmailRequest } from '../validation';
import type { SendEmailBinding, SendEmailBindingMessage, WorkerEnv } from '../env';

const SECRET = 'stream-routing-secret';

function recordingBinding(
  impl: () => Promise<unknown> = async () => ({ messageId: 'cf-id' }),
): { binding: SendEmailBinding; calls: SendEmailBindingMessage[] } {
  const calls: SendEmailBindingMessage[] = [];
  return {
    calls,
    binding: {
      send: vi.fn(async (message: SendEmailBindingMessage) => {
        calls.push(message);
        return impl();
      }),
    },
  };
}

function buildApp(withOps: boolean, userImpl?: () => Promise<unknown>) {
  const user = recordingBinding(userImpl);
  const ops = recordingBinding();
  const env: WorkerEnv = {
    EMAIL: user.binding,
    ...(withOps ? { OPS_EMAIL: ops.binding } : {}),
    EMAIL_SEND_SECRET: SECRET,
    EMAIL_FROM: 'alerts@rajahinta.fi',
  };
  return { app: createEmailWorkerApp({ env }), user, ops };
}

async function post(app: ReturnType<typeof buildApp>['app'], body: unknown) {
  return app.request('/internal/email/send', {
    method: 'POST',
    headers: { 'content-type': 'application/json', [SEND_SECRET_HEADER]: SECRET },
    body: JSON.stringify(body),
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('stream routing', () => {
  it('sends user mail (default stream) through EMAIL only', async () => {
    const { app, user, ops } = buildApp(true);
    const res = await post(app, { to: 'someone@example.com', subject: 'Hei', text: 'x' });
    expect(res.status).toBe(202);
    expect(await res.json()).toMatchObject({ stream: 'user', to: 'someone@example.com' });
    expect(user.calls.map((m) => m.to)).toEqual(['someone@example.com']);
    expect(ops.calls).toEqual([]);
  });

  it('sends ops mail through OPS_EMAIL only', async () => {
    const { app, user, ops } = buildApp(true);
    const res = await post(app, {
      to: 'operator@example.com',
      subject: '[CRITICAL] freshness',
      text: 'x',
      stream: 'ops',
    });
    expect(res.status).toBe(202);
    expect(await res.json()).toMatchObject({ stream: 'ops' });
    expect(ops.calls).toHaveLength(1);
    expect(user.calls).toEqual([]);
  });

  it('fails closed with 503 when ops mail has no pinned binding — never falls back to EMAIL', async () => {
    const { app, user } = buildApp(false);
    const res = await post(app, { to: 'operator@example.com', subject: 's', text: 'x', stream: 'ops' });
    expect(res.status).toBe(503);
    expect(user.calls).toEqual([]);
  });

  it('rejects an unknown stream with 422', async () => {
    const { app, user } = buildApp(true);
    const res = await post(app, { to: 'a@example.com', subject: 's', text: 'x', stream: 'bulk' });
    expect(res.status).toBe(422);
    expect(user.calls).toEqual([]);
  });

  it('logs the Email Service error code when the binding refuses a send', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { app } = buildApp(true, async () => {
      throw Object.assign(new Error('recipient not verified'), {
        code: 'E_RECIPIENT_PLAN_RESTRICTED',
      });
    });
    const res = await post(app, { to: 'someone@example.com', subject: 's', text: 'x' });
    expect(res.status).toBe(502);
    expect(String(errorSpy.mock.calls[0]?.[0])).toContain('code=E_RECIPIENT_PLAN_RESTRICTED');
    expect(String(errorSpy.mock.calls[0]?.[0])).toContain('stream=user');
  });
});

describe('one-click unsubscribe', () => {
  const url = 'https://rajahinta.fi/api/v1/weekly-email/unsubscribe?token=abc123';

  it('adds List-Unsubscribe and List-Unsubscribe-Post to the binding message and MIME', () => {
    const built = buildMimeMessage(
      { from: 'alerts@rajahinta.fi', to: 'a@example.com', subject: 's', text: 't', unsubscribeUrl: url },
      new Date('2026-12-07T12:00:00Z'),
      'id',
    );
    expect(built.bindingMessage.headers).toEqual({
      'List-Unsubscribe': `<${url}>`,
      'List-Unsubscribe-Post': LIST_UNSUBSCRIBE_POST_VALUE,
    });
    expect(LIST_UNSUBSCRIBE_POST_VALUE).toBe('List-Unsubscribe=One-Click');
    expect(built.mime).toContain(`List-Unsubscribe: <${url}>\r\n`);
    expect(built.mime).toContain('List-Unsubscribe-Post: List-Unsubscribe=One-Click\r\n');
  });

  it('passes the unsubscribe URL through the route to the binding', async () => {
    const { app, user } = buildApp(true);
    const res = await post(app, { to: 'a@example.com', subject: 's', text: 't', unsubscribeUrl: url });
    expect(res.status).toBe(202);
    expect(user.calls[0]?.headers?.['List-Unsubscribe']).toBe(`<${url}>`);
  });

  it.each([
    ['http://rajahinta.fi/u', "'unsubscribeUrl' must be an absolute https URL"],
    ['/relative/path', "'unsubscribeUrl' must be an absolute https URL"],
    ['https://rajahinta.fi/u x', "'unsubscribeUrl' must not contain whitespace or angle brackets"],
    ['https://rajahinta.fi/u>\r\nBcc: x@y.z', "'unsubscribeUrl' must not contain whitespace or angle brackets"],
  ])('rejects %j', (value, message) => {
    const parsed = parseSendEmailRequest({ to: 'a@example.com', subject: 's', text: 't', unsubscribeUrl: value });
    expect(parsed).toEqual({ ok: false, status: 422, message });
  });

  it('rejects stream and unsubscribeUrl on the digest payload', () => {
    for (const field of ['stream', 'unsubscribeUrl'] as const) {
      const parsed = parseSendEmailRequest({
        to: 'a@example.com',
        [field]: field === 'stream' ? 'ops' : url,
        digest: { week: '2026-W50', facts: [] },
      });
      expect(parsed).toEqual({
        ok: false,
        status: 422,
        message: `'${field}' must not be combined with 'digest'`,
      });
    }
  });
});
