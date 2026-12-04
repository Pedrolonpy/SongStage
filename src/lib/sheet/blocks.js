import { tokenizeSheet } from './tokenize.js';
import { isChord, transposeName } from '../chords/parse.js';

const SECTION_HEADER = /^\s*\[([^\]]+)\]\s*$/;

/**
 * Complete SongStage-style section catalog (15 types, 100% Spanish).
 */
export const BLOCK_TYPES = [
  'verse',
  'chorus',
  'bridge',
  'intro',
  'outro',
  'final',
  'instrumental',
  'interlude',
  'coda',
  'vuelta',
  'vamp',
  'refrain',
  'pre-chorus',
  'post-chorus',
  'breakdown',
];

export const REPEAT_CUE_STYLE = {
  bg: '#F0341A',
  text: '#ffffff',
  circleBg: '#ffffff',
  circleText: '#F0341A',
};

export const BLOCK_STYLES = {
  verse: {
    prefix: 'V',
    defaultLabel: 'Estrofa',
    numberedByDefault: true,
    pillBg: 'bg-[#12222A] text-white border border-white/15',
    circleClass: 'bg-white text-[#12222A]',
    ring: 'border-[#12222A] text-[#12222A] hover:bg-[#12222A]/10 dark:border-slate-300/85 dark:text-white dark:hover:bg-white/10',
    ringActive: 'bg-[#12222A] border-[#12222A] text-white dark:bg-[#12222A] dark:border-white dark:text-white',
    printBg: '#12222A',
    printLabelText: '#ffffff',
    printCircleBg: '#ffffff',
    printCircleText: '#12222A',
    printText: '#12222A',
    printBorder: '#12222A',
  },
  chorus: {
    prefix: 'C',
    defaultLabel: 'Coro',
    numberedByDefault: true,
    pillBg: 'bg-[#DEAF00] text-[#12222A]',
    circleClass: 'bg-white text-[#12222A]',
    ring: 'border-[#DEAF00] text-[#12222A] hover:bg-[#DEAF00]/15 dark:border-[#DEAF00] dark:text-[#fde047] dark:hover:bg-[#DEAF00]/15',
    ringActive: 'bg-[#DEAF00]/25 border-[#DEAF00] text-[#12222A] dark:text-[#fde047]',
    printBg: '#DEAF00',
    printLabelText: '#12222A',
    printCircleBg: '#ffffff',
    printCircleText: '#12222A',
    printText: '#12222A',
    printBorder: '#DEAF00',
  },
  bridge: {
    prefix: 'P',
    defaultLabel: 'Puente',
    numberedByDefault: false,
    pillBg: 'bg-[#9fc6ff] text-[#12222A]',
    circleClass: 'bg-white text-[#12222A]',
    ring: 'border-[#3b82f6] text-[#12222A] hover:bg-[#3b82f6]/10 dark:border-[#9fc6ff]/85 dark:text-[#9fc6ff] dark:hover:bg-[#9fc6ff]/15',
    ringActive: 'bg-[#9fc6ff]/30 border-[#3b82f6] text-[#12222A] dark:border-[#9fc6ff] dark:text-[#9fc6ff]',
    printBg: '#9fc6ff',
    printLabelText: '#12222A',
    printCircleBg: '#ffffff',
    printCircleText: '#12222A',
    printText: '#1e3a8a',
    printBorder: '#60a5fa',
  },
  intro: {
    prefix: 'IN',
    defaultLabel: 'Intro',
    numberedByDefault: false,
    pillBg: 'bg-[#BBF7D0] text-[#12222A]',
    circleClass: 'bg-white text-[#12222A]',
    ring: 'border-[#16a34a] text-[#12222A] hover:bg-[#16a34a]/10 dark:border-[#BBF7D0]/85 dark:text-[#BBF7D0] dark:hover:bg-[#BBF7D0]/15',
    ringActive: 'bg-[#BBF7D0]/40 border-[#16a34a] text-[#12222A] dark:border-[#BBF7D0] dark:text-[#BBF7D0]',
    printBg: '#BBF7D0',
    printLabelText: '#12222A',
    printCircleBg: '#ffffff',
    printCircleText: '#12222A',
    printText: '#166534',
    printBorder: '#4ade80',
  },
  outro: {
    prefix: 'O',
    defaultLabel: 'Outro',
    numberedByDefault: false,
    pillBg: 'bg-[#b29fff] text-[#12222A]',
    circleClass: 'bg-white text-[#12222A]',
    ring: 'border-[#7c3aed] text-[#12222A] hover:bg-[#7c3aed]/10 dark:border-[#b29fff]/85 dark:text-[#b29fff] dark:hover:bg-[#b29fff]/15',
    ringActive: 'bg-[#b29fff]/30 border-[#7c3aed] text-[#12222A] dark:border-[#b29fff] dark:text-[#b29fff]',
    printBg: '#b29fff',
    printLabelText: '#12222A',
    printCircleBg: '#ffffff',
    printCircleText: '#12222A',
    printText: '#4c1d95',
    printBorder: '#8b5cf6',
  },
  final: {
    prefix: 'F',
    defaultLabel: 'Final',
    numberedByDefault: false,
    pillBg: 'bg-[#b29fff] text-[#12222A]',
    circleClass: 'bg-white text-[#12222A]',
    ring: 'border-[#7c3aed] text-[#12222A] hover:bg-[#7c3aed]/10 dark:border-[#b29fff]/85 dark:text-[#b29fff] dark:hover:bg-[#b29fff]/15',
    ringActive: 'bg-[#b29fff]/30 border-[#7c3aed] text-[#12222A] dark:border-[#b29fff] dark:text-[#b29fff]',
    printBg: '#b29fff',
    printLabelText: '#12222A',
    printCircleBg: '#ffffff',
    printCircleText: '#12222A',
    printText: '#4c1d95',
    printBorder: '#8b5cf6',
  },
  instrumental: {
    prefix: 'I',
    defaultLabel: 'Instrumental',
    numberedByDefault: false,
    pillBg: 'bg-[#9fffa3] text-[#12222A]',
    circleClass: 'bg-white text-[#12222A]',
    ring: 'border-[#16a34a] text-[#12222A] hover:bg-[#16a34a]/10 dark:border-[#9fffa3]/85 dark:text-[#9fffa3] dark:hover:bg-[#9fffa3]/15',
    ringActive: 'bg-[#9fffa3]/30 border-[#16a34a] text-[#12222A] dark:border-[#9fffa3] dark:text-[#9fffa3]',
    printBg: '#9fffa3',
    printLabelText: '#12222A',
    printCircleBg: '#ffffff',
    printCircleText: '#12222A',
    printText: '#064e3b',
    printBorder: '#22c55e',
  },
  interlude: {
    prefix: 'INT',
    defaultLabel: 'Interludio',
    numberedByDefault: false,
    pillBg: 'bg-[#9fffa3] text-[#12222A]',
    circleClass: 'bg-white text-[#12222A]',
    ring: 'border-[#16a34a] text-[#12222A] hover:bg-[#16a34a]/10 dark:border-[#9fffa3]/85 dark:text-[#9fffa3] dark:hover:bg-[#9fffa3]/15',
    ringActive: 'bg-[#9fffa3]/30 border-[#16a34a] text-[#12222A] dark:border-[#9fffa3] dark:text-[#9fffa3]',
    printBg: '#9fffa3',
    printLabelText: '#12222A',
    printCircleBg: '#ffffff',
    printCircleText: '#12222A',
    printText: '#064e3b',
    printBorder: '#22c55e',
  },
  coda: {
    prefix: 'T',
    defaultLabel: 'Coda',
    numberedByDefault: false,
    pillBg: 'bg-[#ffe69f] text-[#12222A]',
    circleClass: 'bg-white text-[#12222A]',
    ring: 'border-[#ca8a04] text-[#12222A] hover:bg-[#ca8a04]/10 dark:border-[#ffe69f]/85 dark:text-[#ffe69f] dark:hover:bg-[#ffe69f]/15',
    ringActive: 'bg-[#ffe69f]/35 border-[#ca8a04] text-[#12222A] dark:border-[#ffe69f] dark:text-[#ffe69f]',
    printBg: '#ffe69f',
    printLabelText: '#12222A',
    printCircleBg: '#ffffff',
    printCircleText: '#12222A',
    printText: '#713f12',
    printBorder: '#eab308',
  },
  vuelta: {
    prefix: 'Vu',
    defaultLabel: 'Vuelta',
    numberedByDefault: false,
    pillBg: 'bg-[#ffe69f] text-[#12222A]',
    circleClass: 'bg-white text-[#12222A]',
    ring: 'border-[#ca8a04] text-[#12222A] hover:bg-[#ca8a04]/10 dark:border-[#ffe69f]/85 dark:text-[#ffe69f] dark:hover:bg-[#ffe69f]/15',
    ringActive: 'bg-[#ffe69f]/35 border-[#ca8a04] text-[#12222A] dark:border-[#ffe69f] dark:text-[#ffe69f]',
    printBg: '#ffe69f',
    printLabelText: '#12222A',
    printCircleBg: '#ffffff',
    printCircleText: '#12222A',
    printText: '#713f12',
    printBorder: '#eab308',
  },
  vamp: {
    prefix: 'Va',
    defaultLabel: 'Vamp',
    numberedByDefault: false,
    pillBg: 'bg-[#9fffa3] text-[#12222A]',
    circleClass: 'bg-white text-[#12222A]',
    ring: 'border-[#16a34a] text-[#12222A] hover:bg-[#16a34a]/10 dark:border-[#9fffa3]/85 dark:text-[#9fffa3] dark:hover:bg-[#9fffa3]/15',
    ringActive: 'bg-[#9fffa3]/30 border-[#16a34a] text-[#12222A] dark:border-[#9fffa3] dark:text-[#9fffa3]',
    printBg: '#9fffa3',
    printLabelText: '#12222A',
    printCircleBg: '#ffffff',
    printCircleText: '#12222A',
    printText: '#064e3b',
    printBorder: '#22c55e',
  },
  refrain: {
    prefix: 'R',
    defaultLabel: 'Estribillo',
    numberedByDefault: false,
    pillBg: 'bg-[#DEAF00] text-[#12222A]',
    circleClass: 'bg-white text-[#12222A]',
    ring: 'border-[#DEAF00] text-[#12222A] hover:bg-[#DEAF00]/15 dark:border-[#DEAF00] dark:text-[#fde047] dark:hover:bg-[#DEAF00]/15',
    ringActive: 'bg-[#DEAF00]/25 border-[#DEAF00] text-[#12222A] dark:text-[#fde047]',
    printBg: '#DEAF00',
    printLabelText: '#12222A',
    printCircleBg: '#ffffff',
    printCircleText: '#12222A',
    printText: '#12222A',
    printBorder: '#DEAF00',
  },
  'pre-chorus': {
    prefix: 'PC',
    defaultLabel: 'Pre-coro',
    numberedByDefault: false,
    pillBg: 'bg-[#F9A8D4] text-[#12222A]',
    circleClass: 'bg-white text-[#12222A]',
    ring: 'border-[#db2777] text-[#12222A] hover:bg-[#db2777]/10 dark:border-[#F9A8D4]/85 dark:text-[#F9A8D4] dark:hover:bg-[#F9A8D4]/15',
    ringActive: 'bg-[#F9A8D4]/30 border-[#db2777] text-[#12222A] dark:border-[#F9A8D4] dark:text-[#F9A8D4]',
    printBg: '#F9A8D4',
    printLabelText: '#12222A',
    printCircleBg: '#ffffff',
    printCircleText: '#12222A',
    printText: '#9d174d',
    printBorder: '#ec4899',
  },
  'post-chorus': {
    prefix: 'PC',
    defaultLabel: 'Post-coro',
    numberedByDefault: false,
    pillBg: 'bg-[#F9A8D4] text-[#12222A]',
    circleClass: 'bg-white text-[#12222A]',
    ring: 'border-[#db2777] text-[#12222A] hover:bg-[#db2777]/10 dark:border-[#F9A8D4]/85 dark:text-[#F9A8D4] dark:hover:bg-[#F9A8D4]/15',
    ringActive: 'bg-[#F9A8D4]/30 border-[#db2777] text-[#12222A] dark:border-[#F9A8D4] dark:text-[#F9A8D4]',
    printBg: '#F9A8D4',
    printLabelText: '#12222A',
    printCircleBg: '#ffffff',
    printCircleText: '#12222A',
    printText: '#9d174d',
    printBorder: '#ec4899',
  },
  breakdown: {
    prefix: 'BD',
    defaultLabel: 'Breakdown',
    numberedByDefault: false,
    pillBg: 'bg-[#9fc6ff] text-[#12222A]',
    circleClass: 'bg-white text-[#12222A]',
    ring: 'border-[#3b82f6] text-[#12222A] hover:bg-[#3b82f6]/10 dark:border-[#9fc6ff]/85 dark:text-[#9fc6ff] dark:hover:bg-[#9fc6ff]/15',
    ringActive: 'bg-[#9fc6ff]/30 border-[#3b82f6] text-[#12222A] dark:border-[#9fc6ff] dark:text-[#9fc6ff]',
    printBg: '#9fc6ff',
    printLabelText: '#12222A',
    printCircleBg: '#ffffff',
    printCircleText: '#12222A',
    printText: '#1e3a8a',
    printBorder: '#60a5fa',
  },
};

