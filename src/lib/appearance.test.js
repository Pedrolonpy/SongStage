import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_GLOBAL_APPEARANCE, parseGlobalAppearance, parseSongAppearance, resolveAppearance } from './appearance.js';

describe('appearance resolution (global + per-song)', () => {
  it('falls back to defaults when global json is missing or invalid', () => {
    assert.deepEqual(parseGlobalAppearance(null), DEFAULT_GLOBAL_APPEARANCE);
    assert.deepEqual(parseGlobalAppearance('{bad json'), DEFAULT_GLOBAL_APPEARANCE);
  });

  it('inherits global appearance when song has no override', () => {
    const global = {
      ...DEFAULT_GLOBAL_APPEARANCE,
      screenFont: 'roboto',
      pdfChordColor: '#b91c1c',
    };
    const resolved = resolveAppearance(global, null);
    assert.equal(resolved.screenFont, 'roboto');
    assert.equal(resolved.pdfChordColor, '#b91c1c');
    assert.equal(resolved.hasOverride, false);
  });

  it('applies per-song overrides on top of global settings and ignores invalid values', () => {
    const global = {
      ...DEFAULT_GLOBAL_APPEARANCE,
      screenFont: 'roboto',
      pdfFont: 'arial',
      pdfChordColor: '#0369a1',
    };
    const songOverride = parseSongAppearance(
      JSON.stringify({
        screenFont: 'georgia',
        screenChordColor: '#facc15',
        pdfChordColor: 'not-a-hex',
      }),
    );
    const resolved = resolveAppearance(global, songOverride);
    assert.equal(resolved.screenFont, 'georgia');
    assert.equal(resolved.screenChordColor, '#facc15');
    assert.equal(resolved.pdfFont, 'arial');
    assert.equal(resolved.pdfChordColor, '#0369a1');
    assert.equal(resolved.hasOverride, true);
  });
});
