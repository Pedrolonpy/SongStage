'use client';

import { jsPDF } from 'jspdf';
import { tokenizeSheet } from '@/lib/sheet/tokenize';
import { transposeSheet } from '@/lib/sheet/transpose';
import { pairLine, wordsOf } from '@/lib/sheet/pair';
import { blockStyleFor } from '@/lib/sheet/blocks';
import {
  A4_MARGIN_BOTTOM,
  A4_MARGIN_TOP,
  A4_MARGIN_X,
  buildGuidePages,
  formatGuideDate,
} from '@/lib/guides/layout';
import { hexToRgbTuple, parseReflectionBlocks } from '@/lib/guides/rich-text';

function hexToRgb(hex, fallback = [18, 34, 42]) {
  if (typeof hex !== 'string') return fallback;
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim());
  if (!m) return fallback;
  return [Number.parseInt(m[1], 16), Number.parseInt(m[2], 16), Number.parseInt(m[3], 16)];
}

/**
 * Loads an SVG or image URL (or base64 data URL) onto an offscreen canvas and returns
 * a crisp high-DPI PNG data URL + aspect ratio.
 */
async function loadImageAsPng(src) {
  if (!src) return null;
  try {
    let imgUrl = src;
    let revoke = false;

    if (!src.startsWith('data:')) {
      const res = await fetch(src);
      if (!res.ok) return null;
      const blob = await res.blob();
      imgUrl = URL.createObjectURL(blob);
      revoke = true;
    }

    return await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const nw = img.naturalWidth || 300;
          const nh = img.naturalHeight || 300;
          const maxDim = 560;
          const factor = Math.min(3.5, maxDim / Math.max(nw, nh));
          const w = Math.max(48, Math.round(nw * factor));
          const h = Math.max(48, Math.round(nh * factor));

          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.clearRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/png');
          if (revoke) URL.revokeObjectURL(imgUrl);
          resolve({ dataUrl, aspect: nw / nh });
        } catch {
          if (revoke) URL.revokeObjectURL(imgUrl);
          resolve(null);
        }
      };
      img.onerror = () => {
        if (revoke) URL.revokeObjectURL(imgUrl);
        resolve(null);
      };
      img.src = imgUrl;
    });
  } catch {
    return null;
  }
}

function drawPageHeader(doc, guide, pageWidth, watermarkImg) {
  const pageHeight = doc.internal.pageSize.getHeight();

  // Ultra-subtle centered watermark (opacity 0.05 via jsPDF GState, scaled by watermarkSize 30-120%)
  if (guide.watermarkEnabled && watermarkImg?.dataUrl) {
    const aspect = watermarkImg.aspect || 1;
    const scalePct = Math.min(120, Math.max(30, Number(guide.watermarkSize) || 75)) / 100;
    const baseMax = Math.min(pageWidth, pageHeight) * 0.52 * scalePct;
    let wmW = baseMax;
    let wmH = wmW / aspect;
    if (wmH > baseMax) {
      wmH = baseMax;
      wmW = wmH * aspect;
    }
    doc.saveGraphicsState();
    doc.setGState(new doc.GState({ opacity: 0.05 }));
    doc.addImage(
      watermarkImg.dataUrl,
      'PNG',
      (pageWidth - wmW) / 2,
      (pageHeight - wmH) / 2,
      wmW,
      wmH,
    );
    doc.restoreGraphicsState();
  }

  const y = A4_MARGIN_TOP;
  const rightX = pageWidth - A4_MARGIN_X;

  // Church name (light subtle gray)
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(107, 114, 128); // #6B7280
  doc.text(String(guide.churchName || 'Iglesia Cristiana Evangélica').toUpperCase(), A4_MARGIN_X, y + 8);

  // Main guide title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(31, 41, 55); // #1F2937
  doc.text(String(guide.title || 'GUÍA DE DIRECCIÓN DE CULTO').toUpperCase(), A4_MARGIN_X, y + 23);

  // Soft date pill on top right
  const dateText = formatGuideDate(guide.serviceDate);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const dateW = Math.max(64, doc.getTextWidth(dateText) + 18);
  const dateX = rightX - dateW;
  doc.setFillColor(249, 250, 251);
  doc.setDrawColor(229, 231, 235); // #E5E7EB
  doc.setLineWidth(0.75);
  doc.roundedRect(dateX, y + 6, dateW, 18, 9, 9, 'FD');
  doc.setTextColor(75, 85, 99);
  doc.text(dateText, dateX + dateW / 2, y + 18, { align: 'center' });

  // Soft gray divider
  doc.setDrawColor(229, 231, 235); // #E5E7EB
  doc.setLineWidth(0.9);
  doc.line(A4_MARGIN_X, y + 33, rightX, y + 33);

  return y + 46;
}

