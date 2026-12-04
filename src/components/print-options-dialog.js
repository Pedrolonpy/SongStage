'use client';

import { useEffect, useState } from 'react';
import { FileDown, RotateCcw } from 'lucide-react';
import { ResponsiveDialog } from '@/components/ui/responsive-dialog';
import { Button } from '@/components/ui/button';
import { ColorSwatchPicker } from '@/components/color-swatch-picker';
import { FONT_FAMILIES, PDF_CHORD_PRESETS, PDF_LYRIC_PRESETS } from '@/lib/appearance';
import { cn } from '@/lib/utils';

const PT_SIZES = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];

const VIEW_OPTS = [
  { value: 'chords', label: 'Acordes' },
  { value: 'lyrics', label: 'Letras' },
  { value: 'both', label: 'Ambos' },
];

const CHORD_MODES = [
  { value: 'american', label: 'Americano' },
  { value: 'nashville', label: 'Números' },
  { value: 'roman', label: 'Numerales' },
];

export function PrintOptionsDialog({
  open,
  onOpenChange,
  initialOptions,
  globalAppearance,
  hasMdNotes,
  onExport,
}) {
  const [opts, setOpts] = useState(initialOptions);

  const handleOpenChange = (next) => {
    if (next) setOpts(initialOptions);
    onOpenChange(next);
  };

  const confirm = () => {
    onExport(opts);
    onOpenChange(false);
  };

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Enter' && event.target?.tagName !== 'SELECT') {
        event.preventDefault();
        confirm();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const pdfDiffersFromGlobal =
    globalAppearance &&
    (opts.pdfFont !== globalAppearance.pdfFont ||
      opts.pdfLyricColor !== globalAppearance.pdfLyricColor ||
      opts.pdfChordColor !== globalAppearance.pdfChordColor);

  const resetPdfToGlobal = () => {
    if (!globalAppearance) return;
    setOpts((c) => ({
      ...c,
      pdfFont: globalAppearance.pdfFont,
      pdfLyricColor: globalAppearance.pdfLyricColor,
      pdfChordColor: globalAppearance.pdfChordColor,
    }));
  };

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={handleOpenChange}
      title="Opciones de impresión"
      description="Personaliza el diseño, la tipografía y los colores antes de generar el PDF."
      className="sm:max-w-lg"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button type="button" variant="outline" className="h-10 gap-1.5 rounded-xl px-4" onClick={() => onOpenChange(false)}>
            Cancelar
            <kbd className="hidden rounded bg-secondary px-1.5 py-0.5 font-sans tabular-nums text-[10px] text-muted-foreground sm:inline">
              Esc
            </kbd>
          </Button>
          <Button type="button" className="h-10 gap-1.5 rounded-xl px-4 font-semibold" onClick={confirm}>
            <FileDown className="size-4" />
            Exportar PDF
            <kbd className="hidden rounded bg-primary-foreground/15 px-1.5 py-0.5 font-sans tabular-nums text-[10px] sm:inline">
              Enter
            </kbd>
          </Button>
        </div>
      }
    >
      <div className="space-y-4 pt-2 pb-1">
        {/* Vista de canción */}
        <div className="space-y-1.5">
          <span className="block text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Vista de canción
          </span>
          <div className="grid grid-cols-3 rounded-xl border border-input bg-background p-0.5">
            {VIEW_OPTS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setOpts((c) => ({ ...c, viewMode: item.value }))}
                className={cn(
                  'h-9 rounded-lg text-xs font-semibold transition-colors',
                  opts.viewMode === item.value
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Modo de vista de acordes */}
        <div className="space-y-1.5">
          <span className="block text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Modo de vista de acordes
          </span>
          <div className="grid grid-cols-3 rounded-xl border border-input bg-background p-0.5">
            {CHORD_MODES.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setOpts((c) => ({ ...c, chordMode: item.value }))}
                className={cn(
                  'h-9 rounded-lg text-xs font-semibold transition-colors',
                  opts.chordMode === item.value
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Vista compacta switch */}
        <button
          type="button"
          role="switch"
          aria-checked={opts.compact}
          onClick={() => setOpts((c) => ({ ...c, compact: !c.compact }))}
          className="flex w-full items-start justify-between gap-3 rounded-xl border border-border bg-card p-3 text-left transition-colors hover:bg-accent"
        >
          <div>
            <p className="text-sm font-medium">Vista compacta</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Cuando esté habilitado, las secciones se mostrarán en un diseño condensado, ignorando la estructura
              original de la canción.
            </p>
          </div>
          <span
            aria-hidden
            className={cn(
              'relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors',
              opts.compact ? 'bg-primary' : 'bg-secondary',
            )}
          >
            <span
              className={cn(
                'inline-block size-3.5 transform rounded-full bg-white transition-transform',
                opts.compact ? 'translate-x-4.5' : 'translate-x-1',
              )}
            />
          </span>
        </button>

        {/* Notas MD switch */}
        <button
          type="button"
          role="switch"
          aria-checked={opts.includeMdNotes}
          onClick={() => setOpts((c) => ({ ...c, includeMdNotes: !c.includeMdNotes }))}
          className="flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 text-left transition-colors hover:bg-accent"
        >
          <div>
            <p className="text-sm font-medium">Notas MD</p>
            <p className="text-xs text-muted-foreground">
              {hasMdNotes ? 'Incluir notas del director musical en el encabezado.' : 'Esta canción no tiene notas MD cargadas.'}
            </p>
          </div>
          <span
            aria-hidden
            className={cn(
              'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors',
              opts.includeMdNotes ? 'bg-primary' : 'bg-secondary',
            )}
          >
            <span
              className={cn(
                'inline-block size-3.5 transform rounded-full bg-white transition-transform',
                opts.includeMdNotes ? 'translate-x-4.5' : 'translate-x-1',
              )}
            />
          </span>
        </button>

        {/* Font sizes in pt */}
        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1.5">
            <span className="block text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Tamaño de acordes
            </span>
            <select
              value={opts.chordSizePt}
              onChange={(event) => setOpts((c) => ({ ...c, chordSizePt: Number(event.target.value) }))}
              className="h-10 w-full rounded-xl border border-input bg-background px-3 font-sans tabular-nums text-sm font-semibold text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {PT_SIZES.map((pt) => (
                <option key={pt} value={pt} className="bg-card text-foreground">
                  {pt} pt
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="block text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Tamaño de letras
            </span>
            <select
              value={opts.lyricSizePt}
              onChange={(event) => setOpts((c) => ({ ...c, lyricSizePt: Number(event.target.value) }))}
              className="h-10 w-full rounded-xl border border-input bg-background px-3 font-sans tabular-nums text-sm font-semibold text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {PT_SIZES.map((pt) => (
                <option key={pt} value={pt} className="bg-card text-foreground">
                  {pt} pt
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Tipografía y colores para PDF (fondo blanco) */}
        <div className="space-y-3 rounded-xl border border-border bg-card p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Tipografía y colores (PDF)
            </span>
            {pdfDiffersFromGlobal ? (
              <button
                type="button"
                onClick={resetPdfToGlobal}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
              >
                <RotateCcw className="size-3" />
                Usar configuración global
              </button>
            ) : null}
          </div>

          <label className="block space-y-1">
            <span className="block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              Fuente del PDF
            </span>
            <select
              value={opts.pdfFont}
              onChange={(event) => setOpts((c) => ({ ...c, pdfFont: event.target.value }))}
              className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {FONT_FAMILIES.map((f) => (
                <option key={f.id} value={f.id} className="bg-card text-foreground">
                  {f.label}
                </option>
              ))}
            </select>
          </label>

          <ColorSwatchPicker
            label="Color de letras (PDF)"
            value={opts.pdfLyricColor}
            presets={PDF_LYRIC_PRESETS}
            onChange={(color) => setOpts((c) => ({ ...c, pdfLyricColor: color }))}
          />

          <ColorSwatchPicker
            label="Color de acordes (PDF)"
            value={opts.pdfChordColor}
            presets={PDF_CHORD_PRESETS}
            onChange={(color) => setOpts((c) => ({ ...c, pdfChordColor: color }))}
          />
        </div>
      </div>
    </ResponsiveDialog>
  );
}
