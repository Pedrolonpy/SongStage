import test from 'node:test';
import assert from 'node:assert/strict';
import { formatChordNotation } from './notation.js';

test('Americano returns chords unchanged', () => {
  assert.equal(formatChordNotation('G', 'G', 'american'), 'G');
  assert.equal(formatChordNotation('D/F#', 'G', 'american'), 'D/F#');
});

test('Nashville converts chords relative to major and minor keys', () => {
  assert.equal(formatChordNotation('G', 'G', 'nashville'), '1');
  assert.equal(formatChordNotation('C', 'G', 'nashville'), '4');
  assert.equal(formatChordNotation('D', 'G', 'nashville'), '5');
  assert.equal(formatChordNotation('Em7', 'G', 'nashville'), '6m7');
  assert.equal(formatChordNotation('D/F#', 'G', 'nashville'), '5/7');
  assert.equal(formatChordNotation('Am', 'Am', 'nashville'), '1m');
  assert.equal(formatChordNotation('F', 'Am', 'nashville'), '6');
});

test('Roman numerals format major uppercase and minor lowercase with extensions', () => {
  assert.equal(formatChordNotation('G', 'G', 'roman'), 'I');
  assert.equal(formatChordNotation('Am', 'G', 'roman'), 'ii');
  assert.equal(formatChordNotation('C', 'G', 'roman'), 'IV');
  assert.equal(formatChordNotation('D', 'G', 'roman'), 'V');
  assert.equal(formatChordNotation('Em7', 'G', 'roman'), 'vi7');
  assert.equal(formatChordNotation('D/F#', 'G', 'roman'), 'V/vii');
});
