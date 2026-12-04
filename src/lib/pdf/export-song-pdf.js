'use client';

import { jsPDF } from 'jspdf';
import { tokenizeSheet } from '@/lib/sheet/tokenize';
import { transposeSheet } from '@/lib/sheet/transpose';
import { pairLine, wordsOf } from '@/lib/sheet/pair';
import { formatChordNotation } from '@/lib/chords/notation';
import { REPEAT_CUE_STYLE, blockStyleFor } from '@/lib/sheet/blocks';
import { artistOf } from '@/lib/display';

function hexToRgb(hex, fallback = [17, 24, 39]) {
  if (typeof hex !== 'string') return fallback;
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim());
  if (!m) return fallback;
  return [Number.parseInt(m[1], 16), Number.parseInt(m[2], 16), Number.parseInt(m[3], 16)];
}

function pdfFontFamilyFor(fontId) {
  switch (fontId) {
    case 'georgia':
      return 'times';
    case 'jetbrains-mono':
      return 'courier';
    default:
      return 'helvetica';
  }
}

export function safePdfFilename(title, key) {
  const base =
    String(title ?? 'Cancion')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '_') || 'Cancion';
  return key ? `${base}_${key.replace('#', 's')}.pdf` : `${base}.pdf`;
}

/**
 * Renders an SVG (or raster image) URL onto an offscreen high-DPI canvas and returns
 * a crisp PNG data URL + aspect ratio for `jsPDF.addImage(...)`.
 */
async function loadLogoPng(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const blob = await response.blob();

    return await new Promise((resolve) => {
      const objectUrl = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        try {
          const naturalW = img.naturalWidth || 256;
          const naturalH = img.naturalHeight || 256;
          const scale = 4;
          const maxDim = 512;
          const factor = Math.min(scale, maxDim / Math.max(naturalW, naturalH));
          const w = Math.max(32, Math.round(naturalW * factor));
          const h = Math.max(32, Math.round(naturalH * factor));

          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.clearRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/png');
          URL.revokeObjectURL(objectUrl);
          resolve({ dataUrl, aspect: naturalW / naturalH });
        } catch {
          URL.revokeObjectURL(objectUrl);
          resolve(null);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(null);
      };
      img.src = objectUrl;
    });
  } catch {
    return null;
  }
}

/**
 * Builds visual rows for a single section so we can compute exact card height
 * BEFORE drawing and prevent any section from splitting across columns or pages.
 */
