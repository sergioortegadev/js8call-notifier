import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeMessageText, parseSenderFromText } from './js8call.js';

test('parseSenderFromText returns the explicit sender prefix when present', () => {
  assert.equal(parseSenderFromText('EA7XYZ: hola desde la radio'), 'EA7XYZ');
});

test('parseSenderFromText falls back to the waterfall label', () => {
  assert.equal(parseSenderFromText('mensaje sin origen claro'), 'Actividad Waterfall');
});

test('normalizeMessageText collapses repeated whitespace', () => {
  assert.equal(normalizeMessageText('  hola   mundo  '), 'hola mundo');
});