export function blockStyleFor(type) {
  return BLOCK_STYLES[type] ?? BLOCK_STYLES.instrumental;
}

/** Classifies a section heading into one of the 15 canonical block types. */
export function classifySection(rawLabel = '') {
  const clean = rawLabel
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (/^(pre[\s-]*coro|pre[\s-]*chorus|pre[\s-]*estribillo|pc\d*\b)/.test(clean)) return 'pre-chorus';
  if (/^(post[\s-]*coro|post[\s-]*chorus|poc\d*\b)/.test(clean)) return 'post-chorus';
  if (/^(estribillo|refrain|r\d*\b)/.test(clean)) return 'refrain';
  if (/^(coro|chorus|c\d*\b)/.test(clean)) return 'chorus';
  if (/^(breakdown|bd\d*\b)/.test(clean)) return 'breakdown';
  if (/^(puente|bridge|pu\d*\b|p\d*\b|b\d*\b)/.test(clean)) return 'bridge';
  if (/^(intro|introduccion|introduction|in\d*\b)/.test(clean)) return 'intro';
  if (/^(final|ending|f\d*\b|fn\d*\b)/.test(clean)) return 'final';
  if (/^(outro|o\d*\b|ou\d*\b)/.test(clean)) return 'outro';
  if (/^(coda|tag|t\d*\b)/.test(clean)) return 'coda';
  if (/^(vuelta|turnaround|vu\d*\b)/.test(clean)) return 'vuelta';
  if (/^(vamp|va\d*\b)/.test(clean)) return 'vamp';
  if (/^(interludio|interlude|int\d*\b)/.test(clean)) return 'interlude';
  if (/^(solo|instrumental|inst\b|is\d*\b|i\d*\b)/.test(clean)) return 'instrumental';
  if (/^(estrofa|verso|verse|parte|part|v\d*\b)/.test(clean)) return 'verse';
  return 'verse';
}