function layoutSectionRows(doc, section, {
  transpose,
  showChords,
  showLyrics,
  chordMode,
  currentKey,
  chordSizePt,
  lyricSizePt,
  fontName,
  innerWidth,
}) {
  const lines = transposeSheet(tokenizeSheet(section.content ?? ''), transpose);
  const paired = showChords && showLyrics;
  const rows = [];

  const chordLineHeight = chordSizePt * 1.18;
  const lyricLineHeight = lyricSizePt * 1.24;
  const pairRowHeight = chordLineHeight + lyricLineHeight + 2.5;

  const measureChord = (text) => {
    doc.setFont(fontName, 'bold');
    doc.setFontSize(chordSizePt);
    return doc.getTextWidth(text);
  };

  const measureLyric = (text) => {
    doc.setFont(fontName, 'normal');
    doc.setFontSize(lyricSizePt);
    return doc.getTextWidth(text);
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];

    if (line.type === 'section') {
      continue;
    }

    if (line.type === 'blank') {
      rows.push({ kind: 'blank', height: showChords && showLyrics ? lyricSizePt * 0.65 : lyricSizePt * 0.45 });
      continue;
    }

    if (line.type === 'tab') {
      if (!showChords) continue;
      doc.setFont('courier', 'normal');
      doc.setFontSize(Math.max(6, lyricSizePt - 1));
      const wrapped = doc.splitTextToSize(line.text, innerWidth);
      for (const wLine of wrapped) {
        rows.push({ kind: 'tab', text: wLine, height: Math.max(6, lyricSizePt - 1) * 1.2 });
      }
      continue;
    }

    if (line.type === 'chords') {
      if (!showChords) continue;
      const lyricLine = paired && lines[i + 1]?.type === 'lyrics' ? lines[i + 1] : null;

      if (lyricLine) {
        const words = wordsOf(pairLine(line, lyricLine));
        let currentRow = [];
        let cursorX = 0;

        // Flatten segments with word boundary info so we can detect REAL chord-to-chord collisions
        // without ever breaking intact words like `H[C]ijo`, `bend[G]ito`, `qu[D]ien`.
        for (let wIdx = 0; wIdx < words.length; wIdx += 1) {
          const word = words[wIdx];
          const nextWordStartsWithChord = Boolean(words[wIdx + 1]?.[0]?.chord);

          const measuredSegs = word.map((seg, segIdx) => {
            const chordLabel = seg.chord?.chord
              ? formatChordNotation(seg.chord.text, currentKey, chordMode)
              : (seg.chord?.text ?? '');
            const cW = chordLabel ? measureChord(chordLabel) + 4 : 0;
            const lW = seg.text ? measureLyric(seg.text) : 0;
            const nextSeg = word[segIdx + 1];
            const hasNextChord = Boolean(nextSeg?.chord) || (!nextSeg && nextWordStartsWithChord);
            const isMidWordSplit =
              Boolean(nextSeg) &&
              Boolean(seg.text) &&
              Boolean(nextSeg.text) &&
              !/\s$/.test(seg.text) &&
              !/^\s/.test(nextSeg.text);

            // Only expand width past lyricWidth if the NEXT segment also has a chord (real collision).
            const effectiveWidth = hasNextChord ? Math.max(cW, lW) : lW;
            const hasMidWordCollision = hasNextChord && isMidWordSplit && cW > lW + 2.5;

            return {
              chord: chordLabel,
              lyric: seg.text ?? '',
              lyricWidth: lW,
              chordWidth: cW,
              isMidWordSplit: hasMidWordCollision,
              width: effectiveWidth,
            };
          });

          const wordWidth = measuredSegs.reduce((sum, s) => sum + s.width, 0);

          if (cursorX > 0 && cursorX + wordWidth > innerWidth) {
            rows.push({ kind: 'paired', segments: currentRow, height: pairRowHeight });
            currentRow = [];
            cursorX = 0;
          }

          for (const seg of measuredSegs) {
            currentRow.push({ ...seg, x: cursorX });
            cursorX += seg.width;
          }
        }

        if (currentRow.length > 0) {
          rows.push({ kind: 'paired', segments: currentRow, height: pairRowHeight });
        }
        i += 1;
      } else {
        const formatted = line.tokens
          .map((t) => (t.chord ? formatChordNotation(t.text, currentKey, chordMode) : t.text))
          .join('   ');
        doc.setFont(fontName, 'bold');
        doc.setFontSize(chordSizePt);
        const wrapped = doc.splitTextToSize(formatted || line.text, innerWidth);
        for (const wLine of wrapped) {
          rows.push({ kind: 'chords-only', text: wLine, height: chordLineHeight + 2 });
        }
      }
      continue;
    }

    if (line.type === 'lyrics') {
      if (!showLyrics) continue;
      doc.setFont(fontName, 'normal');
      doc.setFontSize(lyricSizePt);
      const wrapped = doc.splitTextToSize(line.text || ' ', innerWidth);
      for (const wLine of wrapped) {
        rows.push({ kind: 'lyrics-only', text: wLine, height: lyricLineHeight + 1 });
      }
    }
  }

  return rows;
}

/**
 * Generates and downloads a crisp vector PDF directly using jsPDF (no `window.print()`).
 */