function measureNextStepsHeight(doc, nextSteps, contentWidth) {
  if (!nextSteps || nextSteps.length === 0) return 0;
  let total = 12;
  for (const step of nextSteps) {
    if (step.type === 'prayer') {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      const dLines = step.detail ? doc.splitTextToSize(step.detail, contentWidth - 22) : [];
      total += 22 + (dLines.length > 0 ? dLines.length * 10.5 + 4 : 0) + 6;
    } else if (step.type === 'prayer_announcements') {
      const colW = (contentWidth - 12) / 2;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      const pLines = (step.prayerItems?.length ? step.prayerItems : ['—']).flatMap((p) =>
        doc.splitTextToSize(`• ${p}`, colW - 14),
      );
      const aLines = (step.announcementItems?.length ? step.announcementItems : ['—']).flatMap((a) =>
        doc.splitTextToSize(`• ${a}`, colW - 14),
      );
      total += 25 + Math.max(pLines.length, aLines.length) * 11.5 + 14;
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      const detailLines = step.detail ? doc.splitTextToSize(step.detail, contentWidth - 20) : [];
      const noteLines = step.notes ? doc.splitTextToSize(step.notes, contentWidth - 20) : [];
      total += 22 + detailLines.length * 11 + noteLines.length * 10.5 + 14;
    }
  }
  return total;
}

function drawNextStepBoxes(doc, nextSteps, startY, contentWidth) {
  let y = startY;
  const x = A4_MARGIN_X;

  doc.setDrawColor(229, 231, 235);
  doc.setLineWidth(0.75);
  doc.line(x, y, x + contentWidth, y);
  y += 10;

  for (const step of nextSteps) {
    // Compact horizontal strip for Simple Prayer ("Oración")
    if (step.type === 'prayer') {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      const dLines = step.detail ? doc.splitTextToSize(step.detail, contentWidth - 22) : [];
      const boxH = 22 + (dLines.length > 0 ? dLines.length * 10.5 + 4 : 0);

      doc.setFillColor(249, 250, 251);
      doc.setDrawColor(229, 231, 235);
      doc.setLineWidth(0.7);
      doc.roundedRect(x, y, contentWidth, boxH, 6, 6, 'FD');

      // Subtle left accent
      doc.setFillColor(107, 114, 128);
      doc.rect(x, y + 4, 2.5, boxH - 8, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(31, 41, 55);
      doc.text(String(step.momentLabel || 'ORACIÓN').toUpperCase(), x + 10, y + 14);

      if (step.responsible) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(75, 85, 99);
        doc.text(`Responsable: ${step.responsible}`, x + contentWidth - 10, y + 14, { align: 'right' });
      }

      if (dLines.length > 0) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(107, 114, 128);
        doc.text(dLines, x + 10, y + 25);
      }

      y += boxH + 6;
      continue;
    }

    // 2-column Prayer & Announcements
    if (step.type === 'prayer_announcements') {
      const colGap = 12;
      const colW = (contentWidth - colGap) / 2;
      const prayers = step.prayerItems?.length ? step.prayerItems : ['—'];
      const announcements = step.announcementItems?.length ? step.announcementItems : ['—'];

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      const prayerLines = prayers.flatMap((p) => doc.splitTextToSize(`• ${p}`, colW - 14));
      const annLines = announcements.flatMap((a) => doc.splitTextToSize(`• ${a}`, colW - 14));
      const bodyRows = Math.max(prayerLines.length, annLines.length);
      const boxH = 25 + bodyRows * 11.5 + 8;

      // Left: Oración
      doc.setFillColor(249, 250, 251);
      doc.setDrawColor(229, 231, 235);
      doc.setLineWidth(0.7);
      doc.roundedRect(x, y, colW, boxH, 6, 6, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(31, 41, 55);
      const pHeader = step.responsible ? `ORACIÓN / PETICIONES (${step.responsible})` : 'ORACIÓN / PETICIONES / GRATITUD';
      doc.text(doc.splitTextToSize(pHeader, colW - 14)[0], x + 8, y + 14);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(55, 65, 81);
      doc.text(prayerLines, x + 8, y + 25);

      // Right: Avisos
      const rightColX = x + colW + colGap;
      doc.setFillColor(254, 252, 232);
      doc.setDrawColor(222, 175, 0);
      doc.setLineWidth(0.65);
      doc.roundedRect(rightColX, y, colW, boxH, 6, 6, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(133, 77, 14);
      doc.text('AVISOS', rightColX + 8, y + 14);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(55, 65, 81);
      doc.text(annLines, rightColX + 8, y + 25);

      y += boxH + 7;
      continue;
    }

    // Standard Moment card
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    const detailLines = step.detail ? doc.splitTextToSize(step.detail, contentWidth - 20) : [];
    const noteLines = step.notes ? doc.splitTextToSize(step.notes, contentWidth - 20) : [];
    const boxH = 22 + detailLines.length * 11 + noteLines.length * 10.5 + (detailLines.length || noteLines.length ? 8 : 4);

    doc.setFillColor(249, 250, 251);
    doc.setDrawColor(229, 231, 235);
    doc.setLineWidth(0.7);
    doc.roundedRect(x, y, contentWidth, boxH, 6, 6, 'FD');

    doc.setFillColor(18, 34, 42);
    doc.rect(x, y + 4, 2.5, boxH - 8, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(31, 41, 55);
    doc.text(String(step.momentLabel || 'Momento de Culto').toUpperCase(), x + 10, y + 14);

    if (step.responsible) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(75, 85, 99);
      doc.text(`Responsable: ${step.responsible}`, x + contentWidth - 10, y + 14, { align: 'right' });
    }

    let innerY = y + 25;
    if (detailLines.length > 0) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(55, 65, 81);
      doc.text(detailLines, x + 10, innerY);
      innerY += detailLines.length * 11;
    }
    if (noteLines.length > 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8);
      doc.setTextColor(107, 114, 128);
      doc.text(noteLines, x + 10, innerY + 1);
    }

    y += boxH + 7;
  }

  return y;
}

