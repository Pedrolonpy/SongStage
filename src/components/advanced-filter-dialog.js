'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ResponsiveDialog } from '@/components/ui/responsive-dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const NOTES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const ACCIDENTALS = [
  { value: '', label: '♮' },
  { value: 'b', label: '♭' },
  { value: '#', label: '#' },
];
const MODES = [
  { value: '', label: 'Mayor' },
  { value: 'm', label: 'Menor' },
];

export const BPM_FILTER_MIN = 40;
export const BPM_FILTER_MAX = 200;

export const DEFAULT_FILTERS = {
  artist: '',
  tags: [],
  note: '',
  accidental: '',
  mode: '',
  bpmMin: BPM_FILTER_MIN,
  bpmMax: BPM_FILTER_MAX,
};

export function composedKeyFilter(filters) {
  if (!filters.note) return '';
  return `${filters.note}${filters.accidental}${filters.mode}`;
}

export function activeFilterCount(filters) {
  let count = 0;
  if (filters.artist) count += 1;
  if (filters.tags.length > 0) count += 1;
  if (filters.note) count += 1;
  if (filters.bpmMin > BPM_FILTER_MIN || filters.bpmMax < BPM_FILTER_MAX) count += 1;
  return count;
}

export function matchesAdvancedFilters(song, filters) {
  if (filters.artist && (song.artist || 'Desconocido') !== filters.artist) return false;

  if (filters.tags.length > 0) {
    const songTags = song.tags ?? [];
    if (!filters.tags.some((t) => songTags.includes(t))) return false;
  }

  const targetKey = composedKeyFilter(filters);
  if (targetKey) {
    const songKey = (song.songKey ?? '').trim();
    if (songKey.toLowerCase() !== targetKey.toLowerCase()) return false;
  }

  const bpmActive = filters.bpmMin > BPM_FILTER_MIN || filters.bpmMax < BPM_FILTER_MAX;
  if (bpmActive) {
    if (!song.bpm) return false;
    if (song.bpm < filters.bpmMin || song.bpm > filters.bpmMax) return false;
  }

  return true;
}

