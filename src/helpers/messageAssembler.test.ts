import assert from 'node:assert/strict';
import test from 'node:test';
import { createMessageReassembler, MESSAGE_FINAL_MARKER } from './messageAssembler.js';

test('createMessageReassembler completes a message when the final marker is received', async () => {
  const completions: Array<{ sender: string; message: string; metadata?: { snr: string } }> = [];
  const reassembler = createMessageReassembler<{ snr: string }>((sender, message, metadata) => {
    completions.push({ sender, message, metadata });
  });

  reassembler.processFragment('EA7XYZ', 'hola');
  reassembler.processFragment('EA7XYZ', `mundo ${MESSAGE_FINAL_MARKER}`, { snr: '10 dB' });

  await new Promise((resolve) => setTimeout(resolve, 0));

  assert.equal(completions.length, 1);
  assert.deepEqual(completions[0], {
    sender: 'EA7XYZ',
    message: 'hola mundo',
    metadata: { snr: '10 dB' },
  });
});

test('createMessageReassembler flushes pending fragments when requested', async () => {
  const completions: Array<{ sender: string; message: string }> = [];
  const reassembler = createMessageReassembler((sender, message) => {
    completions.push({ sender, message });
  });

  reassembler.processFragment('EA7XYZ', 'primer');
  reassembler.processFragment('EA7XYZ', 'fragmento');
  reassembler.flushPending();

  await new Promise((resolve) => setTimeout(resolve, 0));

  assert.deepEqual(completions, [{ sender: 'EA7XYZ', message: 'primer fragmento' }]);
});

test('createMessageReassembler finalizes pending fragments after the timeout', async () => {
  const completions: Array<string> = [];
  const reassembler = createMessageReassembler((_, message) => {
    completions.push(message);
  }, 5);

  reassembler.processFragment('EA7XYZ', 'esperando');

  await new Promise((resolve) => setTimeout(resolve, 20));

  assert.deepEqual(completions, ['esperando']);
});