/**
 * Pre-layouts the rows inside a single song section card so we know its EXACT height
 * before drawing the rounded white card + SongStage pill badge (never splits a card!).
 */
function layoutSongCardRows(doc, block, innerWidth, fontSizePt, chordSizePt, includeChords, lineHeight) {
  const rows = [];

  if (!includeChords) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSizePt);
    const stepH = fontSizePt * lineHeight;

    for (const rawLine of block.lyricLines) {
      if (!rawLine) {
        rows.push({ kind: 'blank', height: fontSizePt * 0.55 });
        continue;
      }
      const wrapped = doc.splitTextToSize(rawLine, innerWidth);
      for (const wLine of wrapped) {
        rows.push({ kind: 'lyric', text: wLine, height: stepH });
      }
    }
    return rows;
  }

  const lines = transposeSheet(tokenizeSheet(block.content ?? ''), block.transpose ?? 0);
  const chordLineH = chordSizePt * 1.15;
  const lyricLineH = fontSizePt * 1.22;
  const pairH = chordLineH + lyricLineH + 2;

  const measureChord = (t) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(chordSizePt);
    return doc.getTextWidth(t);
  };
  const measureLyric = (t) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSizePt);
    return doc.getTextWidth(t);
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (line.type === 'section') continue;
    if (line.type === 'blank') {
      rows.push({ kind: 'blank', height: fontSizePt * 0.55 });
      continue;
    }

    if (line.type === 'chords') {
      const next = lines[i + 1]?.type === 'lyrics' ? lines[i + 1] : null;
      if (next) {
        const words = wordsOf(pairLine(line, next));
        let curRow = [];
        let cursorX = 0;

        for (let wIdx = 0; wIdx < words.length; wIdx += 1) {
          const word = words[wIdx];
          const nextWordHasChord = Boolean(words[wIdx + 1]?.[0]?.chord);
          const segs = word.map((seg, sIdx) => {
            const cText = seg.chord?.text ?? '';
            const cW = cText ? measureChord(cText) + 3.5 : 0;
            const lW = seg.text ? measureLyric(seg.text) : 0;
            const nextSeg = word[sIdx + 1];
            const hasNextChord = Boolean(nextSeg?.chord) || (!nextSeg && nextWordHasChord);
            const isMidWord =
              Boolean(nextSeg) &&
              Boolean(seg.text) &&
              Boolean(nextSeg.text) &&
              !/\s$/.test(seg.text) &&
              !/^\s/.test(nextSeg.text);
            return {
              cText,
              lyric: seg.text ?? '',
              lW,
              w: hasNextChord ? Math.max(cW, lW) : lW,
              hyphen: hasNextChord && isMidWord && cW > lW + 2.5,
            };
          });

          const wordW = segs.reduce((s, a) => s + a.w, 0);
          if (cursorX > 0 && cursorX + wordW > innerWidth) {
            rows.push({ kind: 'paired', segs: curRow, height: pairH });
            curRow = [];
            cursorX = 0;
          }
          for (const seg of segs) {
            curRow.push({ ...seg, x: cursorX });
            cursorX += seg.w;
          }
        }
        if (curRow.length > 0) rows.push({ kind: 'paired', segs: curRow, height: pairH });
        i += 1;
      } else {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(chordSizePt);
        const wrapped = doc.splitTextToSize(line.text.trim(), innerWidth);
        for (const wLine of wrapped) {
          rows.push({ kind: 'chords-only', text: wLine, height: chordLineH + 2 });
        }
      }
      continue;
    }

    if (line.type === 'lyrics') {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(fontSizePt);
      const wrapped = doc.splitTextToSize(line.text, innerWidth);
      for (const wLine of wrapped) {
        rows.push({ kind: 'lyric', text: wLine, height: lyricLineH });
      }
    }
  }

  return rows;
}

