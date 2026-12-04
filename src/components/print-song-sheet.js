'use client';

import { SheetView } from '@/components/sheet-view';
import { REPEAT_CUE_STYLE, blockStyleFor } from '@/lib/sheet/blocks';
import { fontCssFor } from '@/lib/appearance';
import { artistOf } from '@/lib/display';

/**
 * Print-only PDF layout (hidden on screen, shown in `@media print`):
 * - Clean white paper, proportional sans-serif (or chosen family), customizable lyric & chord colors.
 * - "Hay Libertad" section badge palette (white inner circle) straddling top card borders.
 * - Optional compact red repeat cue pill mounted on the bottom-right border (`IN Repite Intro`).
 * - Balanced 1 or 2 columns with `break-inside: avoid`, exact `pt` sizes, and `@page` footer.
 */
export function PrintSongSheet({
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
  const sectionById = new Map(sections.map((s) => [s.id, s]));
  const items = options.compact
    ? sections
    : arrangement.map((id) => sectionById.get(id)).filter(Boolean);

  const showChords = options.viewMode === 'both' || options.viewMode === 'chords';
  const showLyrics = options.viewMode === 'both' || options.viewMode === 'lyrics';

  const pdfFontCss = fontCssFor(options.pdfFont ?? appearance?.pdfFont ?? 'inter');
  const pdfLyricColor = options.pdfLyricColor ?? appearance?.pdfLyricColor ?? '#111827';
  const pdfChordColor = options.pdfChordColor ?? appearance?.pdfChordColor ?? '#0369a1';

  return (
    <div
      className="relative hidden print:block"
      style={{
        color: pdfLyricColor,
        background: '#ffffff',
        fontFamily: pdfFontCss,
        paddingBottom: '22pt',
      }}
    >
      {/* Subtle centered background watermark */}
      <div
        aria-hidden
        style={{
          position: 'fixed',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none',
          zIndex: 0,
          opacity: 0.05,
        }}
      >
        <img
          src="/logo-claro.svg"
          alt=""
          style={{ width: '250pt', height: '250pt', objectFit: 'contain' }}
        />
      </div>

      <div style={{ position: 'relative', zIndex: 1 }}>
        {/* Header */}
      <header
        style={{
          borderBottom: '1px solid #d1d5db',
          paddingBottom: '7pt',
          marginBottom: '9pt',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12pt' }}>
          <div>
            <h1 style={{ fontSize: '17pt', fontWeight: 700, lineHeight: 1.15, margin: 0, color: '#0f172a' }}>
              {song.title}
            </h1>
            <p style={{ fontSize: '9pt', color: '#475569', margin: '2pt 0 0 0' }}>
              {artistOf(song)}
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'flex-end',
              gap: '8pt',
              fontSize: '8.5pt',
              color: '#334155',
            }}
          >
            {currentKey ? (
              <span>
                Tonalidad: <strong style={{ color: pdfChordColor }}>{currentKey}</strong>
              </span>
            ) : null}
            {tempo ? (
              <span>
                <strong>{tempo}</strong> BPM
              </span>
            ) : null}
            {timeSignature ? <span>{timeSignature}</span> : null}
            {song.capo ? (
              <span>
                Capo <strong>{song.capo}</strong>
              </span>
            ) : null}
          </div>
        </div>

        {/* Structure pills row */}
        {!options.compact && arrangement.length > 0 ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4pt', marginTop: '6pt' }}>
            {arrangement.map((id, idx) => {
              const sec = sectionById.get(id);
              if (!sec) return null;
              const style = blockStyleFor(sec.type);
              return (
                <span
                  key={`print-pill-${id}-${idx}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minWidth: '17pt',
                    height: '17pt',
                    padding: '0 4pt',
                    borderRadius: '9999px',
                    border: `1.5px solid ${style.printBorder}`,
                    backgroundColor: '#ffffff',
                    color: style.printText,
                    fontSize: '7pt',
                    fontWeight: 700,
                  }}
                >
                  {sec.code}
                </span>
              );
            })}
          </div>
        ) : null}

        {/* Optional MD Notes */}
        {options.includeMdNotes && mdNotes ? (
          <div
            style={{
              marginTop: '6pt',
              padding: '4pt 7pt',
              borderRadius: '6pt',
              border: '1px solid #cbd5e1',
              backgroundColor: '#f8fafc',
              fontSize: '8pt',
              color: '#334155',
            }}
          >
            <strong style={{ color: '#0f172a' }}>Notas MD: </strong>
            <span style={{ whiteSpace: 'pre-wrap' }}>{mdNotes}</span>
          </div>
        ) : null}
      </header>

      {/* Body: 1 or 2 balanced columns */}
      <div
        style={
          twoColumns
            ? { columnCount: 2, columnGap: '13pt' }
            : { display: 'flex', flexDirection: 'column', gap: '4pt' }
        }
      >
        {items.map((section, idx) => {
          const style = blockStyleFor(section.type);
          const hasCue = Boolean(section.repeatCue?.label);
          return (
            <div
              key={`print-block-${section.id}-${idx}`}
              style={{
                breakInside: 'avoid',
                paddingTop: '8.5pt',
                paddingBottom: hasCue ? '8.5pt' : '2pt',
                marginBottom: '4pt',
              }}
            >
              <section
                style={{
                  position: 'relative',
                  border: '1px solid #d1d5db',
                  borderRadius: '8pt',
                  padding: hasCue ? '12pt 9pt 12pt 9pt' : '12pt 9pt 7pt 9pt',
                  backgroundColor: '#ffffff',
                }}
              >
                {/* Top-left section badge straddling border */}
                <div
                  style={{
                    position: 'absolute',
                    top: '-8.5pt',
                    left: '8pt',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4pt',
                    padding: '1.5pt 7pt 1.5pt 2pt',
                    borderRadius: '9999px',
                    backgroundColor: style.printBg,
                    color: style.printLabelText ?? '#111827',
                    fontSize: '7.5pt',
                    fontWeight: 700,
                  }}
                >
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '13.5pt',
                      height: '13.5pt',
                      borderRadius: '9999px',
                      backgroundColor: style.printCircleBg ?? '#ffffff',
                      color: style.printCircleText ?? '#111827',
                      fontSize: '6.5pt',
                      fontWeight: 800,
                    }}
                  >
                    {section.code}
                  </span>
                  <span>{section.label}</span>
                </div>

                <SheetView
                  body={section.content}
                  transpose={transpose}
                  showChords={showChords}
                  showLyrics={showLyrics}
                  chordMode={options.chordMode}
                  currentKey={currentKey}
                  chordFontSize={`${options.chordSizePt}pt`}
                  lyricFontSize={`${options.lyricSizePt}pt`}
                  fontFamily={pdfFontCss}
                  chordColor={pdfChordColor}
                  lyricColor={pdfLyricColor}
                />

                {/* Bottom-right compact red repeat cue pill straddling border */}
                {hasCue ? (
                  <div
                    style={{
                      position: 'absolute',
                      bottom: '-8pt',
                      right: '8pt',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '3.5pt',
                      padding: '1.5pt 7pt 1.5pt 2pt',
                      borderRadius: '9999px',
                      backgroundColor: REPEAT_CUE_STYLE.bg,
                      color: REPEAT_CUE_STYLE.text,
                      fontSize: '7pt',
                      fontWeight: 700,
                    }}
                  >
                    {section.repeatCue.code ? (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: '12.5pt',
                          height: '12.5pt',
                          borderRadius: '9999px',
                          backgroundColor: REPEAT_CUE_STYLE.circleBg,
                          color: REPEAT_CUE_STYLE.circleText,
                          fontSize: '6pt',
                          fontWeight: 800,
                        }}
                      >
                        {section.repeatCue.code}
                      </span>
                    ) : null}
                    <span>{section.repeatCue.label}</span>
                  </div>
                ) : null}
              </section>
            </div>
          );
        })}
      </div>
      </div>

      {/* Fixed bottom-left brand footer with SVG logo */}
      <footer
        style={{
          position: 'fixed',
          bottom: '0',
          left: '0',
          display: 'flex',
          alignItems: 'center',
          gap: '4pt',
          fontSize: '8pt',
          fontWeight: 600,
          color: '#6b7280',
          zIndex: 2,
        }}
      >
        <img src="/logo-claro.svg" alt="SongStage" className="h-5 w-auto object-contain" />
        <span>SongStage</span>
      </footer>
    </div>
  );
}
