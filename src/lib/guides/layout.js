import { tokenizeSheet } from '../sheet/tokenize.js';
import { transposeSheet } from '../sheet/transpose.js';
import { chordproToText } from '../sheet/chordpro-to-text.js';
import { parseBodyToStructure, resolveSongStructure, semitonesBetweenKeys } from '../sheet/blocks.js';

export const A4_WIDTH_PT = 595.28;
export const A4_HEIGHT_PT = 841.89;
export const A4_MARGIN_X = 38;
export const A4_MARGIN_TOP = 34;
export const A4_MARGIN_BOTTOM = 36;
export const A4_HEADER_HEIGHT = 64;
export const A4_USABLE_HEIGHT = A4_HEIGHT_PT - A4_MARGIN_TOP - A4_MARGIN_BOTTOM - A4_HEADER_HEIGHT;

export function getA4Dimensions(orientation = 'portrait') {
  const isLandscape = orientation === 'landscape';
  const widthPt = isLandscape ? A4_HEIGHT_PT : A4_WIDTH_PT;
  const heightPt = isLandscape ? A4_WIDTH_PT : A4_HEIGHT_PT;
  const usableHeightPt = heightPt - A4_MARGIN_TOP - A4_MARGIN_BOTTOM - A4_HEADER_HEIGHT;
  return { widthPt, heightPt, usableHeightPt, isLandscape };
}

export function formatGuideDate(iso = '') {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? '').trim());
  if (!m) return String(iso ?? '');
  return `${m[3]}/${m[2]}/${m[1]}`;
}

/**
 * Strips inline `[Chord]` markers and chord-only lines so `Solo letra` mode shows pure,
 * crisp lyrics without any chord clutter.
 */
export function stripChordsToLyrics(content = '') {
  const raw = String(content ?? '').replace(/\[[^\]]+\]/g, '');
  const tokens = tokenizeSheet(raw);
  const out = [];
  for (const line of tokens) {
    if (line.type === 'chords' || line.type === 'tab' || line.type === 'section') continue;
    if (line.type === 'blank') {
      if (out.length > 0 && out[out.length - 1] !== '') out.push('');
      continue;
    }
    const clean = line.text.trim();
    if (clean) out.push(clean);
  }
  while (out.length > 0 && out[out.length - 1] === '') out.pop();
  return out;
}

/**
 * Resolves the ordered section blocks for a song item in the worship guide, applying
 * `lyricsOverride` (if present) or the linked SQLite song, plus transposition when `includeChords`.
 */
export function resolveGuideSongBlocks(item, song, includeChords) {
  let rawBody = '';
  let sections = [];
  let arrangement = [];

  if (item.lyricsOverride && item.lyricsOverride.trim()) {
    const converted = chordproToText(item.lyricsOverride);
    rawBody = converted.body;
    const parsed = parseBodyToStructure(rawBody);
    sections = parsed.sections;
    arrangement = parsed.arrangement;
  } else if (song) {
    const resolved = resolveSongStructure(song);
    sections = resolved.sections;
    arrangement = resolved.arrangement;
  }

  const byId = new Map(sections.map((s) => [s.id, s]));
  const ordered = arrangement.map((id) => byId.get(id)).filter(Boolean);

  const semitones =
    includeChords && song?.songKey && item.songKey
      ? semitonesBetweenKeys(song.songKey, item.songKey)
      : 0;

  return ordered.map((sec) => {
    const isChorus = sec.type === 'chorus' || sec.type === 'refrain';
    if (!includeChords) {
      return {
        id: sec.id,
        type: sec.type,
        code: sec.code,
        label: sec.label,
        isChorus,
        lyricLines: stripChordsToLyrics(sec.content),
        content: sec.content,
        transpose: 0,
      };
    }

    const transposedLines = transposeSheet(tokenizeSheet(sec.content ?? ''), semitones);
    const visualLineCount = transposedLines.reduce((count, l) => {
      if (l.type === 'chords') return count + 1;
      if (l.type === 'lyrics') return count + 1;
      if (l.type === 'blank') return count + 0.5;
      return count;
    }, 0);

    return {
      id: sec.id,
      type: sec.type,
      code: sec.code,
      label: sec.label,
      isChorus,
      lyricLines: stripChordsToLyrics(sec.content),
      content: sec.content,
      transpose: semitones,
      visualLineCount,
    };
  });
}

