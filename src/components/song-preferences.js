'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import {
  ChevronDown,
  ChevronRight,
  Download,
  FileCode2,
  FileText,
  Palette,
  PencilLine,
  RotateCcw,
  SlidersHorizontal,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ColorSwatchPicker } from '@/components/color-swatch-picker';
import {
  FONT_FAMILIES,
  PDF_CHORD_PRESETS,
  PDF_LYRIC_PRESETS,
  SCREEN_CHORD_PRESETS,
  SCREEN_LYRIC_PRESETS,
} from '@/lib/appearance';
import { removeSong } from '@/app/songs/actions';
import { cn } from '@/lib/utils';

function ToggleRow({ label, hint, checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-accent"
    >
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">{label}</p>
        {hint ? <p className="text-[11px] text-muted-foreground">{hint}</p> : null}
      </div>
      <span
        aria-hidden
        className={cn(
          'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors',
          checked ? 'bg-primary' : 'bg-secondary',
        )}
      >
        <span
          className={cn(
            'inline-block size-3.5 transform rounded-full bg-white transition-transform',
            checked ? 'translate-x-4.5' : 'translate-x-1',
          )}
        />
      </span>
    </button>
  );
}

const VIEW_MODES = [
  { value: 'both', label: 'Ambos' },
  { value: 'chords', label: 'Acordes' },
  { value: 'lyrics', label: 'Letras' },
];

