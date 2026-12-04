'use client';

import { useMemo, useState } from 'react';
import { Code2, Plus, X } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import {
  buildChordProLines,
  lineToCharWords,
  moveChordInLines,
  parseChordProLines,
  setChordInLines,
} from '@/lib/sheet/visual-chordpro';
import { cn } from '@/lib/utils';

function ChordPopoverContent({
  currentChord,
  suggestions,
  onSelect,
  onDelete,
  onClose,
}) {
  const [draft, setDraft] = useState(currentChord ?? '');

  const handleSubmit = (event) => {
    event.preventDefault();
    const clean = draft.trim();
    if (clean) onSelect(clean);
    onClose();
  };

  return (
    <div className="space-y-2.5" onClick={(e) => e.stopPropagation()}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          {currentChord ? `Cambiar acorde (${currentChord})` : 'Insertar acorde'}
        </span>
        {currentChord ? (
          <button
            type="button"
            onClick={() => {
              onDelete();
              onClose();
            }}
            title="Eliminar acorde"
            aria-label="Eliminar acorde"
            className="inline-flex h-6 items-center gap-1 rounded-md bg-destructive/10 px-1.5 text-[11px] font-semibold text-destructive transition-colors hover:bg-destructive/20"
          >
            <X className="size-3" />
            Quitar
          </button>
        ) : null}
      </div>

      {/* Quick manual input */}
      <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
        <input
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Ej. G/B, Asus4, F#m…"
          autoFocus
          className="h-8 flex-1 rounded-lg border border-input bg-background px-2.5 text-xs font-semibold text-chord outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <Button type="submit" size="sm" className="h-8 rounded-lg px-2.5 text-xs font-semibold">
          OK
        </Button>
      </form>

      {/* Auto-suggestions (used in song + diatonic for key) */}
      {suggestions.length > 0 ? (
        <div className="space-y-1">
          <p className="text-[10px] font-medium text-muted-foreground">Sugerencias</p>
          <div className="flex flex-wrap gap-1">
            {suggestions.map((chordName) => (
              <button
                key={chordName}
                type="button"
                onClick={() => {
                  onSelect(chordName);
                  onClose();
                }}
                className={cn(
                  'rounded-lg border px-2 py-1 text-xs font-bold transition-colors',
                  currentChord === chordName
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-secondary/60 text-chord hover:border-primary/60 hover:bg-accent',
                )}
              >
                {chordName}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Computes a map of `charIndex -> { isMidWord, hyphens }` ONLY where two chords on the same
 * line would visually collide (e.g. `[F#m]sum[G#m]a` -> `sum--a`). Normal words (`H[C]ijo`,
 * `bend[G]ito`, `qu[D]ien`) get 0 entries and stay 100% intact.
 */
function collisionSpacersForLine({ plain = '', chords = [] }) {
  const spacers = new Map();
  if (!plain.trim() || chords.length < 2) return spacers;

  const sorted = [...chords].sort((a, b) => a.index - b.index);
  for (let i = 0; i < sorted.length - 1; i += 1) {
    const cur = sorted[i];
    const next = sorted[i + 1];
    const distChars = next.index - cur.index;
    // Approximate pill width in lyric characters (compact pill + small breathing gap)
    const requiredChars = cur.chord.length + 1.6;
    if (distChars < requiredChars) {
      const missing = Math.max(1, Math.min(4, Math.ceil(requiredChars - distChars)));
      const prevCh = next.index > 0 ? plain[next.index - 1] : '';
      const nextCh = next.index < plain.length ? plain[next.index] : '';
      const isMidWord = Boolean(prevCh && nextCh && !/\s/.test(prevCh) && !/\s/.test(nextCh));
      spacers.set(next.index, {
        isMidWord,
        hyphens: isMidWord ? '-'.repeat(missing) : '',
        padPx: isMidWord ? 0 : missing * 7,
      });
    }
  }
  return spacers;
}

/**
 * Interactive Letter-by-Letter Visual Chord Editor for a single section block:
 * - Chords float cleanly above their exact letter (`absolute -top-5 left-0`) so words stay
 *   completely intact (`Hijo`, `bendito`, `quien`) without pushing letters apart.
 * - Only adds render-only hyphens (`-`, `--`) when two consecutive chords actually collide
 *   inside the same word (e.g. `sum--a`, `cond--enaci-ón`).
 */
export function VisualChordBlock({
  value,
  onChange,
  suggestions = [],
  onSwitchToText,
  onFocus,
}) {
  const lines = useMemo(() => parseChordProLines(value), [value]);
  const [dragging, setDragging] = useState(null);
  const [dropTarget, setDropTarget] = useState(null);
  const [openKey, setOpenKey] = useState(null);

  const isEmpty = !String(value ?? '').trim();

  if (isEmpty) {
    return (
      <div
        onClick={onFocus}
        className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-secondary/30 px-4 py-6 text-center"
      >
        <p className="text-xs text-muted-foreground">
          Esta sección está vacía. Escribe la letra en modo Texto ChordPro para colocar acordes visualmente.
        </p>
        {onSwitchToText ? (
          <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5 rounded-lg text-xs" onClick={onSwitchToText}>
            <Code2 className="size-3.5" />
            Escribir letra en Texto ChordPro
          </Button>
        ) : null}
      </div>
    );
  }

  const commit = (nextLines) => {
    onChange(buildChordProLines(nextLines));
  };

  const handleDrop = (target) => {
    if (!dragging) return;
    const nextLines = moveChordInLines(lines, dragging, target);
    commit(nextLines);
    setDragging(null);
    setDropTarget(null);
  };

  return (
    <div onClick={onFocus} className="space-y-1.5 pt-1 text-sm select-none">
      {lines.map((line, lineIdx) => {
        const { isChordOnly, groups } = lineToCharWords(line);
        const isBlank = line.plain.trim() === '' && line.chords.length === 0;

        if (isBlank) {
          return <div key={`line-${lineIdx}`} className="h-3" />;
        }

        const hasAnyChord = line.chords.length > 0;
        const collisionSpacers = collisionSpacersForLine(line);

        return (
          <div
            key={`line-${lineIdx}`}
            className={cn(
              'flex flex-wrap items-end leading-snug',
              isChordOnly ? 'gap-1.5 py-1' : hasAnyChord ? 'pt-5 pb-0.5' : 'py-0.5',
            )}
          >
            {groups.map((wordGroup, groupIdx) => (
              <span key={`g-${lineIdx}-${groupIdx}`} className="inline-flex items-end">
                {wordGroup.map((cell, cellIdx) => {
                  const cellKey = `${lineIdx}-${cell.index}-${groupIdx}-${cellIdx}`;
                  const isOver =
                    dropTarget &&
                    dropTarget.lineIdx === lineIdx &&
                    dropTarget.index === cell.index &&
                    dropTarget.cellKey === cellKey;
                  const isOpen = openKey === cellKey;
                  const spacer = !isChordOnly ? collisionSpacers.get(cell.index) : null;

                  const targetMeta = {
                    lineIdx,
                    index: cell.index,
                    isChordOnly: Boolean(cell.isChordOnly),
                    chordIdx: cell.chordIdx ?? null,
                    cellKey,
                  };

                  return (
                    <span key={cellKey} className="inline-flex items-end">
                      {/* Render-only collision hyphen or inter-word spacer ONLY when two chords collide */}
                      {spacer?.isMidWord ? (
                        <span aria-hidden className="px-0.5 text-xs text-muted-foreground/75 select-none">
                          {spacer.hyphens}
                        </span>
                      ) : spacer?.padPx ? (
                        <span aria-hidden style={{ width: `${spacer.padPx}px` }} className="inline-block" />
                      ) : null}

                      <Popover open={isOpen} onOpenChange={(next) => setOpenKey(next ? cellKey : null)}>
                        <span
                          onDragOver={(event) => {
                            event.preventDefault();
                            event.dataTransfer.dropEffect = 'move';
                            if (!dropTarget || dropTarget.cellKey !== cellKey) {
                              setDropTarget(targetMeta);
                            }
                          }}
                          onDragLeave={() => {
                            if (isOver) setDropTarget(null);
                          }}
                          onDrop={(event) => {
                            event.preventDefault();
                            handleDrop(targetMeta);
                          }}
                          className={cn(
                            'relative inline-flex items-end transition-colors',
                            isOver && 'border-l-2 border-primary bg-primary/15',
                          )}
                        >
                          {/* Chord pill: inline on chord-only lines, floating above the character on lyric lines */}
                          {cell.chord ? (
                            <PopoverTrigger asChild>
                              <span
                                role="button"
                                tabIndex={0}
                                draggable
                                onDragStart={(event) => {
                                  setOpenKey(null);
                                  setDragging({
                                    lineIdx,
                                    index: cell.index,
                                    isChordOnly: Boolean(cell.isChordOnly),
                                    chordIdx: cell.chordIdx ?? null,
                                  });
                                  event.dataTransfer.effectAllowed = 'move';
                                  event.dataTransfer.setData('text/plain', cell.chord);
                                }}
                                onDragEnd={() => {
                                  setDragging(null);
                                  setDropTarget(null);
                                }}
                                title="Arrastra a cualquier letra o haz clic para cambiar/eliminar"
                                className={cn(
                                  'inline-flex cursor-grab items-center rounded bg-primary/12 px-1 py-px text-[11px] leading-tight font-bold whitespace-nowrap text-chord transition-all hover:bg-primary/22 active:cursor-grabbing',
                                  !isChordOnly && 'absolute -top-[1.15rem] left-0 z-10',
                                  dragging &&
                                    dragging.lineIdx === lineIdx &&
                                    dragging.index === cell.index &&
                                    'opacity-40',
                                )}
                              >
                                {cell.chord}
                              </span>
                            </PopoverTrigger>
                          ) : cell.isTrailing || cell.isSlot ? (
                            <PopoverTrigger asChild>
                              <button
                                type="button"
                                title="Insertar acorde al final de la línea"
                                aria-label="Insertar acorde al final de la línea"
                                className="ml-1 inline-flex size-4 items-center justify-center rounded text-muted-foreground/35 transition-colors hover:bg-primary/10 hover:text-primary"
                              >
                                <Plus className="size-3" />
                              </button>
                            </PopoverTrigger>
                          ) : null}

                          {/* Single character (intact word flow, click to insert/edit chord) */}
                          {cell.char ? (
                            <PopoverTrigger asChild>
                              <button
                                type="button"
                                title={
                                  cell.chord
                                    ? `Editar acorde ${cell.chord}`
                                    : `Insertar acorde sobre "${cell.char}"`
                                }
                                className="inline-block rounded-xs font-normal whitespace-pre text-foreground transition-colors hover:bg-primary/15 hover:text-primary"
                              >
                                {cell.char}
                              </button>
                            </PopoverTrigger>
                          ) : null}
                        </span>

                        <PopoverContent side="top" align="start" sideOffset={6} className="w-64 rounded-2xl p-3">
                          <ChordPopoverContent
                            currentChord={cell.chord}
                            suggestions={suggestions}
                            onSelect={(nextChord) => {
                              const updated = setChordInLines(lines, lineIdx, cell.index, nextChord, {
                                isChordOnly: Boolean(cell.isChordOnly),
                                chordIdx: cell.chordIdx ?? null,
                              });
                              commit(updated);
                            }}
                            onDelete={() => {
                              const updated = setChordInLines(lines, lineIdx, cell.index, '', {
                                isChordOnly: Boolean(cell.isChordOnly),
                                chordIdx: cell.chordIdx ?? null,
                              });
                              commit(updated);
                            }}
                            onClose={() => setOpenKey(null)}
                          />
                        </PopoverContent>
                      </Popover>
                    </span>
                  );
                })}
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
}