const GENERIC_LABEL_PATTERN =
  /^(verse|verso|estrofa|v|chorus|coro|c|estribillo|refrain|r|pre[\s-]*chorus|pre[\s-]*coro|pre[\s-]*estribillo|pc|post[\s-]*chorus|post[\s-]*coro|poc|bridge|puente|pu|p|b|intro|introduccion|introduction|in|outro|o|ou|final|ending|f|fn|coda|tag|t|vuelta|turnaround|vu|vamp|va|interludio|interlude|int|instrumental|inst|is|i|breakdown|bd|part|parte)(\s*\d+)?$/;

export function isGenericLabel(rawLabel = '') {
  const trimmed = (rawLabel ?? '').trim();
  if (!trimmed) return true;
  const normalized = trimmed
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  return GENERIC_LABEL_PATTERN.test(normalized);
}

/**
 * Formats a clean Spanish label for a block given its type, sequential number (1..N),
 * and total count of blocks of that same type.
 */
export function spanishLabelFor(rawLabel, type, number = 1, totalOfType = 1) {
  const style = blockStyleFor(type);
  const needsNumber = style.numberedByDefault || totalOfType > 1 || number > 1;
  if (isGenericLabel(rawLabel)) {
    return needsNumber ? `${style.defaultLabel} ${number}` : style.defaultLabel;
  }
  return rawLabel.trim();
}