/**
 * Renders a section in `Solo letra` mode: clean fluid text WITHOUT boxes/borders.
 * Verses are `normal` (#1F2937); Choruses are `bold` (#1F2937) keeping original capitalization.
 */
function drawSoloLetraBlock(doc, block, x, startY, colWidth, fontSizePt, lineHeight) {
  let y = startY;

  // Subtle section label
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(Math.max(7.5, fontSizePt - 3.5));
  doc.setTextColor(block.isChorus ? 161 : 107, block.isChorus ? 98 : 114, block.isChorus ? 7 : 128);
  doc.text(String(block.label || '').toUpperCase(), x, y + fontSizePt * 0.72);
  y += fontSizePt * 1.1;

  doc.setFont('helvetica', block.isChorus ? 'bold' : 'normal');
  doc.setFontSize(fontSizePt);
  doc.setTextColor(31, 41, 55); // #1F2937
  const stepH = fontSizePt * lineHeight;

  for (const rawLine of block.lyricLines) {
    if (!rawLine) {
      y += fontSizePt * 0.55;
      continue;
    }
    const wrapped = doc.splitTextToSize(rawLine, colWidth);
    for (const wLine of wrapped) {
      doc.text(wLine, x, y + fontSizePt * 0.88);
      y += stepH;
    }
  }

  return y + fontSizePt * 0.75;
}

/**
 * Draws a SongStage-styled rounded white section card (for `Con acordes`) OR fluid text (for `Solo letra`).
 */