/**
 * Builds the 3-column "ORDEN DEL CULTO" table automatically from all other guide blocks.
 */
export function buildOrderTableRows(items = [], songsById = new Map(), includeChords = false) {
  const rows = [];
  let songCounter = 0;

  for (const item of items) {
    if (item.type === 'order_table') continue;

    if (item.type === 'opening') {
      rows.push({
        moment: item.momentLabel || 'Apertura, Bienvenida y Oración',
        responsible: item.responsible || '—',
        detail: item.verseRef ? `Lectura: ${item.verseRef}` : item.detail || 'Bienvenida y oración inicial',
        notes: item.notes || '',
      });
      continue;
    }

    if (item.type === 'song') {
      songCounter += 1;
      const song = item.songId ? songsById.get(Number(item.songId)) : null;
      const title = song?.title || item.detail || 'Canción sin seleccionar';
      const key = item.songKey || song?.songKey || '';
      rows.push({
        moment: `Alabanza ${songCounter}`,
        responsible: item.responsible || 'Alabanza',
        detail: includeChords && key ? `${title} (${key})` : title,
        notes: item.verseRef ? `Versículo: ${item.verseRef}` : '',
      });
      continue;
    }

    if (item.type === 'prayer') {
      rows.push({
        moment: item.momentLabel || 'Oración',
        responsible: item.responsible || '—',
        detail: item.detail || 'Oración',
        notes: '',
      });
      continue;
    }

    if (item.type === 'prayer_announcements') {
      const pCount = item.prayerItems?.length ?? 0;
      const aCount = item.announcementItems?.length ?? 0;
      const parts = [];
      if (pCount > 0) parts.push(`${pCount} petición${pCount === 1 ? '' : 'es'} de oración`);
      if (aCount > 0) parts.push(`${aCount} aviso${aCount === 1 ? '' : 's'}`);
      rows.push({
        moment: item.momentLabel || 'Oración y Avisos',
        responsible: item.responsible || '—',
        detail: parts.join(' · ') || 'Peticiones de oración y avisos',
        notes: item.notes || '',
      });
      continue;
    }

    rows.push({
      moment: item.momentLabel || 'Momento de Culto',
      responsible: item.responsible || '—',
      detail: item.detail || '—',
      notes: item.notes || '',
    });
  }

  return rows;
}

/**
 * Estimates the vertical height (in pt) of a section block at a given fontSize and column count.
 */
function estimateBlockHeight(block, fontSizePt, includeChords, colWidthPt) {
  const avgCharW = fontSizePt * 0.54;
  // Solo letra: fluid text without card box (compact vertical chrome)
  // Con acordes: SongStage rounded card with top pill badge
  const charsPerLine = Math.max(16, Math.floor((colWidthPt - (includeChords ? 24 : 8)) / avgCharW));
  const chromeH = includeChords ? 35 : fontSizePt * 1.15 + 10;

  if (!includeChords) {
    let wrappedLines = 0;
    for (const line of block.lyricLines) {
      if (!line) {
        wrappedLines += 0.5;
      } else {
        wrappedLines += Math.max(1, Math.ceil(line.length / charsPerLine));
      }
    }
    return chromeH + wrappedLines * (fontSizePt * 1.38);
  }

  // With chords: each chord+lyric pair takes ~2.35 * fontSizePt
  const lines = tokenizeSheet(block.content ?? '');
  let h = chromeH;
  for (let i = 0; i < lines.length; i += 1) {
    const l = lines[i];
    if (l.type === 'chords') {
      const next = lines[i + 1];
      if (next && next.type === 'lyrics') {
        const wraps = Math.max(1, Math.ceil(next.text.length / charsPerLine));
        h += wraps * (fontSizePt * 2.38 + 2);
        i += 1;
      } else {
        h += fontSizePt * 1.35;
      }
    } else if (l.type === 'lyrics') {
      const wraps = Math.max(1, Math.ceil(l.text.length / charsPerLine));
      h += wraps * (fontSizePt * 1.35);
    } else if (l.type === 'blank') {
      h += fontSizePt * 0.6;
    }
  }
  return h;
}