export function makeBlockCode(type, number = 1, totalOfType = 1) {
  const style = blockStyleFor(type);
  const needsNumber = style.numberedByDefault || totalOfType > 1 || number > 1;
  return needsNumber ? `${style.prefix}${number}` : style.prefix;
}

/**
 * Sequentially renumbers all sections in visual order so there are NEVER duplicate numbers
 * (e.g. duplicating V1 between V1 and V2 produces V1, V2, V3; two bridges become P1, P2).
 * Preserves each block's `id` and any extra fields (like `chordpro` in the editor).
 */
export function renumberSections(sections = []) {
  const totals = {};
  const typed = sections.map((section) => {
    const type = section.type && BLOCK_STYLES[section.type] ? section.type : classifySection(section.label);
    totals[type] = (totals[type] ?? 0) + 1;
    return { section, type };
  });

  const seen = {};
  return typed.map(({ section, type }) => {
    seen[type] = (seen[type] ?? 0) + 1;
    const seq = seen[type];
    const total = totals[type];
    const code = makeBlockCode(type, seq, total);
    const label = spanishLabelFor(section.label, type, seq, total);
    return { ...section, type, code, label };
  });
}

// Keep alias for existing callers
export const normaliseSections = renumberSections;

/**
 * Suggests the next code & label for adding a new section of `type` given existing `sections`.
 */
