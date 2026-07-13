import assert from 'node:assert/strict';
import test from 'node:test';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

test('app entry point can be imported without crashing the test process', async () => {
  const originalEnv = process.env.TELEGRAM_TOKEN;
  const originalChat = process.env.TELEGRAM_CHAT_ID;
  process.env.TELEGRAM_TOKEN = 'token';
  process.env.TELEGRAM_CHAT_ID = 'chat';

  const appPath = path.resolve(process.cwd(), 'src/app.ts');
  await import(pathToFileURL(appPath).href);

  assert.ok(true);

  process.env.TELEGRAM_TOKEN = originalEnv;
  process.env.TELEGRAM_CHAT_ID = originalChat;
});