export function AdvancedFilterDialog({ open, onOpenChange, filters, onApply, artists, allTags, previewCount }) {
  const [draft, setDraft] = useState(filters);

  const handleOpenChange = (next) => {
    if (next) setDraft(filters);
    onOpenChange(next);
  };

  const toggleTag = (tag) => {
    setDraft((current) => ({
      ...current,
      tags: current.tags.includes(tag) ? current.tags.filter((t) => t !== tag) : [...current.tags, tag],
    }));
  };

  const reset = () => setDraft(DEFAULT_FILTERS);

  const apply = () => {
    onApply(draft);
    onOpenChange(false);
  };

  const matchCount = previewCount ? previewCount(draft) : null;
  const minPct = ((draft.bpmMin - BPM_FILTER_MIN) / (BPM_FILTER_MAX - BPM_FILTER_MIN)) * 100;
  const maxPct = ((draft.bpmMax - BPM_FILTER_MIN) / (BPM_FILTER_MAX - BPM_FILTER_MIN)) * 100;

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={handleOpenChange}
      title="Filtro avanzado"
      description="Filtra tu biblioteca por artista, tema, tonalidad o tempo."
      className="sm:max-w-md"
      footer={
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" className="h-11 gap-1.5 rounded-xl px-4" onClick={reset}>
            <RotateCcw className="size-4" />
            Reset
          </Button>
          <Button type="button" className="h-11 flex-1 rounded-xl font-semibold" onClick={apply}>
            {matchCount !== null ? `Mostrar ${matchCount} ${matchCount === 1 ? 'canción' : 'canciones'}` : 'Mostrar canciones'}
          </Button>
        </div>
      }
    >
      <div className="space-y-5 pt-2 pb-1">
        {/* Artista */}
        <div className="space-y-1.5">
          <label htmlFor="filter-artist" className="block text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Artista
          </label>
          <select
            id="filter-artist"
            value={draft.artist}
            onChange={(event) => setDraft((c) => ({ ...c, artist: event.target.value }))}
            className="h-11 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">Cualquier artista</option>
            {artists.map((artist) => (
              <option key={artist} value={artist} className="bg-card text-foreground">
                {artist}
              </option>
            ))}
          </select>
        </div>

        {/* Tema / Etiqueta */}
        <div className="space-y-1.5">
          <span className="block text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Tema / Etiqueta
          </span>
          {allTags.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border px-3 py-2.5 text-xs text-muted-foreground">
              Aún no hay etiquetas creadas.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {allTags.map((tag) => {
                const active = draft.tags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleTag(tag)}
                    className={cn(
                      'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                      active
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-input bg-card text-muted-foreground hover:bg-accent hover:text-foreground',
                    )}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Tonalidad (3 rows) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Tonalidad</span>
            {draft.note ? (
              <span className="font-sans tabular-nums text-xs font-bold text-chord">{composedKeyFilter(draft)}</span>
            ) : (
              <span className="text-xs text-muted-foreground">Cualquiera</span>
            )}
          </div>

          {/* Row 1: Notes */}
          <div className="grid grid-cols-7 overflow-hidden rounded-xl border border-input bg-card">
            {NOTES.map((note) => {
              const active = draft.note === note;
              return (
                <button
                  key={note}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDraft((c) => ({ ...c, note: c.note === note ? '' : note }))}
                  className={cn(
                    'h-10 border-r border-input font-sans tabular-nums text-sm font-semibold last:border-r-0 transition-colors',
                    active ? 'bg-primary text-primary-foreground' : 'hover:bg-accent',
                  )}
                >
                  {note}
                </button>
              );
            })}
          </div>

          {/* Row 2: Accidentals */}
          <div className="grid grid-cols-3 overflow-hidden rounded-xl border border-input bg-card">
            {ACCIDENTALS.map((acc) => {
              const active = draft.accidental === acc.value;
              return (
                <button
                  key={acc.label}
                  type="button"
                  aria-pressed={active}
                  disabled={!draft.note}
                  onClick={() => setDraft((c) => ({ ...c, accidental: acc.value }))}
                  className={cn(
                    'h-9 border-r border-input text-sm font-semibold last:border-r-0 transition-colors disabled:opacity-40',
                    active && draft.note ? 'bg-primary text-primary-foreground' : 'hover:bg-accent',
                  )}
                >
                  {acc.label}
                </button>
              );
            })}
          </div>

          {/* Row 3: Major / Minor */}
          <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-input bg-card">
            {MODES.map((m) => {
              const active = draft.mode === m.value;
              return (
                <button
                  key={m.label}
                  type="button"
                  aria-pressed={active}
                  disabled={!draft.note}
                  onClick={() => setDraft((c) => ({ ...c, mode: m.value }))}
                  className={cn(
                    'h-9 border-r border-input text-xs font-semibold last:border-r-0 transition-colors disabled:opacity-40',
                    active && draft.note ? 'bg-primary text-primary-foreground' : 'hover:bg-accent',
                  )}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* BPM Dual Range Slider */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">BPM</span>
            <span className="font-sans tabular-nums text-xs font-semibold text-foreground tabular-nums">
              {draft.bpmMin} – {draft.bpmMax} BPM
            </span>
          </div>

          <div className="relative flex h-8 items-center">
            <div className="h-1.5 w-full rounded-full bg-secondary">
              <div
                className="absolute h-1.5 rounded-full bg-primary"
                style={{ left: `${minPct}%`, right: `${100 - maxPct}%` }}
              />
            </div>

            <input
              type="range"
              min={BPM_FILTER_MIN}
              max={BPM_FILTER_MAX}
              value={draft.bpmMin}
              aria-label="BPM mínimo"
              onChange={(event) => {
                const val = Math.min(Number(event.target.value), draft.bpmMax - 5);
                setDraft((c) => ({ ...c, bpmMin: val }));
              }}
              className="pointer-events-none absolute inset-0 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:ring-2 [&::-webkit-slider-thumb]:ring-background"
            />

            <input
              type="range"
              min={BPM_FILTER_MIN}
              max={BPM_FILTER_MAX}
              value={draft.bpmMax}
              aria-label="BPM máximo"
              onChange={(event) => {
                const val = Math.max(Number(event.target.value), draft.bpmMin + 5);
                setDraft((c) => ({ ...c, bpmMax: val }));
              }}
              className="pointer-events-none absolute inset-0 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:ring-2 [&::-webkit-slider-thumb]:ring-background"
            />
          </div>

          <div className="flex justify-between font-sans tabular-nums text-[11px] text-muted-foreground">
            <span>{BPM_FILTER_MIN}</span>
            <span>{BPM_FILTER_MAX}</span>
          </div>
        </div>
      </div>
    </ResponsiveDialog>
  );
}