export function nextSectionPreview(sections = [], type) {
  const existingCount = sections.filter((s) => s.type === type).length;
  const nextNumber = existingCount + 1;
  const futureTotal = existingCount + 1;
  return {
    type,
    code: makeBlockCode(type, nextNumber, futureTotal),
    label: spanishLabelFor('', type, nextNumber, futureTotal),
  };
}

/**
 * Parses a canonical two-line chord sheet body into unique `sections` and an ordered `arrangement`.
 * Identical sections (same label & content) reuse the same section ID in `arrangement`.
 */
export function parseBodyToStructure(body = '') {
  const lines = String(body ?? '').replace(/\r\n?/g, '\n').split('\n');
  const rawBlocks = [];
  let current = null;

  for (const line of lines) {
    const header = SECTION_HEADER.exec(line);
    if (header) {
      if (current && (current.lines.some((l) => l.trim() !== '') || current.rawLabel)) {
        rawBlocks.push(current);
      }
      current = { rawLabel: header[1].trim(), lines: [] };
      continue;
    }

    if (!current) {
      if (line.trim() === '') continue;
      current = { rawLabel: '', lines: [line] };
    } else {
      current.lines.push(line);
    }
  }

  if (current && (current.lines.some((l) => l.trim() !== '') || current.rawLabel)) {
    rawBlocks.push(current);
  }

  const rawSections = [];
  const arrangement = [];
  const bySignature = new Map();
  const usedIds = new Set();

  for (const block of rawBlocks) {
    const content = block.lines.join('\n').replace(/^\n+|\n+$/g, '');
    if (!content && !block.rawLabel) continue;

    const type = classifySection(block.rawLabel);
    const sig = `${type}::${block.rawLabel.trim().toLowerCase()}::${content}`;

    if (bySignature.has(sig)) {
      arrangement.push(bySignature.get(sig));
      continue;
    }

    const prefix = blockStyleFor(type).prefix.toLowerCase();
    let seq = 1;
    let id = `${prefix}${seq}`;
    while (usedIds.has(id)) {
      seq += 1;
      id = `${prefix}${seq}`;
    }
    usedIds.add(id);

    rawSections.push({ id, type, label: block.rawLabel, content });
    arrangement.push(id);
    bySignature.set(sig, id);
  }

  if (rawSections.length === 0 && String(body ?? '').trim() !== '') {
    const fallback = {
      id: 'v1',
      type: 'verse',
      code: 'V1',
      label: 'Estrofa 1',
      content: String(body).trim(),
    };
    return { sections: [fallback], arrangement: ['v1'] };
  }

  return { sections: renumberSections(rawSections), arrangement };
}

/** Rebuilds the canonical two-line text body from `sections` and `arrangement`. */
export function structureToBody(sections = [], arrangement = []) {
  const byId = new Map(sections.map((section) => [section.id, section]));
  const chunks = [];

  for (const id of arrangement) {
    const section = byId.get(id);
    if (!section) continue;
    const header = `[${section.label}]`;
    chunks.push(section.content ? `${header}\n${section.content}` : header);
  }

  return chunks.join('\n\n').trim();
}

/** Safely resolves `{ sections, arrangement }` from a song row, always normalised to Spanish. */
export function resolveSongStructure(song) {
  if (song?.sectionsJson && song?.arrangementJson) {
    try {
      const parsedSections = JSON.parse(song.sectionsJson);
      const arrangement = JSON.parse(song.arrangementJson);
      if (Array.isArray(parsedSections) && Array.isArray(arrangement) && parsedSections.length > 0) {
        return { sections: renumberSections(parsedSections), arrangement };
      }
    } catch {
      // Fall back to parsing body below.
    }
  }
  return parseBodyToStructure(song?.body ?? '');
}

