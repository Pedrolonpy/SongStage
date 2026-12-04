'use client';

import { useMemo, useState } from 'react';
import { Maximize2, Minus, Plus } from 'lucide-react';
import { SheetView } from '@/components/sheet-view';
import { BlockBadge } from '@/components/structure-editor';
import {
  buildGuidePages,
  formatGuideDate,
  getA4Dimensions,
} from '@/lib/guides/layout';
import { sanitizeReflectionHtml } from '@/lib/guides/rich-text';
import { cn } from '@/lib/utils';

function PreviewHeader({ guide }) {
  return (
    <header className="mb-4 border-b border-[#E5E7EB] pb-2.5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-medium tracking-wider text-zinc-500 uppercase">
            {guide.churchName || 'Iglesia Cristiana Evangélica'}
          </p>
          <h2 className="text-base leading-tight font-semibold tracking-tight text-zinc-800 uppercase">
            {guide.title || 'GUÍA DE DIRECCIÓN DE CULTO'}
          </h2>
        </div>
        <span className="shrink-0 rounded-full border border-[#E5E7EB] bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-600 tabular-nums">
          {formatGuideDate(guide.serviceDate)}
        </span>
      </div>
    </header>
  );
}

function PreviewNextSteps({ steps }) {
  if (!steps || steps.length === 0) return null;

  return (
    <div className="mt-auto space-y-2 border-t border-[#E5E7EB] pt-2.5">
      {steps.map((step, idx) => {
        // Compact horizontal strip for Simple Prayer ("Oración")
        if (step.type === 'prayer') {
          return (
            <div
              key={`ns-${step.id ?? idx}`}
              className="rounded-lg border border-[#E5E7EB] border-l-3 border-l-zinc-500 bg-zinc-50/90 px-3 py-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold tracking-wide text-zinc-800 uppercase">
                  {step.momentLabel || 'Oración'}
                </span>
                {step.responsible ? (
                  <span className="text-[11px] font-normal text-zinc-600">
                    Responsable: <span className="font-medium text-zinc-800">{step.responsible}</span>
                  </span>
                ) : null}
              </div>
              {step.detail ? <p className="mt-0.5 text-[10.5px] font-normal text-zinc-500">{step.detail}</p> : null}
            </div>
          );
        }

        // 2-column Prayer & Announcements
        if (step.type === 'prayer_announcements') {
          return (
            <div key={`ns-${step.id ?? idx}`} className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-[#E5E7EB] bg-zinc-50/80 p-2.5">
                <p className="mb-1 text-[10px] font-semibold tracking-wider text-zinc-800 uppercase">
                  Oración / Peticiones{step.responsible ? ` (${step.responsible})` : ''}
                </p>
                <ul className="space-y-0.5 text-[11px] font-normal text-zinc-700">
                  {(step.prayerItems?.length ? step.prayerItems : ['—']).map((p, i) => (
                    <li key={i}>• {p}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border border-[#DEAF00]/60 bg-amber-50/50 p-2.5">
                <p className="mb-1 text-[10px] font-semibold tracking-wider text-amber-900 uppercase">Avisos</p>
                <ul className="space-y-0.5 text-[11px] font-normal text-zinc-700">
                  {(step.announcementItems?.length ? step.announcementItems : ['—']).map((a, i) => (
                    <li key={i}>• {a}</li>
                  ))}
                </ul>
              </div>
            </div>
          );
        }

        // Standard Moment card
        return (
          <div
            key={`ns-${step.id ?? idx}`}
            className="rounded-lg border border-[#E5E7EB] border-l-3 border-l-[#12222A] bg-zinc-50/80 px-3 py-2"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold tracking-wide text-zinc-800 uppercase">
                {step.momentLabel || 'Momento de Culto'}
              </p>
              {step.responsible ? (
                <span className="text-[11px] font-normal text-zinc-600">Responsable: {step.responsible}</span>
              ) : null}
            </div>
            {step.detail ? <p className="mt-0.5 text-[11px] font-normal text-zinc-700">{step.detail}</p> : null}
            {step.notes ? <p className="mt-0.5 text-[10.5px] font-normal text-zinc-500 italic">{step.notes}</p> : null}
          </div>
        );
      })}
    </div>
  );
}

function PreviewSongColumn({ blocks, includeChords, fontSizePt, chordSizePt, lineHeight }) {
  if (!includeChords) {
    // Solo letra: clean fluid text WITHOUT card boxes; verses normal, choruses bold (original case)
    return (
      <div className="space-y-3.5">
        {blocks.map((block, bIdx) => (
          <div key={`${block.id}-${bIdx}`}>
            <p
              className={cn(
                'mb-0.5 font-semibold tracking-wider uppercase',
                block.isChorus ? 'text-amber-700' : 'text-zinc-400',
              )}
              style={{ fontSize: `${Math.max(7.5, fontSizePt - 3.5)}pt` }}
            >
              {block.label}
            </p>
            <div
              className={cn('text-[#1F2937]', block.isChorus ? 'font-bold' : 'font-normal')}
              style={{ fontSize: `${fontSizePt}pt`, lineHeight }}
            >
              {block.lyricLines.map((line, lIdx) =>
                line ? (
                  <p key={lIdx} className="m-0">
                    {line}
                  </p>
                ) : (
                  <div key={lIdx} className="h-2" />
                ),
              )}
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Con acordes: SongStage rounded white cards with exact section badges
  return (
    <div className="space-y-3">
      {blocks.map((block, bIdx) => (
        <div key={`${block.id}-${bIdx}`} className="pt-2.5">
          <section className="relative rounded-xl border border-[#E5E7EB] bg-white px-3.5 pt-4.5 pb-2.5">
            <div className="absolute -top-3 left-3 z-10">
              <BlockBadge section={block} compact />
            </div>

            <SheetView
              body={block.content}
              transpose={block.transpose ?? 0}
              showChords
              showLyrics
              chordFontSize={`${chordSizePt}pt`}
              lyricFontSize={`${fontSizePt}pt`}
              chordColor="#0369a1"
              lyricColor="#1F2937"
            />
          </section>
        </div>
      ))}
    </div>
  );
}

export function GuidePreview({ guide, songs = [] }) {
  const isLandscape = guide.orientation === 'landscape';
  const [zoom, setZoom] = useState(0.62);
  const pages = useMemo(() => buildGuidePages(guide, songs), [guide, songs]);
  const dims = getA4Dimensions(guide.orientation);
  const pageWPx = Math.round(dims.widthPt * (96 / 72));
  const pageHPx = Math.round(dims.heightPt * (96 / 72));

  const watermarkSrc = guide.watermarkLogo || '/Logo%20Pdf.svg';
  const footerLogoSrc = guide.footerLogo || '/Logo%20Pdf.svg';
  const wmScale = Math.min(120, Math.max(30, Number(guide.watermarkSize) || 75)) / 100;
  const wmSizePx = Math.round(Math.min(pageWPx, pageHPx) * 0.52 * wmScale);
  const footerLogoScale = Math.min(150, Math.max(50, Number(guide.footerLogoSize) || 100)) / 100;
  const footerLogoHPx = Math.round(22 * footerLogoScale);

  const zoomOut = () => setZoom((z) => Math.max(0.35, Math.round((z - 0.1) * 100) / 100));
  const zoomIn = () => setZoom((z) => Math.min(1.15, Math.round((z + 0.1) * 100) / 100));
  const zoomFit = () => setZoom(isLandscape ? 0.54 : 0.66);

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Preview Toolbar */}
      <div className="mb-3 flex shrink-0 items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium tracking-wider text-zinc-500 uppercase">
            Vista Previa A4
          </span>
          <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
            {pages.length} {pages.length === 1 ? 'hoja' : 'hojas'}
          </span>
        </div>

        <div className="inline-flex items-center gap-1 rounded-full border border-border bg-[#F4F4F6] p-0.5 dark:bg-background">
          <button
            type="button"
            onClick={zoomOut}
            title="Alejar"
            aria-label="Alejar"
            className="grid size-7 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-white hover:text-foreground dark:hover:bg-card"
          >
            <Minus className="size-3.5" />
          </button>
          <span className="min-w-11 text-center text-[11px] font-medium tabular-nums text-foreground">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={zoomIn}
            title="Acercar"
            aria-label="Acercar"
            className="grid size-7 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-white hover:text-foreground dark:hover:bg-card"
          >
            <Plus className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={zoomFit}
            title="Ajustar"
            className="inline-flex h-7 items-center gap-1 rounded-full px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-white hover:text-foreground dark:hover:bg-card"
          >
            <Maximize2 className="size-3" />
            Ajustar
          </button>
        </div>
      </div>

      {/* Stacked A4 Pages */}
      <div className="flex-1 overflow-auto rounded-xl bg-[#E5E7EB]/70 p-4 dark:bg-black/35">
        <div className="flex flex-col items-center gap-5">
          {pages.map((page, pageIdx) => (
            <div
              key={`a4-page-${pageIdx}`}
              style={{
                width: `${Math.round(pageWPx * zoom)}px`,
                height: `${Math.round(pageHPx * zoom)}px`,
              }}
              className="relative shrink-0 overflow-hidden rounded-lg shadow-md"
            >
              <div
                style={{
                  width: `${pageWPx}px`,
                  height: `${pageHPx}px`,
                  transform: `scale(${zoom})`,
                  transformOrigin: 'top left',
                }}
                className="relative flex flex-col bg-white px-12 pt-10 pb-10 text-[#1F2937]"
              >
                {/* Ultra-subtle watermark */}
                {guide.watermarkEnabled ? (
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.05]"
                  >
                    <img
                      src={watermarkSrc}
                      alt=""
                      style={{ maxWidth: `${wmSizePx}px`, maxHeight: `${wmSizePx}px` }}
                      className="object-contain"
                    />
                  </div>
                ) : null}

                <div className="relative z-10 flex min-h-0 flex-1 flex-col">
                  <PreviewHeader guide={guide} />

                  {page.kind === 'cover' ? (
                    <div className="flex flex-1 flex-col space-y-5 overflow-hidden">
                      {page.orderRows.length > 0 ? (
                        <div>
                          <p className="mb-2 text-xs font-semibold tracking-wider text-zinc-800 uppercase">
                            Orden del Culto
                          </p>
                          <table className="w-full border-collapse text-left text-xs">
                            <thead>
                              <tr className="bg-[#12222A] text-white">
                                <th className="w-[28%] rounded-tl-md px-2.5 py-2 font-semibold">MOMENTO</th>
                                <th className="w-[24%] px-2.5 py-2 font-semibold">RESPONSABLE</th>
                                <th className="rounded-tr-md px-2.5 py-2 font-semibold">DETALLE / CÁNTICO / PASAJE</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E5E7EB]">
                              {page.orderRows.map((row, idx) => (
                                <tr key={idx} className={idx % 2 === 1 ? 'bg-zinc-50/70' : 'bg-white'}>
                                  <td className="px-2.5 py-2 align-top font-semibold text-zinc-800">{row.moment}</td>
                                  <td className="px-2.5 py-2 align-top font-normal text-zinc-600">{row.responsible}</td>
                                  <td className="px-2.5 py-2 align-top font-normal text-zinc-600">
                                    <p className="m-0">{row.detail}</p>
                                    {row.notes ? <p className="m-0 text-[11px] text-zinc-500 italic">{row.notes}</p> : null}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : null}

                      {page.openingBlocks.map((op, idx) => (
                        <div
                          key={op.id ?? idx}
                          className="rounded-xl border border-[#E5E7EB] border-l-4 border-l-[#DEAF00] bg-zinc-50/80 p-4"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold tracking-wide text-zinc-800 uppercase">
                              {op.momentLabel || 'Apertura, Bienvenida y Oración'}
                            </p>
                            {op.responsible ? (
                              <span className="text-xs font-normal text-zinc-600">Responsable: {op.responsible}</span>
                            ) : null}
                          </div>
                          {op.verseText ? (
                            <blockquote className="mt-2 text-xs font-normal text-zinc-700 italic">
                              “{op.verseText}”
                              {op.verseRef ? (
                                <span className="mt-0.5 block font-semibold text-zinc-800 not-italic">— {op.verseRef}</span>
                              ) : null}
                            </blockquote>
                          ) : null}
                          {op.reflectionText ? (
                            <div
                              className="mt-2 break-words text-xs leading-relaxed font-normal text-zinc-700 [&_mark]:rounded-xs [&_mark]:px-0.5 [&_ol]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-0.5 [&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-5"
                              dangerouslySetInnerHTML={{ __html: sanitizeReflectionHtml(op.reflectionText) }}
                            />
                          ) : null}
                        </div>
                      ))}

                      {page.extraMoments?.length > 0 ? <PreviewNextSteps steps={page.extraMoments} /> : null}
                    </div>
                  ) : (
                    <div className="flex min-h-0 flex-1 flex-col">
                      {/* Song Heading */}
                      <div className="mb-3 flex items-center gap-2.5">
                        <span className="h-5 w-1 shrink-0 bg-[#12222A]" />
                        <h3 className="text-[15px] font-bold tracking-tight text-[#1F2937]">
                          {page.heading}
                        </h3>
                        <span className="ml-auto rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-500 tabular-nums">
                          {page.layout.columns === 2 ? '2 col' : '1 col'} · {page.layout.fontSizePt}pt
                        </span>
                      </div>

                      {/* Optional Top Verse */}
                      {page.verseText || page.verseRef ? (
                        <div className="mb-3 rounded-lg border border-[#E5E7EB] bg-zinc-50/80 px-3 py-2 text-xs">
                          {page.verseText ? <p className="m-0 font-normal text-zinc-600 italic">“{page.verseText}”</p> : null}
                          {page.verseRef ? <p className="m-0 mt-0.5 font-semibold text-zinc-800">— {page.verseRef}</p> : null}
                        </div>
                      ) : null}

                      {/* Adaptive 1 or 2 column SongStage cards */}
                      <div className="min-h-0 flex-1 overflow-hidden">
                        {page.blocks.length === 0 ? (
                          <p className="py-10 text-center text-xs text-zinc-400 italic">
                            Selecciona una canción del cancionero para previsualizarla aquí.
                          </p>
                        ) : page.layout.columns === 1 ? (
                          <PreviewSongColumn
                            blocks={page.layout.columnBlocks[0] ?? []}
                            includeChords={page.includeChords}
                            fontSizePt={page.layout.fontSizePt}
                            chordSizePt={page.layout.chordSizePt}
                            lineHeight={page.layout.lineHeight}
                          />
                        ) : (
                          <div className="grid grid-cols-2 gap-4">
                            <PreviewSongColumn
                              blocks={page.layout.columnBlocks[0] ?? []}
                              includeChords={page.includeChords}
                              fontSizePt={page.layout.fontSizePt}
                              chordSizePt={page.layout.chordSizePt}
                              lineHeight={page.layout.lineHeight}
                            />
                            <PreviewSongColumn
                              blocks={page.layout.columnBlocks[1] ?? []}
                              includeChords={page.includeChords}
                              fontSizePt={page.layout.fontSizePt}
                              chordSizePt={page.layout.chordSizePt}
                              lineHeight={page.layout.lineHeight}
                            />
                          </div>
                        )}
                      </div>

                      {/* Automatic Next Step / Simple Prayer / Prayer & Announcements */}
                      <PreviewNextSteps steps={page.nextSteps} />
                    </div>
                  )}

                  {/* Page Footer */}
                  <footer className="mt-4 flex shrink-0 items-center justify-between pt-2 text-[11px] font-normal text-zinc-500">
                    <img
                      src={footerLogoSrc}
                      alt="SongStage"
                      style={{ height: `${footerLogoHPx}px` }}
                      className="w-auto object-contain"
                    />
                    <span className="tabular-nums">
                      Página {pageIdx + 1} de {pages.length}
                    </span>
                  </footer>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
