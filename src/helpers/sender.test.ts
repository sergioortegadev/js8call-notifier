import dgram from 'node:dgram';
import assert from 'node:assert/strict';
import test from 'node:test';
import { parseSenderArgs, resolveSenderConfig, startPeriodicSender } from './sender.js';
import { buildJs8CallPayload, buildSetSpeedPayload } from './js8call.js';

test('parseSenderArgs reads explicit interval minutes from flags', () => {
  assert.equal(parseSenderArgs(['--sender', '10']), 10);
  assert.equal(parseSenderArgs(['--sender=7']), 7);
  assert.equal(parseSenderArgs([]), undefined);
});

test('parseSenderArgs handles missing or invalid sender values', () => {
  assert.equal(parseSenderArgs(['--sender', 'abc']), undefined);
  assert.equal(parseSenderArgs(['--sender=0']), undefined);
  assert.equal(parseSenderArgs(['--sender']), undefined);
  assert.equal(parseSenderArgs(['--other', '5']), undefined);
});

test('resolveSenderConfig prefers CLI arguments over env and defaults', () => {
  const config = resolveSenderConfig(['--sender', '4'], {
    JS8CALL_SENDER_INTERVAL_MINUTES: '6',
    JS8CALL_SENDER_MESSAGE: 'HELLO',
  });

  assert.deepEqual(config, {
    intervalMinutes: 4,
    message: 'HELLO',
  });
});

test('resolveSenderConfig falls back to defaults for invalid values', () => {
  const config = resolveSenderConfig(['--sender', '0'], {
    JS8CALL_SENDER_INTERVAL_MINUTES: 'NaN',
    JS8CALL_SENDER_MESSAGE: '   ',
  });

  assert.deepEqual(config, {
    intervalMinutes: 15,
    message: 'ST OK',
  });
});

test('buildJs8CallPayload wraps the message for the JS8Call interface', () => {
  assert.equal(
    buildJs8CallPayload('ST OK'),
    '{"type":"TX.SEND_MESSAGE","value":"ST OK","params":{}}'
  );
});

test('startPeriodicSender sends the speed payload first and then the message payload', () => {
  const originalSetInterval = global.setInterval;
  const originalSetTimeout = global.setTimeout;
  const originalLog = console.log;
  let intervalCalls = 0;
  let sendCalls = 0;
  const sentMessages: Array<{ payload: string; port: number; address: string }> = [];

  try {
    global.setInterval = (() => {
      intervalCalls += 1;
      return 1 as unknown as ReturnType<typeof setInterval>;
    }) as typeof global.setInterval;

    global.setTimeout = ((/* callback: (...args: unknown[]) => void */) => {
      return 1 as unknown as ReturnType<typeof setTimeout>;
    }) as typeof global.setTimeout;

    console.log = () => {};

    const server = {
      send: (
        payload: string,
        port: number,
        address: string,
        callback?: (error: Error | null) => void
      ) => {
        sendCalls += 1;
        sentMessages.push({ payload, port, address });
        callback?.(null);
      },
    } as unknown as dgram.Socket;

    startPeriodicSender(server, () => ({ address: '127.0.0.1', port: 2442 }), {
      intervalMinutes: 2,
      message: 'PING',
    });

    assert.equal(sendCalls, 2);
    assert.equal(intervalCalls, 1);
    assert.deepEqual(sentMessages[0], {
      payload: buildSetSpeedPayload(1),
      port: 2442,
      address: '127.0.0.1',
    });
    assert.deepEqual(sentMessages[1], {
      payload: buildJs8CallPayload('PING'),
      port: 2442,
      address: '127.0.0.1',
    });
  } finally {
    global.setInterval = originalSetInterval;
    global.setTimeout = originalSetTimeout;
    console.log = originalLog;
  }
});

test('startPeriodicSender skips sends when no peer is available', () => {
  const originalSetInterval = global.setInterval;
  const originalLog = console.log;
  let intervalCalls = 0;
  let sendCalls = 0;

  try {
    global.setInterval = (() => {
      intervalCalls += 1;
      return 1 as unknown as ReturnType<typeof setInterval>;
    }) as typeof global.setInterval;

    console.log = () => {};

    const server = {
      send: () => {
        sendCalls += 1;
      },
    } as unknown as dgram.Socket;

    startPeriodicSender(server, () => null, {
      intervalMinutes: 1,
      message: 'NOPE',
    });

    assert.equal(sendCalls, 0);
    assert.equal(intervalCalls, 1);
  } finally {
    global.setInterval = originalSetInterval;
    console.log = originalLog;
  }
});

test('startPeriodicSender logs an error when the socket send fails', () => {
  const originalSetInterval = global.setInterval;
  const originalSetTimeout = global.setTimeout;
  const originalError = console.error;
  const originalLog = console.log;
  const errors: string[] = [];
  let sendCalls = 0;

  try {
    global.setInterval = (() => {
      return 1 as unknown as ReturnType<typeof setInterval>;
    }) as typeof global.setInterval;

    global.setTimeout = ((/* callback: (...args: unknown[]) => void */) => {
      return 1 as unknown as ReturnType<typeof setTimeout>;
    }) as typeof global.setTimeout;

    console.error = (message?: unknown) => {
      errors.push(String(message));
    };
    console.log = () => {};

    const server = {
      send: (
        _payload: string,
        _port: number,
        _address: string,
        callback?: (error: Error | null) => void
      ) => {
        sendCalls += 1;
        callback?.(new Error('boom'));
      },
    } as unknown as dgram.Socket;

    startPeriodicSender(server, () => ({ address: '127.0.0.1', port: 2442 }), {
      intervalMinutes: 1,
      message: 'FAIL',
    });

    assert.equal(sendCalls, 2);
    assert.ok(errors.some((message) => /No se pudo enviar el mensaje periódico/.test(message)));
  } finally {
    global.setInterval = originalSetInterval;
    global.setTimeout = originalSetTimeout;
    console.error = originalError;
    console.log = originalLog;
  }
});