/**
 * Converts a two-line chords-over-lyrics block into inline ChordPro (`A [G]Dios sea la gloria`)
 * for editing in the SongStage split-screen editor.
 */
export function textToChordPro(content = '') {
  const lines = tokenizeSheet(String(content ?? ''));
  const out = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];

    if (line.type === 'chords') {
      const next = lines[i + 1];
      if (next && next.type === 'lyrics') {
        const lyric = next.text;
        let result = '';
        let cursor = 0;

        for (const token of line.tokens) {
          const col = token.column;
          if (col > cursor) {
            if (col <= lyric.length) {
              result += lyric.slice(cursor, col);
              cursor = col;
            } else {
              result += lyric.slice(cursor);
              cursor = lyric.length;
              result += ' '.repeat(Math.max(1, col - cursor));
            }
          }
          result += token.chord ? `[${token.text}]` : token.text;
        }

        if (cursor < lyric.length) result += lyric.slice(cursor);
        out.push(result.trimEnd());
        i += 1;
      } else {
        const parts = [];
        let cursor = 0;
        for (const token of line.tokens) {
          if (token.column > cursor) parts.push(line.text.slice(cursor, token.column));
          parts.push(token.chord ? `[${token.text}]` : token.text);
          cursor = token.column + token.text.length;
        }
        if (cursor < line.text.length) parts.push(line.text.slice(cursor));
        out.push(parts.join('').trimEnd());
      }
      continue;
    }

    if (line.type === 'blank') {
      out.push('');
      continue;
    }

    out.push(line.text);
  }

  return out.join('\n').trimEnd();
}

/**
 * Transposes every inline `[Chord]` inside ChordPro text by `semitones`.
 * Non-chord brackets are left untouched.
 */
export function transposeChordPro(text = '', semitones = 0) {
  if (!semitones) return text;
  return String(text ?? '').replace(/\[([^\]]+)\]/g, (full, inner) => {
    const trimmed = inner.trim();
    if (!trimmed || !isChord(trimmed)) return full;
    return `[${transposeName(trimmed, semitones)}]`;
  });
}

const MAJOR_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const MAJOR_FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const FLAT_KEYS = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Dm', 'Gm', 'Cm', 'Fm', 'Bbm', 'Ebm']);
const NOTE_INDEX = {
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

export const KEY_ROOTS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

/** Shortest signed semitone distance (-5..+6) from one key root to another. */
export function semitonesBetweenKeys(fromKey = 'C', toKey = 'C') {
  const rootOf = (k) => {
    const m = /^([A-G][#b]?)/i.exec(String(k ?? '').trim());
    if (!m) return null;
    return m[1][0].toUpperCase() + (m[1][1] ?? '');
  };
  const a = NOTE_INDEX[rootOf(fromKey) ?? 'C'];
  const b = NOTE_INDEX[rootOf(toKey) ?? 'C'];
  if (a === undefined || b === undefined) return 0;
  let diff = (b - a + 12) % 12;
  if (diff > 6) diff -= 12;
  return diff;
}

/**
 * Returns the 6 primary diatonic chords for a given musical key (for the Alt+1..Alt+6 bar).
 * Major key: I, ii, iii, IV, V, vi
 * Minor key: i, III, iv, v, VI, VII
 */
export function diatonicChordsForKey(rawKey = '') {
  const key = String(rawKey ?? '').trim() || 'C';
  const match = /^([A-G][#b]?)(m)?$/i.exec(key);
  if (!match) return ['C', 'Dm', 'Em', 'F', 'G', 'Am'];

  const root = match[1][0].toUpperCase() + (match[1][1] ?? '');
  const minor = Boolean(match[2]);
  const index = NOTE_INDEX[root];
  if (index === undefined) return ['C', 'Dm', 'Em', 'F', 'G', 'Am'];

  const scale = FLAT_KEYS.has(root + (minor ? 'm' : '')) ? MAJOR_FLAT : MAJOR_SHARP;
  const note = (semitones) => scale[(index + semitones) % 12];

  if (minor) {
    return [`${note(0)}m`, note(3), `${note(5)}m`, `${note(7)}m`, note(8), note(10)];
  }
  return [note(0), `${note(2)}m`, `${note(4)}m`, note(5), note(7), `${note(9)}m`];
}
