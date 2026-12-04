import { isChord } from '../chords/parse.js';

const INLINE_CHORD = /\[([^\]]+)\]/g;

/**
 * Parses a single ChordPro line into `{ plain, chords: [{ chord, index }] }`
 * where `index` is the exact character offset inside `plain`.
 */
export function parseChordProLine(rawLine = '') {
  const line = String(rawLine ?? '');
  let plain = '';
  const chords = [];
  let lastIndex = 0;

  INLINE_CHORD.lastIndex = 0;
  let match;
  while ((match = INLINE_CHORD.exec(line)) !== null) {
    const inner = match[1].trim();
    if (inner && isChord(inner)) {
      plain += line.slice(lastIndex, match.index);
      chords.push({ chord: inner, index: plain.length });
      lastIndex = match.index + match[0].length;
    }
  }

  plain += line.slice(lastIndex);
  return { plain, chords };
}

export function parseChordProLines(text = '') {
  return String(text ?? '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map(parseChordProLine);
}

/**
 * Serializes `{ plain, chords }` back to a lossless ChordPro line.
 */
export function buildChordProLine({ plain = '', chords = [] }) {
  const sorted = [...chords].sort((a, b) => a.index - b.index);
  let out = '';
  let cursor = 0;

  for (const item of sorted) {
    const idx = Math.max(0, Math.min(plain.length, item.index));
    if (idx > cursor) {
      out += plain.slice(cursor, idx);
      cursor = idx;
    }
    out += `[${item.chord}]`;
  }

  if (cursor < plain.length) out += plain.slice(cursor);
  return out;
}

export function buildChordProLines(lines = []) {
  return lines.map(buildChordProLine).join('\n');
}

/**
 * Splits a parsed line into interactive word/syllable segments so every word and every
 * chord anchor point is clickable and acts as a drag-and-drop target.
 */
export function lineToSegments({ plain = '', chords = [] }) {
  // Chord-only line (no lyrics)
  if (plain.trim() === '') {
    if (chords.length === 0) {
      return [{ index: 0, text: '', chord: null, isSlot: true }];
    }
    const segs = chords.map((c, idx) => ({
      index: idx,
      text: '',
      chord: c.chord,
      chordIdx: idx,
      isChordOnly: true,
    }));
    segs.push({ index: chords.length, text: '', chord: null, isSlot: true, isChordOnly: true });
    return segs;
  }

  const cuts = new Set([0, plain.length]);

  // Cut at word starts (right after whitespace)
  for (let i = 1; i < plain.length; i += 1) {
    if (/\s/.test(plain[i - 1]) && !/\s/.test(plain[i])) {
      cuts.add(i);
    }
  }

  // Cut at every existing chord offset (even mid-word!)
  const chordByIndex = new Map();
  for (const c of chords) {
    const clamped = Math.max(0, Math.min(plain.length, c.index));
    cuts.add(clamped);
    // If multiple chords sit at the exact same offset, keep the latest or join cleanly
    chordByIndex.set(clamped, c.chord);
  }

  const sortedCuts = [...cuts].sort((a, b) => a - b);
  const segments = [];

  for (let i = 0; i < sortedCuts.length - 1; i += 1) {
    const start = sortedCuts[i];
    const end = sortedCuts[i + 1];
    segments.push({
      index: start,
      text: plain.slice(start, end),
      chord: chordByIndex.get(start) ?? null,
    });
  }

  // Trailing slot at end of line (allows dropping/inserting a chord after the last word)
  segments.push({
    index: plain.length,
    text: '',
    chord: chordByIndex.get(plain.length) ?? null,
    isTrailing: true,
  });

  return segments;
}

/**
 * Splits a parsed line into word groups of individual character cells (`charIndex = 0..plain.length - 1`)
 * so drag-and-drop and click-to-insert work letter by letter while words still wrap cleanly.
 */
export function lineToCharWords({ plain = '', chords = [] }) {
  if (plain.trim() === '') {
    if (chords.length === 0) {
      return {
        isChordOnly: true,
        groups: [[{ index: 0, char: '', chord: null, isSlot: true, isChordOnly: true }]],
      };
    }
    const items = chords.map((c, idx) => ({
      index: idx,
      char: '',
      chord: c.chord,
      chordIdx: idx,
      isChordOnly: true,
    }));
    items.push({ index: chords.length, char: '', chord: null, isSlot: true, isChordOnly: true });
    return { isChordOnly: true, groups: [items] };
  }

  const chordByIndex = new Map();
  for (const c of chords) {
    const clamped = Math.max(0, Math.min(plain.length, c.index));
    chordByIndex.set(clamped, c.chord);
  }

  const groups = [];
  let currentWord = [];

  for (let i = 0; i < plain.length; i += 1) {
    const ch = plain[i];
    const isSpace = /\s/.test(ch);
    const nextIsChar = i + 1 < plain.length && !/\s/.test(plain[i + 1]);

    const cell = {
      index: i,
      char: ch,
      chord: chordByIndex.get(i) ?? null,
      isSpace,
      isMidWordNext: !isSpace && nextIsChar,
    };

    if (isSpace) {
      if (currentWord.length > 0) {
        groups.push(currentWord);
        currentWord = [];
      }
      groups.push([cell]);
    } else {
      currentWord.push(cell);
    }
  }

  if (currentWord.length > 0) {
    groups.push(currentWord);
  }

  // Trailing slot at end of line
  groups.push([
    {
      index: plain.length,
      char: '',
      chord: chordByIndex.get(plain.length) ?? null,
      isTrailing: true,
      isSpace: false,
      isMidWordNext: false,
    },
  ]);

  return { isChordOnly: false, groups };
}

/**
 * Sets, replaces, or deletes (when `chordName` is falsy) a chord at `(lineIdx, charIndex)`.
 */
export function setChordInLines(lines, lineIdx, charIndex, chordName, { isChordOnly = false, chordIdx = null } = {}) {
  const clean = String(chordName ?? '').trim();
  return lines.map((line, idx) => {
    if (idx !== lineIdx) return line;

    if (isChordOnly || line.plain.trim() === '') {
      const nextChords = [...line.chords];
      if (chordIdx !== null && chordIdx >= 0 && chordIdx < nextChords.length) {
        if (!clean) nextChords.splice(chordIdx, 1);
        else nextChords[chordIdx] = { ...nextChords[chordIdx], chord: clean };
      } else if (clean) {
        const insertAt = Math.max(0, Math.min(nextChords.length, charIndex));
        nextChords.splice(insertAt, 0, { chord: clean, index: 0 });
      }
      // Re-index chord-only line with spaces between chords so they render cleanly
      const spacedPlain = nextChords.length > 1 ? ' '.repeat(nextChords.length - 1) : '';
      return {
        plain: spacedPlain,
        chords: nextChords.map((c, i) => ({ chord: c.chord, index: i })),
      };
    }

    const filtered = line.chords.filter((c) => c.index !== charIndex);
    if (clean) {
      filtered.push({ chord: clean, index: Math.max(0, Math.min(line.plain.length, charIndex)) });
    }
    filtered.sort((a, b) => a.index - b.index);
    return { ...line, chords: filtered };
  });
}

/**
 * Moves a chord from `(fromLine, fromIndex)` to `(toLine, toIndex)` within the same block.
 */
export function moveChordInLines(lines, from, to) {
  if (from.lineIdx === to.lineIdx && from.index === to.index && from.chordIdx === to.chordIdx) {
    return lines;
  }

  const sourceLine = lines[from.lineIdx];
  if (!sourceLine) return lines;

  let movedChord = null;
  const afterRemove = lines.map((line, idx) => {
    if (idx !== from.lineIdx) return line;
    if (from.isChordOnly && from.chordIdx !== null && from.chordIdx >= 0) {
      const next = [...line.chords];
      const [removed] = next.splice(from.chordIdx, 1);
      movedChord = removed?.chord ?? null;
      const spacedPlain = next.length > 1 ? ' '.repeat(next.length - 1) : '';
      return { plain: spacedPlain, chords: next.map((c, i) => ({ chord: c.chord, index: i })) };
    }
    const found = line.chords.find((c) => c.index === from.index);
    movedChord = found?.chord ?? null;
    return { ...line, chords: line.chords.filter((c) => c.index !== from.index) };
  });

  if (!movedChord) return lines;

  return setChordInLines(afterRemove, to.lineIdx, to.index, movedChord, {
    isChordOnly: to.isChordOnly,
    chordIdx: to.isChordOnly ? to.index : null,
  });
}

/**
 * Extracts distinct chords used across one or more ChordPro strings (in order of appearance).
 */
export function extractUsedChords(chordproTexts = []) {
  const seen = new Set();
  const out = [];
  for (const text of chordproTexts) {
    INLINE_CHORD.lastIndex = 0;
    let match;
    while ((match = INLINE_CHORD.exec(String(text ?? ''))) !== null) {
      const name = match[1].trim();
      if (name && isChord(name) && !seen.has(name)) {
        seen.add(name);
        out.push(name);
      }
    }
  }
  return out;
}