function estimateTopVerseHeight(item) {
  if (!item.verseText && !item.verseRef) return 0;
  const chars = (item.verseText?.length ?? 0) + (item.verseRef?.length ?? 0);
  const lines = Math.max(1, Math.ceil(chars / 78));
  return lines * 14 + 26;
}

function estimateBottomNextStepsHeight(nextSteps = []) {
  if (!nextSteps || nextSteps.length === 0) return 0;
  let total = 16; // divider + spacing
  for (const step of nextSteps) {
    if (step.type === 'prayer') {
      total += step.detail ? 40 : 28;
    } else if (step.type === 'prayer_announcements') {
      const maxRows = Math.max(step.prayerItems?.length ?? 0, step.announcementItems?.length ?? 0, 1);
      total += 28 + maxRows * 15 + 14;
    } else {
      const notesLines = step.notes ? Math.max(1, Math.ceil(step.notes.length / 75)) : 0;
      total += 32 + notesLines * 13 + 10;
    }
  }
  return Math.min(280, total);
}

/**
 * Balances whole section blocks into 2 columns without ever splitting a verse/chorus mid-stanza.
 */
export function balanceBlocksIntoTwoColumns(blocks, heights) {
  if (blocks.length <= 1) return [blocks, []];
  const total = heights.reduce((a, b) => a + b, 0);
  const half = total / 2;

  let bestSplit = 1;
  let bestDiff = Infinity;
  let acc = 0;

  for (let i = 0; i < blocks.length - 1; i += 1) {
    acc += heights[i];
    const diff = Math.abs(acc - half);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestSplit = i + 1;
    }
  }

  return [blocks.slice(0, bestSplit), blocks.slice(bestSplit)];
}

/**
 * Adaptive layout solver for a single song page:
 * - Expands font size up to 16pt (Solo letra) or 13pt (Con acordes) when space is abundant.
 * - Uses 1 column whenever the song fits comfortably at >= 10.5pt.
 * - Automatically switches to 2 balanced columns when a song is too long for 1 column at 10.5pt.
 */
export function solveSongPageLayout({
  blocks,
  includeChords,
  item,
  nextSteps = [],
  orientation = 'portrait',
  usableHeight,
}) {
  const dims = getA4Dimensions(orientation);
  const effUsable = usableHeight ?? dims.usableHeightPt;
  const songTitleH = 30;
  const topVerseH = estimateTopVerseHeight(item);
  const bottomH = estimateBottomNextStepsHeight(nextSteps);
  const availableH = Math.max(190, effUsable - songTitleH - topVerseH - bottomH);

  const singleColWidth = dims.widthPt - A4_MARGIN_X * 2;
  const twoColWidth = (singleColWidth - 20) / 2;

  // Landscape prefers 2 comfortable columns when there are at least 2 blocks
  const preferTwoCols = dims.isLandscape && blocks.length >= 2;

  if (!preferTwoCols) {
    const singleCandidates = includeChords
      ? [13, 12.5, 12, 11.5, 11, 10.5]
      : [16, 15, 14, 13, 12, 11.5, 11, 10.5];

    for (const pt of singleCandidates) {
      const heights = blocks.map((b) => estimateBlockHeight(b, pt, includeChords, singleColWidth));
      const totalH = heights.reduce((a, b) => a + b, 0);
      if (totalH <= availableH) {
        return {
          columns: 1,
          fontSizePt: pt,
          chordSizePt: Math.max(8.5, pt - 1),
          lineHeight: includeChords ? 1.28 : pt >= 14 ? 1.44 : 1.36,
          columnBlocks: [blocks],
          availableHeight: availableH,
        };
      }
    }
  }

  const twoColCandidates = includeChords
    ? [12.5, 12, 11.5, 11, 10.5, 10, 9.5, 9, 8.5]
    : [14, 13.5, 13, 12.5, 12, 11.5, 11, 10.5, 10, 9.5, 9];

  for (const pt of twoColCandidates) {
    const heights = blocks.map((b) => estimateBlockHeight(b, pt, includeChords, twoColWidth));
    const [left, right] = balanceBlocksIntoTwoColumns(blocks, heights);
    const leftH = left.reduce((sum, _, idx) => sum + heights[idx], 0);
    const rightH = right.reduce((sum, _, idx) => sum + heights[left.length + idx], 0);
    if (Math.max(leftH, rightH) <= availableH) {
      return {
        columns: 2,
        fontSizePt: pt,
        chordSizePt: Math.max(8, pt - 1),
        lineHeight: includeChords ? 1.24 : 1.34,
        columnBlocks: [left, right],
        availableHeight: availableH,
      };
    }
  }

  const fallbackPt = includeChords ? 8.5 : 9;
  const heights = blocks.map((b) => estimateBlockHeight(b, fallbackPt, includeChords, twoColWidth));
  const [left, right] = balanceBlocksIntoTwoColumns(blocks, heights);
  return {
    columns: 2,
    fontSizePt: fallbackPt,
    chordSizePt: Math.max(7.5, fallbackPt - 0.5),
    lineHeight: 1.22,
    columnBlocks: [left, right],
    availableHeight: availableH,
  };
}

