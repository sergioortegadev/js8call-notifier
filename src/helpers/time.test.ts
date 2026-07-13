import assert from 'node:assert/strict';
import test from 'node:test';
import { getTimestamp, timeLog } from './time.js';

test('timeLog returns a timestamp string with the expected shape', () => {
  const value = timeLog();
  assert.match(value, /^  \d{2}:\d{2}:\d{2} - $/);
});

test('getTimestamp returns a date-time string separated by a space', () => {
  const value = getTimestamp();
  assert.match(value, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
});
