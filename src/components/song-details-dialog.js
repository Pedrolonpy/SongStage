'use client';

import { useState } from 'react';
import { Mic2, Music, Plus, Timer, X } from 'lucide-react';
import { ResponsiveDialog } from '@/components/ui/responsive-dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const BASE_NOTES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const ACCIDENTALS = [
  { value: '', label: '♮', title: 'Natural' },
  { value: 'b', label: '♭', title: 'Bemol' },
  { value: '#', label: '♯', title: 'Sostenido' },
];
const TIME_SIGNATURES = ['4/4', '3/4', '6/8', '2/4', '9/8', '12/8'];

function parseKeyParts(raw = '') {
  const m = /^([A-G])([#b]?)(m)?$/i.exec(String(raw ?? '').trim());
  if (!m) return { note: '', accidental: '', minor: false };
  return {
    note: m[1].toUpperCase(),
    accidental: m[2] === '#' ? '#' : m[2] === 'b' ? 'b' : '',
    minor: Boolean(m[3]),
  };
}

function buildKeyString({ note, accidental, minor }) {
  if (!note) return '';
  return `${note}${accidental}${minor ? 'm' : ''}`;
}

export function SongDetailsDialog({
  open,
  onOpenChange,
  fields,
  tags,
  allTags = [],
  allArtists = [],
  onApply,
}) {
  const [keyParts, setKeyParts] = useState(() => parseKeyParts(fields.songKey));
  const [artist, setArtist] = useState(fields.artist ?? '');
  const [bpm, setBpm] = useState(String(fields.bpm ?? ''));
  const [timeSignature, setTimeSignature] = useState(fields.timeSignature || '4/4');
  const [capo, setCapo] = useState(String(fields.capo ?? ''));
  const [selectedTags, setSelectedTags] = useState(tags ?? []);
  const [addingTag, setAddingTag] = useState(false);
  const [newTagInput, setNewTagInput] = useState('');

  const handleOpenChange = (next) => {
    if (next) {
      setKeyParts(parseKeyParts(fields.songKey));
      setArtist(fields.artist ?? '');
      setBpm(String(fields.bpm ?? ''));
      setTimeSignature(fields.timeSignature || '4/4');
      setCapo(String(fields.capo ?? ''));
      setSelectedTags(tags ?? []);
      setAddingTag(false);
      setNewTagInput('');
    }
    onOpenChange(next);
  };

  const toggleTag = (name) => {
    const clean = name.trim();
    if (!clean) return;
    setSelectedTags((current) =>
      current.some((t) => t.toLowerCase() === clean.toLowerCase())
        ? current.filter((t) => t.toLowerCase() !== clean.toLowerCase())
        : [...current, clean],
    );
  };

  const addCustomTag = (event) => {
    event.preventDefault();
    const clean = newTagInput.trim();
    if (!clean) return;
    if (!selectedTags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setSelectedTags((current) => [...current, clean]);
    }
    setNewTagInput('');
  };

  const handleDone = () => {
    const cleanBpm = bpm.trim();
    const parsedBpm = cleanBpm === '' ? '' : String(Math.min(500, Math.max(1, Number.parseInt(cleanBpm, 10) || 1)));
    onApply({
      songKey: buildKeyString(keyParts),
      artist: artist.trim(),
      bpm: parsedBpm,
      timeSignature,
      capo: capo.trim(),
      tags: selectedTags,
    });
    onOpenChange(false);
  };

  const availableSuggestions = allTags.filter(
    (t) => !selectedTags.some((sel) => sel.toLowerCase() === t.toLowerCase()),
  );

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={handleOpenChange}
      title="Detalles de la canción"
      className="sm:max-w-md"
      footer={
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] text-muted-foreground">
            <span className="text-destructive">*</span> Requerido: título, tonalidad y artista.
          </p>
          <Button type="button" className="h-9 rounded-full px-5 text-xs font-semibold" onClick={handleDone}>
            Listo
          </Button>
        </div>
      }
    >
      <div className="space-y-5 pt-2 pb-1">
        {/* Tonalidad original * */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground">
              Tonalidad original <span className="text-destructive">*</span>
            </span>
            {keyParts.note ? (
              <span className="rounded-full bg-primary/12 px-2.5 py-0.5 text-xs font-bold text-primary">
                {buildKeyString(keyParts)}
              </span>
            ) : null}
          </div>

          {/* 7 base notes */}
          <div className="grid grid-cols-7 gap-1 rounded-xl bg-[#F4F4F6] p-1 dark:bg-background">
            {BASE_NOTES.map((note) => {
              const active = keyParts.note === note;
              return (
                <button
                  key={note}
                  type="button"
                  onClick={() => setKeyParts((c) => ({ ...c, note }))}
                  className={cn(
                    'h-9 rounded-lg text-sm font-semibold transition-all',
                    active
                      ? 'bg-white text-foreground shadow-xs dark:bg-card'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {note}
                </button>
              );
            })}
          </div>

          {/* Accidentals + Major/Minor */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#F4F4F6] p-1 dark:bg-background">
              {ACCIDENTALS.map((acc) => {
                const active = keyParts.accidental === acc.value;
                return (
                  <button
                    key={acc.label}
                    type="button"
                    title={acc.title}
                    onClick={() => setKeyParts((c) => ({ ...c, accidental: acc.value }))}
                    className={cn(
                      'h-8 rounded-lg text-sm font-semibold transition-all',
                      active
                        ? 'bg-white text-foreground shadow-xs dark:bg-card'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {acc.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#F4F4F6] p-1 dark:bg-background">
              <button
                type="button"
                onClick={() => setKeyParts((c) => ({ ...c, minor: false }))}
                className={cn(
                  'h-8 rounded-lg text-xs font-semibold transition-all',
                  !keyParts.minor
                    ? 'bg-white text-foreground shadow-xs dark:bg-card'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                Mayor
              </button>
              <button
                type="button"
                onClick={() => setKeyParts((c) => ({ ...c, minor: true }))}
                className={cn(
                  'h-8 rounded-lg text-xs font-semibold transition-all',
                  keyParts.minor
                    ? 'bg-white text-foreground shadow-xs dark:bg-card'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                Menor
              </button>
            </div>
          </div>
        </div>

        {/* Artista * */}
        <label className="block space-y-1.5">
          <span className="block text-xs font-semibold text-foreground">
            Artista <span className="text-destructive">*</span>
          </span>
          <div className="relative flex items-center">
            <Mic2 className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
            <input
              type="text"
              list="songstage-artists-datalist"
              value={artist}
              onChange={(event) => setArtist(event.target.value)}
              placeholder="Ej. Marcos Witt, Hillsong, Tradicional…"
              className="h-10 w-full rounded-xl border border-input bg-background pr-3 pl-9 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <datalist id="songstage-artists-datalist">
              {allArtists
                .filter((a) => a && a !== 'Desconocido')
                .map((name) => (
                  <option key={name} value={name} />
                ))}
            </datalist>
          </div>
        </label>

        {/* Tempo + Compás + Capo */}
        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1.5">
            <span className="block text-xs font-semibold text-foreground">Tempo (BPM)</span>
            <div className="relative flex items-center">
              <Timer className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
              <input
                type="number"
                min={1}
                max={500}
                value={bpm}
                onChange={(event) => setBpm(event.target.value)}
                placeholder="Ej. 94"
                className="h-10 w-full rounded-xl border border-input bg-background pr-3 pl-9 text-sm tabular-nums text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          </label>

          <label className="block space-y-1.5">
            <span className="block text-xs font-semibold text-foreground">Compás</span>
            <div className="relative flex items-center">
              <Music className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
              <select
                value={timeSignature}
                onChange={(event) => setTimeSignature(event.target.value)}
                className="h-10 w-full rounded-xl border border-input bg-background pr-3 pl-9 text-sm font-medium tabular-nums text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {TIME_SIGNATURES.map((sig) => (
                  <option key={sig} value={sig} className="bg-card text-foreground">
                    {sig}
                  </option>
                ))}
              </select>
            </div>
          </label>
        </div>
        <p className="-mt-3 text-[11px] text-muted-foreground">
          Entre 1 y 500. Déjalo vacío si no lo sabes.
        </p>

        {/* Capo */}
        <label className="block space-y-1.5">
          <span className="block text-xs font-semibold text-foreground">Capo (opcional)</span>
          <input
            type="number"
            min={0}
            max={12}
            value={capo}
            onChange={(event) => setCapo(event.target.value)}
            placeholder="0"
            className="h-10 w-28 rounded-xl border border-input bg-background px-3 text-sm tabular-nums text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>

        {/* Temas */}
        <div className="space-y-2">
          <span className="block text-xs font-semibold text-foreground">Temas</span>

          <div className="flex flex-wrap items-center gap-1.5">
            {selectedTags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-full bg-primary/12 py-1 pr-1.5 pl-3 text-xs font-medium text-primary"
              >
                {tag}
                <button
                  type="button"
                  onClick={() => toggleTag(tag)}
                  aria-label={`Quitar tema ${tag}`}
                  className="grid size-4 place-items-center rounded-full hover:bg-primary/20"
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}

            <button
              type="button"
              onClick={() => setAddingTag((v) => !v)}
              className="inline-flex h-7 items-center gap-1 rounded-full border border-dashed border-input bg-background px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground"
            >
              <Plus className="size-3.5" />
              Agregar temas
            </button>
          </div>

          {addingTag ? (
            <div className="space-y-2 rounded-xl border border-border bg-[#F4F4F6]/70 p-2.5 dark:bg-background/60">
              <form onSubmit={addCustomTag} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={newTagInput}
                  onChange={(event) => setNewTagInput(event.target.value)}
                  placeholder="Nuevo tema (ej. Adoración, Gracia…)"
                  className="h-8 flex-1 rounded-lg border border-input bg-white px-2.5 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-card"
                />
                <Button type="submit" size="sm" className="h-8 rounded-lg px-3 text-xs font-semibold">
                  Añadir
                </Button>
              </form>

              {availableSuggestions.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {availableSuggestions.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className="rounded-full border border-border bg-white px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground dark:bg-card"
                    >
                      + {tag}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </ResponsiveDialog>
  );
}