function drawSongSectionCard(doc, block, x, cardY, colWidth, fontSizePt, chordSizePt, includeChords, lineHeight) {
  if (!includeChords) {
    return drawSoloLetraBlock(doc, block, x, cardY, colWidth, fontSizePt, lineHeight);
  }

  const padX = 10;
  const padTop = 14;
  const padBottom = 8;
  const innerWidth = colWidth - padX * 2;
  const rows = layoutSongCardRows(doc, block, innerWidth, fontSizePt, chordSizePt, includeChords, lineHeight);
  const rowsH = rows.reduce((sum, r) => sum + r.height, 0);
  const cardH = Math.max(28, padTop + rowsH + padBottom);

  // White rounded card with soft gray border (#E5E7EB)
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(229, 231, 235);
  doc.setLineWidth(0.75);
  doc.roundedRect(x, cardY, colWidth, cardH, 7, 7, 'FD');

  // Exact SongStage section badge straddling top-left border
  const style = blockStyleFor(block.type);
  const badgeBg = hexToRgb(style.printBg, [18, 34, 42]);
  const badgeText = hexToRgb(style.printLabelText ?? '#12222A', [18, 34, 42]);
  const circleText = hexToRgb(style.printCircleText ?? '#12222A', [18, 34, 42]);
  const code = block.code || style.prefix;
  const label = block.label || style.defaultLabel;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  const labelW = doc.getTextWidth(label);
  const badgeH = 14.5;
  const circleR = 5.6;
  const badgeW = 2.5 + circleR * 2 + 4.5 + labelW + 7;
  const badgeX = x + 9;
  const badgeY = cardY - badgeH / 2;

  doc.setFillColor(...badgeBg);
  doc.roundedRect(badgeX, badgeY, badgeW, badgeH, badgeH / 2, badgeH / 2, 'F');

  // White inner circle
  doc.setFillColor(255, 255, 255);
  doc.circle(badgeX + 2.5 + circleR, badgeY + badgeH / 2, circleR, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6);
  doc.setTextColor(...circleText);
  doc.text(code, badgeX + 2.5 + circleR, badgeY + badgeH / 2 + 2, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...badgeText);
  doc.text(label, badgeX + 2.5 + circleR * 2 + 4, badgeY + badgeH / 2 + 2.5);

  // Content inside card (normal weight #1F2937 for both verses and choruses!)
  let rowY = cardY + padTop;
  const chordLineH = chordSizePt * 1.15;

  for (const row of rows) {
    if (row.kind === 'blank') {
      rowY += row.height;
      continue;
    }
    if (row.kind === 'lyric') {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(fontSizePt);
      doc.setTextColor(31, 41, 55); // #1F2937
      doc.text(row.text, x + padX, rowY + fontSizePt * 0.88);
      rowY += row.height;
      continue;
    }
    if (row.kind === 'chords-only') {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(chordSizePt);
      doc.setTextColor(3, 105, 161);
      doc.text(row.text, x + padX, rowY + chordSizePt * 0.88);
      rowY += row.height;
      continue;
    }
    if (row.kind === 'paired') {
      for (const seg of row.segs) {
        if (seg.cText) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(chordSizePt);
          doc.setTextColor(3, 105, 161);
          doc.text(seg.cText, x + padX + seg.x, rowY + chordSizePt * 0.88);
        }
        if (seg.lyric) {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(fontSizePt);
          doc.setTextColor(31, 41, 55); // #1F2937
          doc.text(seg.lyric, x + padX + seg.x, rowY + chordLineH + fontSizePt * 0.9);
          if (seg.hyphen) {
            const gap = seg.w - seg.lW;
            const hW = Math.max(2, doc.getTextWidth('-'));
            const count = Math.max(1, Math.min(3, Math.floor((gap - 1) / hW)));
            doc.setTextColor(107, 114, 128);
            doc.text('-'.repeat(count), x + padX + seg.x + seg.lW + gap / 2, rowY + chordLineH + fontSizePt * 0.9, {
              align: 'center',
            });
          }
        }
      }
      rowY += row.height;
    }
  }

  return cardY + cardH + 12;
}

function fontStyleForRun(run) {
  if (run.bold && run.italic) return 'bolditalic';
  if (run.bold) return 'bold';
  if (run.italic) return 'italic';
  return 'normal';
}

/**
 * Wraps structured rich-text blocks word-by-word so no line ever overflows `maxWidth`.
 * Returns exact line geometry + total height for faithful card sizing in jsPDF.
 */
