import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLOCK_TYPES,
  classifySection,
  diatonicChordsForKey,
  nextSectionPreview,
  parseBodyToStructure,
  renumberSections,
  resolveSongStructure,
  semitonesBetweenKeys,
  structureToBody,
  textToChordPro,
  transposeChordPro,
} from './blocks.js';

test('catalog contains all 15 section types and classifies Spanish/English headings', () => {
  assert.equal(BLOCK_TYPES.length, 15);
  assert.equal(classifySection('Estrofa 1'), 'verse');
  assert.equal(classifySection('Verse 2'), 'verse');
  assert.equal(classifySection('Coro'), 'chorus');
  assert.equal(classifySection('Chorus 1'), 'chorus');
  assert.equal(classifySection('Pre-Chorus'), 'pre-chorus');
  assert.equal(classifySection('Post-coro'), 'post-chorus');
  assert.equal(classifySection('Estribillo'), 'refrain');
  assert.equal(classifySection('Puente'), 'bridge');
  assert.equal(classifySection('Bridge'), 'bridge');
  assert.equal(classifySection('Intro'), 'intro');
  assert.equal(classifySection('Outro'), 'outro');
  assert.equal(classifySection('Final'), 'final');
  assert.equal(classifySection('Instrumental'), 'instrumental');
  assert.equal(classifySection('Interludio'), 'interlude');
  assert.equal(classifySection('Coda'), 'coda');
  assert.equal(classifySection('Vuelta'), 'vuelta');
  assert.equal(classifySection('Vamp'), 'vamp');
  assert.equal(classifySection('Breakdown'), 'breakdown');
});

test('translates English section headings to Spanish with exact SongStage codes', () => {
  const body = [
    '[Intro]',
    'G  D',
    '',
    '[Verse 1]',
    'G       D',
    'Primera linea',
    '',
    '[Pre-Chorus]',
    'Em    C',
    'Subiendo',
    '',
    '[Chorus]',
    'C      G',
    'Este es el coro',
    '',
    '[Bridge]',
    'Am    D',
    'Puente aqui',
    '',
    '[Outro]',
    'G',
    'Fin',
  ].join('\n');

  const { sections } = parseBodyToStructure(body);
  assert.deepEqual(
    sections.map((s) => `${s.code} ${s.label}`),
    ['IN Intro', 'V1 Estrofa 1', 'PC Pre-coro', 'C1 Coro 1', 'P Puente', 'O Outro'],
  );
});

test('renumberSections never allows duplicate numbers when duplicating or reordering', () => {
  const duplicated = renumberSections([
    { id: 'v1', type: 'verse', label: 'Estrofa 1' },
    { id: 'v3', type: 'verse', label: '' }, // duplicate inserted right below V1
    { id: 'v2', type: 'verse', label: 'Estrofa 2' },
    { id: 'p1', type: 'bridge', label: 'Puente' },
    { id: 'p2', type: 'bridge', label: '' },
  ]);

  assert.deepEqual(
    duplicated.map((s) => `${s.code} ${s.label}`),
    ['V1 Estrofa 1', 'V2 Estrofa 2', 'V3 Estrofa 3', 'P1 Puente 1', 'P2 Puente 2'],
  );
});

test('nextSectionPreview suggests the next available number for Estrofa and Coro', () => {
  const existing = [
    { id: 'v1', type: 'verse' },
    { id: 'v2', type: 'verse' },
    { id: 'v3', type: 'verse' },
    { id: 'c1', type: 'chorus' },
  ];
  assert.deepEqual(nextSectionPreview(existing, 'verse'), { type: 'verse', code: 'V4', label: 'Estrofa 4' });
  assert.deepEqual(nextSectionPreview(existing, 'chorus'), { type: 'chorus', code: 'C2', label: 'Coro 2' });
  assert.deepEqual(nextSectionPreview(existing, 'bridge'), { type: 'bridge', code: 'P', label: 'Puente' });
});

test('parses body into unique sections and deduplicates identical repeated blocks in arrangement', () => {
  const body = [
    '[Intro]',
    'G  D  Em  C',
    '',
    '[Estrofa 1]',
    'G         D',
    'Primera linea',
    '',
    '[Coro 1]',
    'C      G',
    'Este es el coro',
    '',
    '[Estrofa 2]',
    'G         D',
    'Segunda linea',
    '',
    '[Coro 1]',
    'C      G',
    'Este es el coro',
  ].join('\n');

  const { sections, arrangement } = parseBodyToStructure(body);

  assert.equal(sections.length, 4);
  assert.deepEqual(
    sections.map((s) => s.code),
    ['IN', 'V1', 'C1', 'V2'],
  );
  assert.deepEqual(arrangement, ['in1', 'v1', 'c1', 'v2', 'c1']);
});

test('rebuilds body in custom arrangement order including repeated blocks', () => {
  const sections = [
    { id: 'v1', type: 'verse', code: 'V1', label: 'Estrofa 1', content: 'G\nHola' },
    { id: 'c1', type: 'chorus', code: 'C1', label: 'Coro 1', content: 'C\nCoro' },
  ];
  const rebuilt = structureToBody(sections, ['c1', 'v1', 'c1']);
  assert.equal(rebuilt, '[Coro 1]\nC\nCoro\n\n[Estrofa 1]\nG\nHola\n\n[Coro 1]\nC\nCoro');
});

test('resolveSongStructure normalises older persisted English sections to Spanish', () => {
  const saved = resolveSongStructure({
    body: 'ignored',
    sectionsJson: JSON.stringify([
      { id: 'v1', type: 'verse', code: 'V1', label: 'Verse 1', content: 'G\nTest' },
      { id: 'pu', type: 'bridge', code: 'PU', label: 'Bridge', content: 'D\nTest' },
      { id: 'ou', type: 'outro', code: 'OU', label: 'Outro', content: 'G\nEnd' },
    ]),
    arrangementJson: JSON.stringify(['v1', 'pu', 'ou']),
  });
  assert.deepEqual(
    saved.sections.map((s) => `${s.code} ${s.label}`),
    ['V1 Estrofa 1', 'P Puente', 'O Outro'],
  );
});

test('textToChordPro converts two-line chords-over-lyrics to inline ChordPro', () => {
  const twoLine = '  G          D\nA Dios sea la gloria';
  assert.equal(textToChordPro(twoLine), 'A [G]Dios sea la[D] gloria');
});

test('transposeChordPro transposes all inline chords and preserves non-chord text', () => {
  assert.equal(transposeChordPro('A [G]Dios sea la [D/F#]gloria [Em7]', 2), 'A [A]Dios sea la [E/Ab]gloria [F#m7]');
  assert.equal(semitonesBetweenKeys('G', 'A'), 2);
  assert.equal(semitonesBetweenKeys('C', 'Bb'), -2);
});

test('diatonicChordsForKey returns the 6 main diatonic chords', () => {
  assert.deepEqual(diatonicChordsForKey('G'), ['G', 'Am', 'Bm', 'C', 'D', 'Em']);
  assert.deepEqual(diatonicChordsForKey('Am'), ['Am', 'C', 'Dm', 'Em', 'F', 'G']);
  assert.deepEqual(diatonicChordsForKey('F'), ['F', 'Gm', 'Am', 'Bb', 'C', 'Dm']);
});