export async function exportSongPdf({
  song,
  sections,
  arrangement,
  transpose,
  currentKey,
  tempo,
  timeSignature,
  twoColumns,
  mdNotes,
  options,
  appearance,
}) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter',
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 612pt
  const pageHeight = doc.internal.pageSize.getHeight(); // 792pt
  const marginX = 34;
  const marginTop = 30;
  const marginBottom = 42;
  const contentWidth = pageWidth - marginX * 2;
  const maxBodyY = pageHeight - marginBottom;

  const fontName = pdfFontFamilyFor(options.pdfFont ?? appearance?.pdfFont ?? 'inter');
  const lyricRgb = hexToRgb(options.pdfLyricColor ?? appearance?.pdfLyricColor ?? '#111827', [17, 24, 39]);
  const chordRgb = hexToRgb(options.pdfChordColor ?? appearance?.pdfChordColor ?? '#0369a1', [3, 105, 161]);

  const showChords = options.viewMode === 'both' || options.viewMode === 'chords';
  const showLyrics = options.viewMode === 'both' || options.viewMode === 'lyrics';
  const chordSizePt = Number(options.chordSizePt) || 10;
  const lyricSizePt = Number(options.lyricSizePt) || 12;

  const logo = await loadLogoPng('/Logo%20Pdf.svg');

  const sectionById = new Map(sections.map((s) => [s.id, s]));
  const items = options.compact
    ? sections
    : arrangement.map((id) => sectionById.get(id)).filter(Boolean);

  // ── 1. HEADER ──
  let y = marginTop;

  // Title (left)
  doc.setFont(fontName, 'bold');
  doc.setFontSize(17);
  doc.setTextColor(15, 23, 42);
  doc.text(String(song.title ?? 'Sin título'), marginX, y + 14);

  // Artist (left, below title)
  doc.setFont(fontName, 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(artistOf(song), marginX, y + 27);

  // Top-right rounded metadata pills (Key on top row, BPM + TimeSig + Capo on second row)
  const rightEdge = pageWidth - marginX;
  const drawMetaPill = (text, rightX, topY, { height = 16, fontSize = 8.5, bold = false, minWidth = 22 } = {}) => {
    doc.setFont(fontName, bold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);
    const textW = doc.getTextWidth(text);
    const w = Math.max(minWidth, textW + 12);
    const x = rightX - w;

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(156, 163, 175); // #9CA3AF
    doc.setLineWidth(0.85);
    doc.roundedRect(x, topY, w, height, height / 2, height / 2, 'FD');

    doc.setTextColor(55, 65, 81); // #374151
    doc.text(text, x + w / 2, topY + height / 2 + fontSize * 0.34, { align: 'center' });
    return x;
  };

  let rightHeaderBottom = y + 32;
  if (currentKey) {
    drawMetaPill(currentKey, rightEdge, y, { height: 18, fontSize: 10, bold: true, minWidth: 24 });
    rightHeaderBottom = y + 20;
  }

  const secondRowPills = [];
  if (tempo) secondRowPills.push(`${tempo} BPM`);
  if (timeSignature) secondRowPills.push(timeSignature);
  if (song.capo) secondRowPills.push(`Capo ${song.capo}`);

  if (secondRowPills.length > 0) {
    const row2Y = currentKey ? y + 22 : y + 2;
    let cursorRight = rightEdge;
    for (let i = secondRowPills.length - 1; i >= 0; i -= 1) {
      const nextX = drawMetaPill(secondRowPills[i], cursorRight, row2Y, { height: 15.5, fontSize: 8, bold: false, minWidth: 26 });
      cursorRight = nextX - 4.5;
    }
    rightHeaderBottom = row2Y + 18;
  }

  y = Math.max(y + 34, rightHeaderBottom + 4);

  // Structure circles row
  if (!options.compact && arrangement.length > 0) {
    let pillX = marginX;
    const pillR = 8.5;
    for (const id of arrangement) {
      const sec = sectionById.get(id);
      if (!sec) continue;
      const style = blockStyleFor(sec.type);
      const borderRgb = hexToRgb(style.printBorder, [18, 34, 42]);
      const textRgb = hexToRgb(style.printText, [18, 34, 42]);

      if (pillX + pillR * 2 > pageWidth - marginX) {
        pillX = marginX;
        y += pillR * 2 + 4;
      }

      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...borderRgb);
      doc.setLineWidth(1.2);
      doc.circle(pillX + pillR, y + pillR, pillR, 'FD');

      doc.setFont(fontName, 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(...textRgb);
      doc.text(sec.code, pillX + pillR, y + pillR + 2.2, { align: 'center' });

      pillX += pillR * 2 + 4;
    }
    y += pillR * 2 + 7;
  }

  // Optional MD Notes
  if (options.includeMdNotes && mdNotes) {
    doc.setFont(fontName, 'normal');
    doc.setFontSize(8);
    const mdWrapped = doc.splitTextToSize(`Notas MD: ${mdNotes}`, contentWidth - 16);
    const boxH = mdWrapped.length * 10.5 + 10;

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.75);
    doc.roundedRect(marginX, y, contentWidth, boxH, 5, 5, 'FD');

    doc.setTextColor(51, 65, 85);
    doc.text(mdWrapped, marginX + 8, y + 12);
    y += boxH + 7;
  }

  // Divider line
  doc.setDrawColor(209, 213, 219);
  doc.setLineWidth(0.75);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 14;

  // ── 2. SECTION CARDS (1 OR 2 COLUMNS, NEVER SPLIT) ──
  const colGap = 14;
  const colWidth = twoColumns ? (contentWidth - colGap) / 2 : contentWidth;
  const padX = 10;
  const padTop = 14;
  const innerWidth = colWidth - padX * 2;

  let col = 0;
  let colStartY = y;
  let cursorY = y;

  for (const section of items) {
    const rows = layoutSectionRows(doc, section, {
      transpose,
      showChords,
      showLyrics,
      chordMode: options.chordMode,
      currentKey,
      chordSizePt,
      lyricSizePt,
      fontName,
      innerWidth,
    });

    const hasCue = Boolean(section.repeatCue?.label);
    const padBottom = hasCue ? 13 : 8;
    const rowsHeight = rows.reduce((sum, r) => sum + r.height, 0);
    const cardHeight = Math.max(30, padTop + rowsHeight + padBottom);
    const blockFootprint = cardHeight + (hasCue ? 18 : 13);

    // Move to next column or next page if this card would overflow
    if (cursorY + cardHeight > maxBodyY) {
      if (twoColumns && col === 0) {
        col = 1;
        cursorY = colStartY;
      } else {
        doc.addPage();
        col = 0;
        colStartY = marginTop + 8;
        cursorY = colStartY;
      }
    }

    const cardX = marginX + (twoColumns ? col * (colWidth + colGap) : 0);
    const cardY = cursorY;

    // Card rectangle
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(209, 213, 219);
    doc.setLineWidth(0.75);
    doc.roundedRect(cardX, cardY, colWidth, cardHeight, 7, 7, 'FD');

    // Top-left badge straddling top border
    const style = blockStyleFor(section.type);
    const badgeBg = hexToRgb(style.printBg, [18, 34, 42]);
    const badgeText = hexToRgb(style.printLabelText ?? '#12222A', [18, 34, 42]);
    const circleText = hexToRgb(style.printCircleText ?? '#12222A', [18, 34, 42]);

    doc.setFont(fontName, 'bold');
    doc.setFontSize(7.5);
    const labelW = doc.getTextWidth(section.label);
    const badgeH = 15;
    const circleR = 5.8;
    const badgeW = 2.5 + circleR * 2 + 4.5 + labelW + 7;
    const badgeX = cardX + 9;
    const badgeY = cardY - badgeH / 2;

    doc.setFillColor(...badgeBg);
    doc.roundedRect(badgeX, badgeY, badgeW, badgeH, badgeH / 2, badgeH / 2, 'F');

    // White inner circle
    doc.setFillColor(255, 255, 255);
    doc.circle(badgeX + 2.5 + circleR, badgeY + badgeH / 2, circleR, 'F');

    // Code inside white circle
    doc.setFont(fontName, 'bold');
    doc.setFontSize(6);
    doc.setTextColor(...circleText);
    doc.text(section.code, badgeX + 2.5 + circleR, badgeY + badgeH / 2 + 2, { align: 'center' });

    // Section label
    doc.setFont(fontName, 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...badgeText);
    doc.text(section.label, badgeX + 2.5 + circleR * 2 + 4, badgeY + badgeH / 2 + 2.5);

    // Draw rows inside card
    let rowY = cardY + padTop;
    for (const row of rows) {
      if (row.kind === 'blank') {
        rowY += row.height;
        continue;
      }

      if (row.kind === 'paired') {
        const chordBaseline = rowY + chordSizePt * 0.9;
        const lyricBaseline = rowY + chordSizePt * 1.18 + lyricSizePt * 0.92;

        for (const seg of row.segments) {
          if (seg.chord) {
            doc.setFont(fontName, 'bold');
            doc.setFontSize(chordSizePt);
            doc.setTextColor(...chordRgb);
            doc.text(seg.chord, cardX + padX + seg.x, chordBaseline);
          }
          if (seg.lyric) {
            doc.setFont(fontName, 'normal');
            doc.setFontSize(lyricSizePt);
            doc.setTextColor(...lyricRgb);
            doc.text(seg.lyric, cardX + padX + seg.x, lyricBaseline);

            // Auto-fill visual gap with hyphens when a wide chord splits a word mid-syllable
            if (seg.isMidWordSplit && seg.width > (seg.lyricWidth ?? 0) + 3) {
              const gap = seg.width - (seg.lyricWidth ?? 0);
              const hyphenW = Math.max(2.2, doc.getTextWidth('-'));
              const count = Math.max(1, Math.min(4, Math.floor((gap - 1) / hyphenW)));
              const hyphens = '-'.repeat(count);
              const gapCenterX = cardX + padX + seg.x + (seg.lyricWidth ?? 0) + gap / 2;
              doc.setTextColor(107, 114, 128);
              doc.text(hyphens, gapCenterX, lyricBaseline, { align: 'center' });
            }
          }
        }
        rowY += row.height;
        continue;
      }

      if (row.kind === 'chords-only') {
        doc.setFont(fontName, 'bold');
        doc.setFontSize(chordSizePt);
        doc.setTextColor(...chordRgb);
        doc.text(row.text, cardX + padX, rowY + chordSizePt * 0.9);
        rowY += row.height;
        continue;
      }

      if (row.kind === 'lyrics-only') {
        doc.setFont(fontName, 'normal');
        doc.setFontSize(lyricSizePt);
        doc.setTextColor(...lyricRgb);
        doc.text(row.text, cardX + padX, rowY + lyricSizePt * 0.92);
        rowY += row.height;
        continue;
      }

      if (row.kind === 'tab') {
        doc.setFont('courier', 'normal');
        doc.setFontSize(Math.max(6, lyricSizePt - 1));
        doc.setTextColor(100, 116, 139);
        doc.text(row.text, cardX + padX, rowY + Math.max(6, lyricSizePt - 1) * 0.9);
        rowY += row.height;
      }
    }

    // Bottom-right compact red repeat cue pill straddling bottom border
    if (hasCue) {
      const cueBg = hexToRgb(REPEAT_CUE_STYLE.bg, [240, 52, 26]);
      const cueLabel = section.repeatCue.label;
      const cueCode = section.repeatCue.code ?? '';

      doc.setFont(fontName, 'bold');
      doc.setFontSize(7);
      const cueLabelW = doc.getTextWidth(cueLabel);
      const cueH = 14;
      const cueR = 5.2;
      const cueW = (cueCode ? 2.5 + cueR * 2 + 4 : 7) + cueLabelW + 7;
      const cueX = cardX + colWidth - cueW - 9;
      const cueY = cardY + cardHeight - cueH / 2;

      doc.setFillColor(...cueBg);
      doc.roundedRect(cueX, cueY, cueW, cueH, cueH / 2, cueH / 2, 'F');

      if (cueCode) {
        doc.setFillColor(255, 255, 255);
        doc.circle(cueX + 2.5 + cueR, cueY + cueH / 2, cueR, 'F');

        doc.setFont(fontName, 'bold');
        doc.setFontSize(5.5);
        doc.setTextColor(...cueBg);
        doc.text(cueCode, cueX + 2.5 + cueR, cueY + cueH / 2 + 1.8, { align: 'center' });
      }

      doc.setFont(fontName, 'bold');
      doc.setFontSize(7);
      doc.setTextColor(255, 255, 255);
      doc.text(cueLabel, cueX + (cueCode ? 2.5 + cueR * 2 + 4 : 7), cueY + cueH / 2 + 2.3);
    }

    cursorY += blockFootprint;
  }

  // ── 3. FOOTER ON EVERY PAGE (~24mm wide / 7-8mm tall Logo Pdf left, Página X de Y right) ──
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    const footerBottomMargin = 13;

    let footerCenterY = pageHeight - footerBottomMargin - 5;
    if (logo?.dataUrl) {
      const aspect = logo.aspect || 3;
      // Target ~24mm (68pt) wide for horizontal wordmarks, or ~7.5mm (21pt) tall
      let logoW = 68;
      let logoH = logoW / aspect;
      if (logoH > 23) {
        logoH = 23;
        logoW = logoH * aspect;
      } else if (logoH < 18) {
        logoH = 18;
        logoW = Math.min(76, logoH * aspect);
      }
      const logoY = pageHeight - footerBottomMargin - logoH;
      doc.addImage(logo.dataUrl, 'PNG', marginX, logoY, logoW, logoH);
      footerCenterY = logoY + logoH / 2 + 2.8;
    }

    doc.setFont(fontName, 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(107, 114, 128);
    doc.text(`Página ${p} de ${totalPages}`, pageWidth - marginX, footerCenterY, { align: 'right' });
  }

  doc.save(safePdfFilename(song.title, currentKey));
}
