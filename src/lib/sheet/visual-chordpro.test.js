import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildChordProLines,
  extractUsedChords,
  lineToCharWords,
  lineToSegments,
  moveChordInLines,
  parseChordProLines,
  setChordInLines,
} from './visual-chordpro.js';

describe('visual ChordPro manipulation', () => {
  it('round-trips inline ChordPro losslessly', () => {
    const src = '[G]Sublime [C]gracia del Se[D]ñor\n[Em]Perdido y [D]Él me ha[G]lló';
    const parsed = parseChordProLines(src);
    assert.equal(buildChordProLines(parsed), src);
  });

  it('inserts, replaces, and deletes chords at exact word positions', () => {
    const lines = parseChordProLines('Sublime gracia del Señor');
    const inserted = setChordInLines(lines, 0, 8, 'C');
    assert.equal(buildChordProLines(inserted), 'Sublime [C]gracia del Señor');

    const replaced = setChordInLines(inserted, 0, 8, 'Cmaj7');
    assert.equal(buildChordProLines(replaced), 'Sublime [Cmaj7]gracia del Señor');

    const deleted = setChordInLines(replaced, 0, 8, '');
    assert.equal(buildChordProLines(deleted), 'Sublime gracia del Señor');
  });

  it('moves a chord horizontally on the same line and across lines', () => {
    const lines = parseChordProLines('[G]Sublime gracia del Señor\nQue a un infeliz salvó');
    const movedSameLine = moveChordInLines(
      lines,
      { lineIdx: 0, index: 0, isChordOnly: false, chordIdx: null },
      { lineIdx: 0, index: 8, isChordOnly: false, chordIdx: null },
    );
    assert.equal(buildChordProLines(movedSameLine), 'Sublime [G]gracia del Señor\nQue a un infeliz salvó');

    const movedCrossLine = moveChordInLines(
      movedSameLine,
      { lineIdx: 0, index: 8, isChordOnly: false, chordIdx: null },
      { lineIdx: 1, index: 0, isChordOnly: false, chordIdx: null },
    );
    assert.equal(buildChordProLines(movedCrossLine), 'Sublime gracia del Señor\n[G]Que a un infeliz salvó');
  });

  it('splits lines into segments anchored at words and mid-word chords', () => {
    const [line] = parseChordProLines('Sub[G]lime gracia');
    const segs = lineToSegments(line);
    assert.equal(segs[0].text, 'Sub');
    assert.equal(segs[1].text, 'lime ');
    assert.equal(segs[1].chord, 'G');
    assert.equal(segs[2].text, 'gracia');
  });

  it('extracts distinct chords used across blocks', () => {
    const chords = extractUsedChords(['[G]Uno [C]dos [G]tres', '[Em7]Cuatro [D/F#]cinco']);
    assert.deepEqual(chords, ['G', 'C', 'Em7', 'D/F#']);
  });

  it('splits lines into letter-by-letter character cells grouped by word with mid-word flags', () => {
    const [line] = parseChordProLines('qu[D]ien es');
    const { groups } = lineToCharWords(line);
    // "quien", " ", "es", trailing slot
    assert.equal(groups.length, 4);
    assert.equal(groups[0].length, 5);
    assert.equal(groups[0][2].char, 'i');
    assert.equal(groups[0][2].chord, 'D');
    assert.equal(groups[0][2].isMidWordNext, true);
    assert.equal(groups[0][4].isMidWordNext, false);
  });
});