function layoutRichReflectionBlocks(doc, rawText, maxWidth, fontSizePt = 9) {
  const blocks = parseReflectionBlocks(rawText);
  if (blocks.length === 0) return { lines: [], totalHeight: 0 };

  const lineH = fontSizePt * 1.42;
  const blockGap = 3.5;
  const lines = [];
  let cursorY = 0;

  for (let bIdx = 0; bIdx < blocks.length; bIdx += 1) {
    const block = blocks[bIdx];
    const isList = block.kind === 'ul' || block.kind === 'ol';
    const indent = isList ? 14 : 0;
    const availW = Math.max(40, maxWidth - indent);
    const marker = block.kind === 'ul' ? '•' : block.kind === 'ol' ? `${block.index}.` : null;

    // Flatten runs into word/whitespace tokens preserving style
    const tokens = [];
    for (const run of block.runs) {
      const parts = run.text.split(/(\s+)/);
      for (const p of parts) {
        if (!p) continue;
        tokens.push({
          text: p,
          isSpace: /^\s+$/.test(p),
          bold: run.bold,
          italic: run.italic,
          color: run.color,
          highlight: run.highlight,
        });
      }
    }

    let curSegs = [];
    let curW = 0;
    let isFirstLineOfBlock = true;

    const pushLine = () => {
      lines.push({
        yOffset: cursorY,
        indent,
        marker: isFirstLineOfBlock ? marker : null,
        segs: curSegs,
      });
      cursorY += lineH;
      curSegs = [];
      curW = 0;
      isFirstLineOfBlock = false;
    };

    for (const tok of tokens) {
      // Skip leading spaces at start of wrapped line
      if (tok.isSpace && curSegs.length === 0) continue;

      const style = fontStyleForRun(tok);
      doc.setFont('helvetica', style);
      doc.setFontSize(fontSizePt);
      const tWidth = doc.getTextWidth(tok.text);

      // If single token exceeds available width, break by characters
      if (tWidth > availW && !tok.isSpace) {
        if (curSegs.length > 0) pushLine();
        let chunk = '';
        for (const ch of tok.text) {
          const nextW = doc.getTextWidth(chunk + ch);
          if (nextW > availW && chunk.length > 0) {
            curSegs.push({ ...tok, text: chunk, x: curW, w: doc.getTextWidth(chunk), style });
            pushLine();
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        if (chunk) {
          const cW = doc.getTextWidth(chunk);
          curSegs.push({ ...tok, text: chunk, x: curW, w: cW, style });
          curW += cW;
        }
        continue;
      }

      if (curW + tWidth > availW && curSegs.length > 0) {
        pushLine();
        if (tok.isSpace) continue;
      }

      curSegs.push({ ...tok, x: curW, w: tWidth, style });
      curW += tWidth;
    }

    if (curSegs.length > 0 || isFirstLineOfBlock) {
      pushLine();
    }

    if (bIdx < blocks.length - 1) {
      cursorY += blockGap;
    }
  }

  return { lines, totalHeight: cursorY };
}

function drawRichReflectionLines(doc, layout, x, startY, fontSizePt = 9) {
  for (const line of layout.lines) {
    const baselineY = startY + line.yOffset + fontSizePt * 0.92;

    if (line.marker) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(fontSizePt);
      doc.setTextColor(55, 65, 81);
      doc.text(line.marker, x + 2, baselineY);
    }

    for (const seg of line.segs) {
      const segX = x + line.indent + seg.x;
      if (seg.highlight && !seg.isSpace) {
        const [hr, hg, hb] = hexToRgbTuple(seg.highlight, [254, 240, 138]);
        doc.setFillColor(hr, hg, hb);
        doc.roundedRect(segX - 1, startY + line.yOffset + 0.5, seg.w + 2, fontSizePt + 2.2, 1.5, 1.5, 'F');
      }
      const [tr, tg, tb] = hexToRgbTuple(seg.color, [55, 65, 81]);
      doc.setFont('helvetica', seg.style);
      doc.setFontSize(fontSizePt);
      doc.setTextColor(tr, tg, tb);
      doc.text(seg.text, segX, baselineY);
    }
  }
}

/**
 * Generates and directly downloads `Guia_Culto_YYYY-MM-DD.pdf` (A4, vector text).
 */
export async function exportWorshipGuidePdf(guide, songs = []) {
  const isLandscape = guide.orientation === 'landscape';
  const doc = new jsPDF({
    orientation: isLandscape ? 'landscape' : 'portrait',
    unit: 'pt',
    format: 'a4',
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const contentWidth = pageWidth - A4_MARGIN_X * 2;
  const maxBodyY = pageHeight - A4_MARGIN_BOTTOM - 8;

  const [footerLogo, watermarkImg] = await Promise.all([
    loadImageAsPng(guide.footerLogo || '/Logo%20Pdf.svg'),
    guide.watermarkEnabled ? loadImageAsPng(guide.watermarkLogo || '/Logo%20Pdf.svg') : Promise.resolve(null),
  ]);

  const pages = buildGuidePages(guide, songs);

  pages.forEach((page, pageIndex) => {
    if (pageIndex > 0) doc.addPage();
    let y = drawPageHeader(doc, guide, pageWidth, watermarkImg);

    // ── COVER / ORDER OF SERVICE PAGE ──
    if (page.kind === 'cover') {
      if (page.orderRows.length > 0) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(31, 41, 55);
        doc.text('ORDEN DEL CULTO', A4_MARGIN_X, y + 9);
        y += 16;

        const col1W = contentWidth * 0.28;
        const col2W = contentWidth * 0.24;
        const col3W = contentWidth - col1W - col2W;

        doc.setFillColor(18, 34, 42);
        doc.roundedRect(A4_MARGIN_X, y, contentWidth, 20, 4, 4, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(255, 255, 255);
        doc.text('MOMENTO', A4_MARGIN_X + 8, y + 13);
        doc.text('RESPONSABLE', A4_MARGIN_X + col1W + 8, y + 13);
        doc.text('DETALLE / CÁNTICO / PASAJE', A4_MARGIN_X + col1W + col2W + 8, y + 13);
        y += 21;

        page.orderRows.forEach((row, rIdx) => {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.5);
          const mLines = doc.splitTextToSize(row.moment, col1W - 12);
          const rLines = doc.splitTextToSize(row.responsible, col2W - 12);
          const dText = row.notes ? `${row.detail}\n${row.notes}` : row.detail;
          const dLines = doc.splitTextToSize(dText, col3W - 12);
          const rowH = Math.max(mLines.length, rLines.length, dLines.length) * 11.5 + 10;

          if (y + rowH > maxBodyY) {
            doc.addPage();
            y = drawPageHeader(doc, guide, pageWidth, watermarkImg);
          }

          if (rIdx % 2 === 1) {
            doc.setFillColor(249, 250, 251);
            doc.rect(A4_MARGIN_X, y, contentWidth, rowH, 'F');
          }
          doc.setDrawColor(229, 231, 235);
          doc.setLineWidth(0.5);
          doc.line(A4_MARGIN_X, y + rowH, A4_MARGIN_X + contentWidth, y + rowH);

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8.5);
          doc.setTextColor(31, 41, 55);
          doc.text(mLines, A4_MARGIN_X + 8, y + 13);

          doc.setFont('helvetica', 'normal');
          doc.setTextColor(75, 85, 99);
          doc.text(rLines, A4_MARGIN_X + col1W + 8, y + 13);
          doc.text(dLines, A4_MARGIN_X + col1W + col2W + 8, y + 13);

          y += rowH;
        });

        y += 16;
      }

      for (const op of page.openingBlocks) {
        const innerCardWidth = contentWidth - 26;
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(9.5);
        const vLines = op.verseText ? doc.splitTextToSize(`“${op.verseText}”`, innerCardWidth) : [];
        const richLayout = op.reflectionText
          ? layoutRichReflectionBlocks(doc, op.reflectionText, innerCardWidth, 9)
          : { lines: [], totalHeight: 0 };

        const verseSectionH = vLines.length > 0 ? vLines.length * 13 + (op.verseRef ? 16 : 6) : 0;
        const refSectionH = richLayout.totalHeight > 0 ? richLayout.totalHeight + 8 : 0;
        const boxH = 30 + verseSectionH + refSectionH + 8;

        if (y + boxH > maxBodyY) {
          doc.addPage();
          y = drawPageHeader(doc, guide, pageWidth, watermarkImg);
        }

        doc.setFillColor(249, 250, 251);
        doc.setDrawColor(229, 231, 235);
        doc.setLineWidth(0.75);
        doc.roundedRect(A4_MARGIN_X, y, contentWidth, boxH, 7, 7, 'FD');

        doc.setFillColor(222, 175, 0);
        doc.rect(A4_MARGIN_X, y + 5, 3, boxH - 10, 'F');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(31, 41, 55);
        doc.text(String(op.momentLabel || 'APERTURA, BIENVENIDA Y ORACIÓN').toUpperCase(), A4_MARGIN_X + 12, y + 17);

        if (op.responsible) {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.5);
          doc.setTextColor(75, 85, 99);
          doc.text(`Responsable: ${op.responsible}`, A4_MARGIN_X + contentWidth - 12, y + 17, { align: 'right' });
        }

        let innerY = y + 32;
        if (vLines.length > 0) {
          doc.setFont('helvetica', 'italic');
          doc.setFontSize(9.5);
          doc.setTextColor(55, 65, 81);
          doc.text(vLines, A4_MARGIN_X + 12, innerY);
          innerY += vLines.length * 13;
          if (op.verseRef) {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8.5);
            doc.setTextColor(31, 41, 55);
            doc.text(`— ${op.verseRef}`, A4_MARGIN_X + 12, innerY + 2);
            innerY += 16;
          } else {
            innerY += 6;
          }
        }
        if (richLayout.lines.length > 0) {
          drawRichReflectionLines(doc, richLayout, A4_MARGIN_X + 12, innerY, 9);
        }

        y += boxH + 12;
      }

      if (page.extraMoments?.length > 0) {
        drawNextStepBoxes(doc, page.extraMoments, y, contentWidth);
      }
      return;
    }

    // ── SONG PAGE ──
    doc.setFillColor(18, 34, 42);
    doc.rect(A4_MARGIN_X, y, 3.5, 19, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(31, 41, 55);
    doc.text(page.heading, A4_MARGIN_X + 10, y + 13.5);
    y += 28;

    // Optional top verse
    if (page.verseText || page.verseRef) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9);
      const vLines = page.verseText ? doc.splitTextToSize(`“${page.verseText}”`, contentWidth - 20) : [];
      const vBoxH = vLines.length * 12 + (page.verseRef ? 14 : 6) + 10;

      doc.setFillColor(249, 250, 251);
      doc.setDrawColor(229, 231, 235);
      doc.setLineWidth(0.65);
      doc.roundedRect(A4_MARGIN_X, y, contentWidth, vBoxH, 6, 6, 'FD');

      let vy = y + 13;
      if (vLines.length > 0) {
        doc.setTextColor(75, 85, 99);
        doc.text(vLines, A4_MARGIN_X + 10, vy);
        vy += vLines.length * 12;
      }
      if (page.verseRef) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(31, 41, 55);
        doc.text(`— ${page.verseRef}`, A4_MARGIN_X + 10, vy + 2);
      }
      y += vBoxH + 14;
    } else {
      y += 6;
    }

    const nextStepsH = measureNextStepsHeight(doc, page.nextSteps, contentWidth);
    const musicMaxY = maxBodyY - nextStepsH - 6;

    const { columns, fontSizePt, chordSizePt, lineHeight, columnBlocks } = page.layout;
    if (columns === 1) {
      let curY = y;
      for (const block of columnBlocks[0] ?? []) {
        curY = drawSongSectionCard(
          doc,
          block,
          A4_MARGIN_X,
          curY,
          contentWidth,
          fontSizePt,
          chordSizePt,
          page.includeChords,
          lineHeight,
        );
      }
    } else {
      const colGap = 16;
      const colW = (contentWidth - colGap) / 2;
      let leftY = y;
      let rightY = y;

      for (const block of columnBlocks[0] ?? []) {
        leftY = drawSongSectionCard(
          doc,
          block,
          A4_MARGIN_X,
          leftY,
          colW,
          fontSizePt,
          chordSizePt,
          page.includeChords,
          lineHeight,
        );
      }
      for (const block of columnBlocks[1] ?? []) {
        rightY = drawSongSectionCard(
          doc,
          block,
          A4_MARGIN_X + colW + colGap,
          rightY,
          colW,
          fontSizePt,
          chordSizePt,
          page.includeChords,
          lineHeight,
        );
      }

      if (Math.max(leftY, rightY) > musicMaxY && nextStepsH > 0) {
        doc.addPage();
        const freshY = drawPageHeader(doc, guide, pageWidth, watermarkImg);
        drawNextStepBoxes(doc, page.nextSteps, freshY, contentWidth);
        return;
      }
    }

    if (page.nextSteps?.length > 0) {
      const footerTopY = Math.max(y + 40, maxBodyY - nextStepsH);
      drawNextStepBoxes(doc, page.nextSteps, footerTopY, contentWidth);
    }
  });

  // ── FOOTER ON EVERY PAGE ──
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    const footerBottom = 12;
    let textY = pageHeight - footerBottom - 5;

    if (footerLogo?.dataUrl) {
      const aspect = footerLogo.aspect || 3;
      const scale = Math.min(150, Math.max(50, Number(guide.footerLogoSize) || 100)) / 100;
      let logoW = 64 * scale;
      let logoH = logoW / aspect;
      const maxH = 22 * scale;
      const minH = 16 * scale;
      if (logoH > maxH) {
        logoH = maxH;
        logoW = logoH * aspect;
      } else if (logoH < minH) {
        logoH = minH;
        logoW = Math.min(84 * scale, logoH * aspect);
      }
      const logoY = pageHeight - footerBottom - logoH;
      doc.addImage(footerLogo.dataUrl, 'PNG', A4_MARGIN_X, logoY, logoW, logoH);
      textY = logoY + logoH / 2 + 2.8;
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(107, 114, 128);
    doc.text(`Página ${p} de ${totalPages}`, pageWidth - A4_MARGIN_X, textY, { align: 'right' });
  }

  const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(String(guide.serviceDate ?? ''))
    ? guide.serviceDate
    : new Date().toISOString().slice(0, 10);
  doc.save(`Guia_Culto_${cleanDate}.pdf`);
}
