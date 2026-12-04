import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeHexColor,
  parseReflectionBlocks,
  sanitizeReflectionHtml,
  stripReflectionHtml,
} from './rich-text.js';

test('normalizeHexColor converts rgb() and short hex to uppercase 6-digit hex', () => {
  assert.equal(normalizeHexColor('#abc'), '#AABBCC');
  assert.equal(normalizeHexColor('rgb(18, 34, 42)'), '#12222A');
  assert.equal(normalizeHexColor('transparent'), null);
});

test('sanitizeReflectionHtml wraps plain text lines into paragraphs and strips dangerous tags', () => {
  const plain = sanitizeReflectionHtml('Primera línea\nSegunda línea');
  assert.equal(plain, '<p>Primera línea</p><p>Segunda línea</p>');

  const dirty = '<p>Hola <script>alert(1)</script><strong onclick="x()">mundo</strong></p>';
  const clean = sanitizeReflectionHtml(dirty);
  assert.equal(clean, '<p>Hola <strong>mundo</strong></p>');
});

test('parseReflectionBlocks preserves bold, italic, colors, highlights, and lists', () => {
  const html =
    '<p>Bienvenidos con <strong>gozo</strong> y <em>gratitud</em>.</p>' +
    '<ul><li><span style="color:#12222A">Punto uno</span></li>' +
    '<li><mark style="background-color:#FEF08A">Resaltado</mark></li></ul>' +
    '<ol><li>Primero</li><li>Segundo</li></ol>';

  const blocks = parseReflectionBlocks(html);
  assert.equal(blocks.length, 5);

  assert.equal(blocks[0].kind, 'paragraph');
  assert.deepEqual(
    blocks[0].runs.map((r) => ({ text: r.text, bold: r.bold, italic: r.italic })),
    [
      { text: 'Bienvenidos con ', bold: false, italic: false },
      { text: 'gozo', bold: true, italic: false },
      { text: ' y ', bold: false, italic: false },
      { text: 'gratitud', bold: false, italic: true },
      { text: '.', bold: false, italic: false },
    ],
  );

  assert.equal(blocks[1].kind, 'ul');
  assert.equal(blocks[1].runs[0].color, '#12222A');

  assert.equal(blocks[2].kind, 'ul');
  assert.equal(blocks[2].runs[0].highlight, '#FEF08A');

  assert.equal(blocks[3].kind, 'ol');
  assert.equal(blocks[3].index, 1);
  assert.equal(blocks[4].kind, 'ol');
  assert.equal(blocks[4].index, 2);

  assert.match(stripReflectionHtml(html), /• Punto uno/);
  assert.match(stripReflectionHtml(html), /1\. Primero/);
});
