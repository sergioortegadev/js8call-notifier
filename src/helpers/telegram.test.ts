import assert from 'node:assert/strict';
import test from 'node:test';
import { sendTelegramMessage } from './telegram.js';

test('sendTelegramMessage sends the payload to Telegram on success', async () => {
  const originalFetch = global.fetch;
  const requests: Array<{ url: string; options?: RequestInit }> = [];

  global.fetch = (async (url, options) => {
    requests.push({ url: String(url), options });
    return { ok: true, json: async () => ({ ok: true }) } as Response;
  }) as typeof fetch;

  try {
    await sendTelegramMessage('hola', 'token', 'chat', () => ' 12:00 - ');

    assert.equal(requests.length, 1);
    assert.match(requests[0].url, /api\.telegram\.org\/bottoken\/sendMessage/);
    assert.equal(requests[0].options?.method, 'POST');
  } finally {
    global.fetch = originalFetch;
  }
});

test('sendTelegramMessage logs API errors when Telegram responds with failure', async () => {
  const originalFetch = global.fetch;
  const originalError = console.error;
  const errors: string[] = [];

  global.fetch = (async () =>
    ({
      ok: false,
      json: async () => ({ description: 'Bad Request' }),
    }) as unknown as Response) as typeof fetch;
  console.error = (message?: unknown) => {
    errors.push(String(message));
  };

  try {
    await sendTelegramMessage('hola', 'token', 'chat', () => ' 12:00 - ');
    assert.equal(errors.length, 1);
    assert.match(errors[0], /Error de la API de Telegram/);
  } finally {
    global.fetch = originalFetch;
    console.error = originalError;
  }
});
