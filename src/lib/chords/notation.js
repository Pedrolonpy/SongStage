import { parseChord, transposeName } from './parse.js';

const NOTE_SEMITONES = {
  C: 0, 'B#': 0,
  'C#': 1, Db: 1,
  D: 2,
  'D#': 3, Eb: 3,
  E: 4, Fb: 4,
  F: 5, 'E#': 5,
  'F#': 6, Gb: 6,
  G: 7,
  'G#': 8, Ab: 8,
  A: 9,
  'A#': 10, Bb: 10,
  B: 11, Cb: 11,
};

// Semitone offset from tonic -> Nashville degree & Roman numeral (major & minor scales)
const MAJOR_DEGREES = {
  0: { num: '1', roman: 'I' },
  1: { num: 'b2', roman: 'bII' },
  2: { num: '2', roman: 'II' },
  3: { num: 'b3', roman: 'bIII' },
  4: { num: '3', roman: 'III' },
  5: { num: '4', roman: 'IV' },
  6: { num: '#4', roman: '#IV' },
  7: { num: '5', roman: 'V' },
  8: { num: 'b6', roman: 'bVI' },
  9: { num: '6', roman: 'VI' },
  10: { num: 'b7', roman: 'bVII' },
  11: { num: '7', roman: 'VII' },
};

const MINOR_DEGREES = {
  0: { num: '1', roman: 'I' },
  1: { num: 'b2', roman: 'bII' },
  2: { num: '2', roman: 'II' },
  3: { num: '3', roman: 'III' },
  4: { num: '#3', roman: '#III' },
  5: { num: '4', roman: 'IV' },
  6: { num: '#4', roman: '#IV' },
  7: { num: '5', roman: 'V' },
  8: { num: '6', roman: 'VI' },
  9: { num: '#6', roman: '#VI' },
  10: { num: '7', roman: 'VII' },
  11: { num: '#7', roman: '#VII' },
};

function parseKeyRoot(rawKey) {
  const clean = String(rawKey ?? '').trim();
  const match = /^([A-G][#b]?)(m)?$/i.exec(clean);
  if (!match) return null;
  const root = match[1][0].toUpperCase() + (match[1][1] ?? '');
  const semi = NOTE_SEMITONES[root];
  if (semi === undefined) return null;
  return { semi, minor: Boolean(match[2]) };
}

function isMinorQuality(suffix = '') {
  return /^m(?!aj)/i.test(suffix) || /^dim/i.test(suffix) || /^°/.test(suffix);
}

/**
 * Formats an already-transposed chord name according to the active display mode:
 * - 'american': G, C, D/F#, Em7 (as-is)
 * - 'nashville': 1, 4, 5/7, 6m7 (Nashville Number System relative to currentKey)
 * - 'roman': I, IV, V/vii, vi7 (Roman Numerals relative to currentKey)
 */
export function formatChordNotation(chordName, currentKey, mode = 'american') {
  if (!chordName || mode === 'american') return chordName;

  const keyInfo = parseKeyRoot(currentKey || 'C');
  const parsed = parseChord(chordName);
  if (!keyInfo || !parsed) return chordName;

  const rootSemi = NOTE_SEMITONES[parsed.root];
  if (rootSemi === undefined) return chordName;

  const table = keyInfo.minor ? MINOR_DEGREES : MAJOR_DEGREES;
  const interval = (rootSemi - keyInfo.semi + 12) % 12;
  const deg = table[interval];
  if (!deg) return chordName;

  const suffix = parsed.suffix ?? '';
  const minorChord = isMinorQuality(suffix);

  let main;
  if (mode === 'nashville') {
    main = `${deg.num}${suffix}`;
  } else if (mode === 'roman') {
    // Roman numeral: lowercase if minor/dim, stripping the leading 'm' since case encodes minor
    const romanBase = minorChord ? deg.roman.toLowerCase() : deg.roman;
    const romanSuffix = /^m(?!aj)/i.test(suffix) ? suffix.slice(1) : suffix;
    main = `${romanBase}${romanSuffix}`;
  } else {
    return chordName;
  }

  if (parsed.bass) {
    const bassSemi = NOTE_SEMITONES[parsed.bass];
    if (bassSemi !== undefined) {
      const bassInterval = (bassSemi - keyInfo.semi + 12) % 12;
      const bassDeg = table[bassInterval];
      if (bassDeg) {
        const bassLabel = mode === 'nashville' ? bassDeg.num : bassDeg.roman.toLowerCase();
        return `${main}/${bassLabel}`;
      }
    }
  }

  return main;
}

/** Computes the effective key of a song after applying `transpose` semitones. */
export function effectiveSongKey(songKey, transpose = 0) {
  if (!songKey) return '';
  return transpose ? transposeName(songKey, transpose) : songKey;
}
