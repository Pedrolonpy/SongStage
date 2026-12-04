import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGuidePages,
  buildOrderTableRows,
  formatGuideDate,
  solveSongPageLayout,
  stripChordsToLyrics,
} from './layout.js';

describe('Worship Guide adaptive A4 layout engine', () => {
  it('formats YYYY-MM-DD dates as DD/MM/YYYY', () => {
    assert.equal(formatGuideDate('2026-12-06'), '06/12/2026');
  });

  it('strips inline chords and chord-only lines in Solo letra mode', () => {
    const lyrics = stripChordsToLyrics('[G]Sublime [C]gracia del Se[D]ñor\nG  D  Em\nQue a un infeliz salvó');
    assert.deepEqual(lyrics, ['Sublime gracia del Señor', 'Que a un infeliz salvó']);
  });

  it('uses 1 column with large font for short songs and switches to 2 columns for long songs', () => {
    const shortBlocks = [
      { id: 'v1', type: 'verse', label: 'Estrofa 1', isChorus: false, lyricLines: ['Línea uno', 'Línea dos'], content: 'Línea uno\nLínea dos' },
      { id: 'c1', type: 'chorus', label: 'Coro 1', isChorus: true, lyricLines: ['Coro uno', 'Coro dos'], content: 'Coro uno\nCoro dos' },
    ];
    const shortLayout = solveSongPageLayout({
      blocks: shortBlocks,
      includeChords: false,
      item: {},
      nextSteps: [],
    });
    assert.equal(shortLayout.columns, 1);
    assert.ok(shortLayout.fontSizePt >= 15);

    const longBlocks = Array.from({ length: 10 }, (_, idx) => ({
      id: `v${idx + 1}`,
      type: idx % 2 === 0 ? 'verse' : 'chorus',
      label: idx % 2 === 0 ? `Estrofa ${idx + 1}` : `Coro ${idx + 1}`,
      isChorus: idx % 2 === 1,
      lyricLines: ['Esta es una línea larga de alabanza para probar la maquetación', 'Segunda línea de estrofa', 'Tercera línea de estrofa', 'Cuarta línea de estrofa'],
      content: 'Esta es una línea larga de alabanza\nSegunda línea\nTercera línea\nCuarta línea',
    }));
    const longLayout = solveSongPageLayout({
      blocks: longBlocks,
      includeChords: false,
      item: { verseText: 'Porque de tal manera amó Dios al mundo...', verseRef: 'Juan 3:16' },
      nextSteps: [{ type: 'prayer_announcements', prayerItems: ['Petición 1', 'Petición 2'], announcementItems: ['Aviso 1'] }],
    });
    assert.equal(longLayout.columns, 2);
    assert.equal(longLayout.columnBlocks.length, 2);
    assert.ok(longLayout.columnBlocks[0].length > 0 && longLayout.columnBlocks[1].length > 0);
  });

  it('automatically groups consecutive trailing moments onto the last song page and builds order table', () => {
    const songs = [
      { id: 1, title: 'Sublime Gracia', songKey: 'G', body: '[Estrofa 1]\nSublime gracia del Señor' },
      { id: 2, title: 'A Dios Sea la Gloria', songKey: 'G', body: '[Estrofa 1]\nA Dios sea la gloria' },
    ];
    const guide = {
      title: 'GUÍA DE DIRECCIÓN DE CULTO',
      churchName: 'Iglesia Cristiana Evangélica',
      serviceDate: '2026-12-06',
      includeChords: false,
      items: [
        { id: 't1', type: 'order_table' },
        { id: 'o1', type: 'opening', responsible: 'Juan', verseRef: 'Salmo 100' },
        { id: 's1', type: 'song', songId: 1, responsible: 'Alabanza' },
        { id: 'm1', type: 'moment', momentLabel: 'Ofrenda', responsible: 'Pedro', detail: 'Diezmos y ofrendas' },
        { id: 's2', type: 'song', songId: 2, responsible: 'Alabanza' },
        { id: 'm2', type: 'moment', momentLabel: 'Cena del Señor', responsible: 'Pastor', notes: 'Pan y Vino: Carlos' },
        { id: 'm3', type: 'moment', momentLabel: 'Oración Final', responsible: 'Pastor' },
      ],
    };

    const rows = buildOrderTableRows(guide.items, new Map(songs.map((s) => [s.id, s])), false);
    assert.equal(rows.length, 6);
    assert.equal(rows[1].moment, 'Alabanza 1');
    assert.equal(rows[3].moment, 'Alabanza 2');

    const pages = buildGuidePages(guide, songs);
    assert.equal(pages.length, 3); // Cover + Song 1 + Song 2
    assert.equal(pages[1].nextSteps.length, 1);
    assert.equal(pages[1].nextSteps[0].momentLabel, 'Ofrenda');
    assert.equal(pages[2].nextSteps.length, 2);
    assert.equal(pages[2].nextSteps[0].momentLabel, 'Cena del Señor');
    assert.equal(pages[2].nextSteps[1].momentLabel, 'Oración Final');
  });
});