/**
 * Builds the complete ordered list of A4 pages for both the Live Preview and jsPDF exporter.
 */
export function buildGuidePages(guide, songs = []) {
  const items = Array.isArray(guide?.items) ? guide.items : [];
  const songsById = new Map(songs.map((s) => [Number(s.id), s]));
  const includeChords = Boolean(guide?.includeChords);

  const pages = [];

  // Page 1: Cover / Order of Service Table + Opening block (if present)
  const hasOrderTable = items.some((i) => i.type === 'order_table');
  const openingBlocks = items.filter((i) => i.type === 'opening');
  const hasSongs = items.some((i) => i.type === 'song');

  // Any moments/prayer blocks that happen BEFORE the first song go on page 1 if there's a cover,
  // or if there are no songs at all they also appear on page 1.
  const firstSongIdx = items.findIndex((i) => i.type === 'song');
  const preSongMoments = (firstSongIdx === -1 ? items : items.slice(0, firstSongIdx)).filter(
    (i) => i.type === 'moment' || i.type === 'prayer' || i.type === 'prayer_announcements',
  );

  if (hasOrderTable || openingBlocks.length > 0 || !hasSongs) {
    pages.push({
      kind: 'cover',
      orderRows: hasOrderTable ? buildOrderTableRows(items, songsById, includeChords) : [],
      openingBlocks,
      extraMoments: preSongMoments,
    });
  }

  // Song Pages: each song starts on its own A4 page and automatically attaches any
  // consecutive `moment` / `prayer_announcements` blocks that follow it as "Siguiente paso".
  let songNumber = 0;
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    if (item.type !== 'song') continue;

    songNumber += 1;
    const song = item.songId ? songsById.get(Number(item.songId)) : null;
    const title = song?.title || item.detail || 'Canción sin seleccionar';
    const effectiveKey = item.songKey || song?.songKey || '';

    const nextSteps = [];
    let j = i + 1;
    while (j < items.length && items[j].type !== 'song') {
      if (items[j].type === 'moment' || items[j].type === 'prayer' || items[j].type === 'prayer_announcements') {
        nextSteps.push(items[j]);
      }
      j += 1;
    }

    const blocks = resolveGuideSongBlocks(item, song, includeChords);
    const layout = solveSongPageLayout({
      blocks,
      includeChords,
      item,
      nextSteps,
      orientation: guide?.orientation === 'landscape' ? 'landscape' : 'portrait',
    });

    pages.push({
      kind: 'song',
      itemId: item.id,
      songNumber,
      title,
      artist: song?.artist || '',
      effectiveKey,
      heading: `ALABANZA ${songNumber} - ${title.toUpperCase()}${includeChords && effectiveKey ? ` (${effectiveKey})` : ''}`,
      verseText: item.verseText || '',
      verseRef: item.verseRef || '',
      blocks,
      layout,
      nextSteps,
      includeChords,
    });
  }

  if (pages.length === 0) {
    pages.push({
      kind: 'cover',
      orderRows: [],
      openingBlocks: [],
      extraMoments: [],
    });
  }

  return pages;
}