export function SongPreferences({
  songId,
  songTitle,
  viewMode,
  onViewMode,
  chordMode,
  onChordMode,
  sizeControl,
  showDetails,
  onShowDetails,
  compactView,
  onCompactView,
  twoColumns,
  onTwoColumns,
  isLight = false,
  appearance,
  onUpdateAppearance,
  onResetAppearance,
  onOpenMdNotes,
  onOpenPrintPdf,
}) {
  const [open, setOpen] = useState(false);
  const [styleOpen, setStyleOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [, startTransition] = useTransition();

  return (
    <>
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) {
            setExportOpen(false);
            setStyleOpen(false);
          }
        }}
      >
        <PopoverTrigger asChild>
          <button
            type="button"
            title="Preferencias"
            aria-label="Preferencias"
            className={cn(
              'grid size-9 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground',
              open && 'bg-[#1f3245] text-[#4db0ff]',
            )}
          >
            <SlidersHorizontal className="size-4" />
          </button>
        </PopoverTrigger>

        <PopoverContent align="end" sideOffset={8} className="max-h-[82dvh] w-80 overflow-y-auto rounded-2xl p-3">
          <div className="space-y-3.5">
            {/* Top primary blue CTA */}
            <Button asChild className="h-10 w-full gap-2 rounded-xl font-semibold">
              <Link href={`/songs/${songId}/edit`} onClick={() => setOpen(false)}>
                <PencilLine className="size-4" />
                Editar canción
              </Link>
            </Button>

            {/* Vista de canción */}
            <div className="space-y-1.5">
              <p className="px-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Vista de canción
              </p>
              <div
                role="radiogroup"
                aria-label="Vista de canción"
                className="grid grid-cols-3 rounded-xl border border-input bg-background p-0.5"
              >
                {VIEW_MODES.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={viewMode === opt.value}
                    onClick={() => onViewMode(opt.value)}
                    className={cn(
                      'h-8 rounded-lg text-xs font-semibold transition-colors',
                      viewMode === opt.value
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Modo de vista de acordes */}
            <div className="space-y-1.5">
              <label
                htmlFor="pref-chord-mode"
                className="block px-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase"
              >
                Modo de vista de acordes
              </label>
              <select
                id="pref-chord-mode"
                value={chordMode}
                onChange={(event) => onChordMode(event.target.value)}
                className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="american" className="bg-card text-foreground">
                  Americano (C#, G, Am)
                </option>
                <option value="nashville" className="bg-card text-foreground">
                  Números — Nashville (1, 4, 5/7)
                </option>
                <option value="roman" className="bg-card text-foreground">
                  Numerales — Romanos (I, IV, V, vi)
                </option>
              </select>
            </div>

            {/* Fuente y tamaño */}
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Fuente y tamaño
              </span>
              {sizeControl}
            </div>

            {/* Tipografía y colores por canción */}
            {appearance && onUpdateAppearance ? (
              <div className="rounded-xl border border-border bg-background/60 p-1.5">
                <button
                  type="button"
                  onClick={() => setStyleOpen((v) => !v)}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-semibold text-foreground transition-colors hover:bg-accent"
                >
                  <Palette className="size-3.5 text-primary" />
                  <span className="flex-1">Tipografía y colores</span>
                  {appearance.hasOverride ? (
                    <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                      Personalizado
                    </span>
                  ) : null}
                  {styleOpen ? (
                    <ChevronDown className="size-3.5 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="size-3.5 text-muted-foreground" />
                  )}
                </button>

                {styleOpen ? (
                  <div className="mt-2 space-y-3 border-t border-border px-2 pt-2.5 pb-1">
                    <label className="block space-y-1">
                      <span className="block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Familia tipográfica
                      </span>
                      <select
                        value={appearance.screenFont}
                        onChange={(event) => onUpdateAppearance({ screenFont: event.target.value })}
                        className="h-8 w-full rounded-lg border border-input bg-card px-2.5 text-xs font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {FONT_FAMILIES.map((f) => (
                          <option key={f.id} value={f.id} className="bg-card text-foreground">
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <ColorSwatchPicker
                      label={isLight ? 'Color de letras (modo claro / PDF)' : 'Color de letras (modo oscuro)'}
                      value={isLight ? appearance.pdfLyricColor : appearance.screenLyricColor}
                      presets={isLight ? PDF_LYRIC_PRESETS : SCREEN_LYRIC_PRESETS}
                      onChange={(color) =>
                        onUpdateAppearance(isLight ? { pdfLyricColor: color } : { screenLyricColor: color })
                      }
                    />

                    <ColorSwatchPicker
                      label={isLight ? 'Color de acordes (modo claro / PDF)' : 'Color de acordes (modo oscuro)'}
                      value={isLight ? appearance.pdfChordColor : appearance.screenChordColor}
                      presets={isLight ? PDF_CHORD_PRESETS : SCREEN_CHORD_PRESETS}
                      onChange={(color) =>
                        onUpdateAppearance(isLight ? { pdfChordColor: color } : { screenChordColor: color })
                      }
                    />

                    {appearance.hasOverride && onResetAppearance ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 w-full gap-1.5 rounded-lg text-xs"
                        onClick={onResetAppearance}
                      >
                        <RotateCcw className="size-3.5" />
                        Usar configuración global
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="h-px bg-border" />

            {/* Opciones de visualización */}
            <div className="space-y-0.5">
              <p className="px-2 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Opciones de visualización
              </p>
              <ToggleRow
                label="Detalles de la canción"
                hint="Metadatos y mapa de estructura"
                checked={showDetails}
                onChange={onShowDetails}
              />
              <ToggleRow
                label="Vista compacta"
                hint="Condensada, ignora la estructura"
                checked={compactView}
                onChange={onCompactView}
              />
              <ToggleRow
                label="Diseño de 2 columnas"
                hint="Lado a lado cuando hay espacio"
                checked={twoColumns}
                onChange={onTwoColumns}
              />
            </div>

            <div className="h-px bg-border" />

            {/* Otro */}
            <div className="space-y-0.5">
              <p className="px-2 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Otro
              </p>

              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenMdNotes();
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm font-medium text-foreground transition-colors hover:bg-accent"
              >
                <StickyNote className="size-4 text-muted-foreground" />
                <span className="flex-1">Editar notas MD</span>
              </button>

              <div>
                <button
                  type="button"
                  onClick={() => setExportOpen((v) => !v)}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm font-medium text-foreground transition-colors hover:bg-accent"
                >
                  <Download className="size-4 text-muted-foreground" />
                  <span className="flex-1">Exportar Canción</span>
                  {exportOpen ? (
                    <ChevronDown className="size-4 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="size-4 text-muted-foreground" />
                  )}
                </button>

                {exportOpen ? (
                  <div className="mt-1 ml-4 space-y-0.5 border-l border-border pl-2">
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        setExportOpen(false);
                        onOpenPrintPdf();
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-foreground hover:bg-accent"
                    >
                      <FileText className="size-3.5 text-rose-400" />
                      PDF
                    </button>
                    <a
                      href={`/songs/${songId}/export/chordpro`}
                      onClick={() => setOpen(false)}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-foreground hover:bg-accent"
                    >
                      <FileCode2 className="size-3.5 text-sky-400" />
                      Archivo ChordPro
                    </a>
                    <a
                      href={`/songs/${songId}/export/text`}
                      onClick={() => setOpen(false)}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-foreground hover:bg-accent"
                    >
                      <Download className="size-3.5 text-muted-foreground" />
                      Archivo de Texto
                    </a>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="h-px bg-border" />

            {/* Eliminar canción */}
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setConfirmDelete(true);
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl py-2 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"
            >
              <Trash2 className="size-4" />
              Eliminar canción
            </button>
          </div>
        </PopoverContent>
      </Popover>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar “{songTitle}”?</AlertDialogTitle>
            <AlertDialogDescription>
              La canción y sus etiquetas se eliminarán permanentemente. Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Conservar</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => startTransition(() => removeSong(songId))}>
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
