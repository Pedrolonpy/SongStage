'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowUpDown,
  ChevronRight,
  Code2,
  Copy,
  Ellipsis,
  Gauge,
  GripVertical,
  Link2,
  ListOrdered,
  LoaderCircle,
  MousePointerClick,
  Music,
  Plus,
  Repeat2,
  Save,
  Tag,
  Trash2,
  User,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { TagPicker } from '@/components/tag-picker';
import { TagPills } from '@/components/tag-pills';
import { SheetView } from '@/components/sheet-view';
import { BlockBadge, RepeatCueBadge, RepeatCueDialog, StructureEditor } from '@/components/structure-editor';
import { ChordProBlockInput } from '@/components/chordpro-block-input';
import { VisualChordBlock } from '@/components/visual-chord-block';
import { SongDetailsDialog } from '@/components/song-details-dialog';
import { AddSectionsDialog } from '@/components/add-sections-dialog';
import { TransposeEditorDialog } from '@/components/transpose-editor-dialog';
import { saveSong, removeSong } from '@/app/songs/actions';
import { chordproToText } from '@/lib/sheet/chordpro-to-text';
import { extractUsedChords } from '@/lib/sheet/visual-chordpro';
import {
  BLOCK_STYLES,
  BLOCK_TYPES,
  blockStyleFor,
  diatonicChordsForKey,
  renumberSections,
  resolveSongStructure,
  structureToBody,
  textToChordPro,
  transposeChordPro,
} from '@/lib/sheet/blocks';
import { parsePattern, patternLabel } from '@/lib/metronome';
import { keyInput, normaliseKey } from '@/lib/song-key';
import { artistOf } from '@/lib/display';
import { cn } from '@/lib/utils';

const TIME_SIGNATURES = ['4/4', '3/4', '6/8', '2/4', '9/8', '12/8'];

function initialTimeSignature(song) {
  if (song?.time) return song.time;
  const parsed = parsePattern(song?.metronome);
  if (!parsed) return '4/4';
  const label = patternLabel(parsed);
  const match = /^\d+\/\d+/.exec(label);
  if (match) return match[0];
  if (parsed.subbeats === 3) return `${parsed.beats * 3}/8`;
  return `${parsed.beats}/4`;
}

function buildInitialBlocks(initial) {
  if (!initial?.id && !initial?.body?.trim() && !initial?.sectionsJson) {
    return { blocks: [], arrangement: [] };
  }

  const { sections, arrangement } = resolveSongStructure(initial);
  if (sections.length === 0) {
    return { blocks: [], arrangement: [] };
  }

  return {
    blocks: renumberSections(
      sections.map((section) => ({
        ...section,
        chordpro: textToChordPro(section.content),
      })),
    ),
    arrangement: arrangement.length > 0 ? arrangement : sections.map((s) => s.id),
  };
}

function blockToCanonicalSection(block) {
  const { body } = chordproToText(block.chordpro ?? '');
  return {
    id: block.id,
    type: block.type,
    code: block.code,
    label: block.label,
    content: body,
    repeatCue: block.repeatCue ?? null,
  };
}

function makeUniqueBlockId(existingBlocks, type) {
  const prefix = blockStyleFor(type).prefix.toLowerCase();
  const used = new Set(existingBlocks.map((b) => b.id));
  let seq = 1;
  while (used.has(`${prefix}${seq}`)) seq += 1;
  return `${prefix}${seq}`;
}

export function SongEditor({ initial, allTags, allArtists = [], converted, shapes, prefs }) {
  const router = useRouter();
  const editing = Boolean(initial.id);
  const [pending, startTransition] = useTransition();

  const starter = useMemo(() => buildInitialBlocks(initial), [initial]);

  const [fields, setFields] = useState(() => ({
    title: initial.title ?? '',
    artist: initial.artist === 'Desconocido' ? '' : (initial.artist ?? ''),
    songKey: initial.songKey ?? '',
    capo: initial.capo ?? '',
    bpm: initial.bpm ?? '',
    timeSignature: initialTimeSignature(initial),
    mediaUrl: initial.mediaUrl ?? '',
    tutorialUrl: initial.tutorialUrl ?? '',
  }));
  const [tags, setTags] = useState(initial.tags ?? []);
  const [blocks, setBlocks] = useState(() => starter.blocks);
  const [arrangement, setArrangement] = useState(() => starter.arrangement);

  const [structureOpen, setStructureOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [addSectionsOpen, setAddSectionsOpen] = useState(false);
  const [transposeOpen, setTransposeOpen] = useState(false);
  const [clearAllOpen, setClearAllOpen] = useState(false);
  const [cueBlockId, setCueBlockId] = useState(null);
  const [editorMode, setEditorMode] = useState('visual');

  const [activeBlockId, setActiveBlockId] = useState(() => starter.blocks[0]?.id ?? null);
  const [dragIndex, setDragIndex] = useState(null);
  const [overIndex, setOverIndex] = useState(null);

  const [problem, setProblem] = useState(null);
  const [duplicate, setDuplicate] = useState(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const textareaRefs = useRef(new Map());

  const set = (name) => (event) => setFields((current) => ({ ...current, [name]: event.target.value }));
  const setKey = (event) => setFields((current) => ({ ...current, songKey: keyInput(event.target.value) }));

  const previewSections = useMemo(() => blocks.map(blockToCanonicalSection), [blocks]);
  const previewById = useMemo(() => new Map(previewSections.map((s) => [s.id, s])), [previewSections]);
  const canonicalBody = useMemo(() => structureToBody(previewSections, arrangement), [previewSections, arrangement]);
  const diatonicChords = useMemo(() => diatonicChordsForKey(fields.songKey), [fields.songKey]);
  const suggestedChords = useMemo(() => {
    const used = extractUsedChords(blocks.map((b) => b.chordpro));
    const merged = [...used];
    for (const c of diatonicChords) {
      if (!merged.includes(c)) merged.push(c);
    }
    return merged;
  }, [blocks, diatonicChords]);

  const errors = {
    title: fields.title.trim() === '' ? 'La canción necesita un título.' : null,
    body: canonicalBody.trim() === '' ? 'Agrega letra o acordes en al menos una sección.' : null,
    songKey: normaliseKey(fields.songKey) === null ? 'Nota de A a G, opcionalmente # o b, y m para menor.' : null,
  };
  const invalid = Object.values(errors).some(Boolean);

  const handleSave = useCallback(
    (force = false) => {
      if (invalid || pending) return;
      setProblem(null);
      setDuplicate(null);
      setSavedNotice(false);

      startTransition(async () => {
        const result = await saveSong({
          ...fields,
          id: initial.id,
          force: editing || force,
          body: canonicalBody,
          sections: previewSections,
          arrangement,
          tags,
          sourceText: initial.sourceText,
          sourceFormat: initial.sourceFormat,
        });

        if (result?.error) {
          setProblem(result.error);
          return;
        }
        if (result?.duplicate && !result.id) {
          setDuplicate(result.duplicate);
          return;
        }
        if (editing) {
          setSavedNotice(true);
          router.push(`/songs/${result.id}`);
          router.refresh();
        } else {
          router.push(`/songs/${result.id}`);
        }
      });
    },
    [arrangement, canonicalBody, editing, fields, initial.id, initial.sourceFormat, initial.sourceText, invalid, pending, previewSections, router, tags],
  );

  // Insert `[Chord]` or `[]` at the exact cursor position in the active block textarea
  const insertAtCursor = useCallback(
    (token, cursorOffsetFromEnd = 0) => {
      const targetId = activeBlockId ?? blocks[0]?.id;
      if (!targetId) return;

      const el = textareaRefs.current.get(targetId);
      const block = blocks.find((b) => b.id === targetId);
      if (!block) return;

      const text = block.chordpro ?? '';
      const start = el ? el.selectionStart : text.length;
      const end = el ? el.selectionEnd : text.length;
      const nextText = text.slice(0, start) + token + text.slice(end);
      const nextCaret = start + token.length - cursorOffsetFromEnd;

      setBlocks((current) =>
        current.map((item) => (item.id === targetId ? { ...item, chordpro: nextText } : item)),
      );

      requestAnimationFrame(() => {
        const node = textareaRefs.current.get(targetId);
        if (node) {
          node.focus();
          node.setSelectionRange(nextCaret, nextCaret);
        }
      });
    },
    [activeBlockId, blocks],
  );

  // Global keyboard shortcuts: Ctrl/Cmd+S to save, Alt+1..6 for diatonic chords, Alt+0 for []
  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        handleSave();
        return;
      }

      if (event.altKey && !event.ctrlKey && !event.metaKey) {
        if (event.key === '0') {
          event.preventDefault();
          insertAtCursor('[]', 1);
          return;
        }
        const digit = Number.parseInt(event.key, 10);
        if (digit >= 1 && digit <= 6 && diatonicChords[digit - 1]) {
          event.preventDefault();
          insertAtCursor(`[${diatonicChords[digit - 1]}]`);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [diatonicChords, handleSave, insertAtCursor]);

  // Add 1 or multiple sections from the "Añadir nuevas secciones" modal with automatic renumbering
  const addSections = (types) => {
    if (!types || types.length === 0) return;

    const created = [];
    let working = [...blocks];

    for (const type of types) {
      const id = makeUniqueBlockId(working, type);
      const nextBlock = { id, type, code: '', label: '', chordpro: '' };
      working.push(nextBlock);
      created.push(id);
    }

    setBlocks(renumberSections(working));
    setArrangement((current) => [...current, ...created]);
    const focusId = created[0];
    setActiveBlockId(focusId);

    requestAnimationFrame(() => {
      const el = document.getElementById(`editor-block-${focusId}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      textareaRefs.current.get(focusId)?.focus();
    });
  };

  const updateBlockText = (id, chordpro) => {
    setBlocks((current) => current.map((item) => (item.id === id ? { ...item, chordpro } : item)));
  };

  const updateBlockRepeatCue = (id, repeatCue) => {
    setBlocks((current) => current.map((item) => (item.id === id ? { ...item, repeatCue } : item)));
  };

  const changeBlockType = (id, nextType) => {
    setBlocks((current) =>
      renumberSections(
        current.map((item) => (item.id === id ? { ...item, type: nextType, label: '' } : item)),
      ),
    );
  };

  // Duplicate block right below the original and renumber all blocks sequentially (V1, V2, V3...)
  const duplicateBlock = (id) => {
    const idx = blocks.findIndex((b) => b.id === id);
    if (idx < 0) return;
    const source = blocks[idx];
    const nextId = makeUniqueBlockId(blocks, source.type);

    const clone = { ...source, id: nextId, label: '' };
    const nextBlocks = [...blocks];
    nextBlocks.splice(idx + 1, 0, clone);

    setBlocks(renumberSections(nextBlocks));
    setArrangement((current) => {
      const pos = current.indexOf(id);
      if (pos >= 0) {
        const nextArr = [...current];
        nextArr.splice(pos + 1, 0, nextId);
        return nextArr;
      }
      return [...current, nextId];
    });
    setActiveBlockId(nextId);
  };

  const deleteBlock = (id) => {
    if (blocks.length <= 1) return;
    const nextBlocks = renumberSections(blocks.filter((b) => b.id !== id));
    setBlocks(nextBlocks);
    setArrangement((current) => {
      const filtered = current.filter((item) => item !== id);
      return filtered.length > 0 ? filtered : [nextBlocks[0].id];
    });
    if (activeBlockId === id) setActiveBlockId(nextBlocks[0]?.id ?? null);
  };

  // Drag-and-drop reorder of blocks with automatic sequential renumbering and arrangement sync
  const moveBlock = (from, to) => {
    if (from === null || to === null || from === to || to < 0 || to >= blocks.length) return;
    const nextBlocks = [...blocks];
    const [moved] = nextBlocks.splice(from, 1);
    nextBlocks.splice(to, 0, moved);
    const renumbered = renumberSections(nextBlocks);
    setBlocks(renumbered);

    // Sync arrangement order: if arrangement has no repeats (1-to-1 with blocks), follow exact block order;
    // otherwise move the first occurrence of the dragged block to match its new neighbor.
    setArrangement((current) => {
      const uniqueCount = new Set(current).size;
      if (current.length === blocks.length && uniqueCount === blocks.length) {
        return renumbered.map((b) => b.id);
      }
      const nextArr = [...current];
      const oldPos = nextArr.indexOf(moved.id);
      if (oldPos < 0) return current;
      nextArr.splice(oldPos, 1);
      const neighborAfter = renumbered[to + 1]?.id;
      const targetPos = neighborAfter ? nextArr.indexOf(neighborAfter) : nextArr.length;
      nextArr.splice(targetPos >= 0 ? targetPos : nextArr.length, 0, moved.id);
      return nextArr;
    });
  };

  // Transpose all inline `[Chord]` tokens across all blocks and update the song key
  const applyTranspose = (semitones, nextKey) => {
    setBlocks((current) =>
      current.map((block) => ({
        ...block,
        chordpro: transposeChordPro(block.chordpro, semitones),
      })),
    );
    if (nextKey) {
      setFields((current) => ({ ...current, songKey: nextKey }));
    }
  };

  // Clear all sections back to the empty state
  const clearAllSections = () => {
    setBlocks([]);
    setArrangement([]);
    setActiveBlockId(null);
    setClearAllOpen(false);
  };

  const scrollToEditorBlock = (id) => {
    setActiveBlockId(id);
    const el = document.getElementById(`editor-block-${id}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    textareaRefs.current.get(id)?.focus();
  };

  const cancelHref = editing ? `/songs/${initial.id}` : '/';

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 pb-6">
      {/* Top Bar on gray canvas: Breadcrumb left + Cancel (white pill) & Save Ctrl+S (blue pill) right */}
      <div className="sticky top-0 z-20 flex flex-wrap items-center gap-2 bg-[#F4F4F6]/95 py-3 backdrop-blur dark:bg-[#121214]/95">
        <nav aria-label="Ruta de navegación" className="mr-auto flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
          <Link href="/" className="hover:text-foreground hover:underline">
            Canciones
          </Link>
          <ChevronRight className="size-3.5 shrink-0 opacity-60" />
          {editing ? (
            <>
              <Link href={`/songs/${initial.id}`} className="max-w-44 truncate hover:text-foreground hover:underline sm:max-w-64">
                {fields.title || 'Sin título'}
              </Link>
              <ChevronRight className="size-3.5 shrink-0 opacity-60" />
              <span className="font-medium text-foreground">Editar</span>
            </>
          ) : (
            <>
              <span className="text-muted-foreground">Nueva canción</span>
              <ChevronRight className="size-3.5 shrink-0 opacity-60" />
              <span className="font-medium text-foreground">Editar</span>
            </>
          )}
        </nav>

        <div className="flex items-center gap-2">
          {editing ? (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-10 rounded-xl text-muted-foreground hover:text-destructive"
                  title="Eliminar canción"
                  aria-label="Eliminar canción"
                >
                  <Trash2 className="size-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>¿Eliminar “{fields.title || 'esta canción'}”?</AlertDialogTitle>
                  <AlertDialogDescription>
                    El cifrado y sus etiquetas se eliminarán permanentemente. Esta acción no se puede deshacer.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Conservar</AlertDialogCancel>
                  <AlertDialogAction variant="destructive" onClick={() => startTransition(() => removeSong(initial.id))}>
                    Eliminar
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : null}

          <Button asChild variant="outline" className="h-10 rounded-full border-black/[0.08] bg-white px-5 shadow-xs hover:bg-accent dark:border-border dark:bg-card">
            <Link href={cancelHref}>Cancelar</Link>
          </Button>

          <Button
            type="button"
            className="h-10 gap-2 rounded-full px-5 font-semibold shadow-xs"
            disabled={invalid || pending}
            onClick={() => handleSave()}
          >
            {pending ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
            <span>{pending ? 'Guardando…' : editing ? 'Guardar' : 'Crear canción'}</span>
            <kbd className="hidden rounded bg-primary-foreground/15 px-1.5 py-0.5 font-sans tabular-nums text-[10px] sm:inline">
              Ctrl+S
            </kbd>
          </Button>
        </div>
      </div>

      {/* Alerts */}
      <div className="space-y-2 pt-3">
        {converted ? (
          <p className="flex items-start gap-2 rounded-xl bg-secondary p-3 text-sm">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-brand" />
            Importado desde ChordPro. Revisa los bloques y presiona Guardar cuando esté listo.
          </p>
        ) : null}

        {problem ? (
          <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
            {problem}
          </p>
        ) : null}

        {duplicate ? (
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-secondary p-3 text-sm">
            <AlertTriangle className="size-4 shrink-0 text-brand" />
            <span className="flex-1">
              Ya tienes “{duplicate.title}”{duplicate.artist ? ` de ${duplicate.artist}` : ''}.
            </span>
            {editing ? null : (
              <Button type="button" variant="outline" size="sm" className="h-9 rounded-xl" onClick={() => handleSave(true)}>
                Crear de todos modos
              </Button>
            )}
          </div>
        ) : null}

        {savedNotice ? (
          <p role="status" className="text-xs text-muted-foreground">
            Cambios guardados.
          </p>
        ) : null}
      </div>

      {/* Compact Metadata Header + Structure Pills */}
      <div className="space-y-3 border-b border-border py-4">
        <input
          value={fields.title}
          onChange={set('title')}
          placeholder="Introduce un título *"
          aria-label="Título de la canción"
          autoComplete="off"
          className="w-full bg-transparent text-2xl font-bold tracking-tight outline-none placeholder:text-muted-foreground/50 sm:text-[1.75rem]"
        />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDetailsOpen(true)}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-black/[0.08] bg-white px-3 text-xs shadow-2xs transition-colors hover:border-primary/50 hover:bg-accent dark:border-border dark:bg-card"
          >
            <span className="text-muted-foreground">Tonalidad:</span>
            <span className="font-semibold text-chord">{fields.songKey || 'Añadir'}</span>
          </button>

          <button
            type="button"
            onClick={() => setDetailsOpen(true)}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-black/[0.08] bg-white px-3 text-xs shadow-2xs transition-colors hover:border-primary/50 hover:bg-accent dark:border-border dark:bg-card"
          >
            <User className="size-3.5 text-muted-foreground" />
            <span className={cn(fields.artist ? 'font-medium text-foreground' : 'text-muted-foreground')}>
              {fields.artist || 'Añadir artista'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setDetailsOpen(true)}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-black/[0.08] bg-white px-3 text-xs tabular-nums shadow-2xs transition-colors hover:border-primary/50 hover:bg-accent dark:border-border dark:bg-card"
          >
            <Gauge className="size-3.5 text-muted-foreground" />
            <span className={cn(fields.bpm ? 'font-semibold text-foreground' : 'text-muted-foreground')}>
              {fields.bpm ? `${fields.bpm} BPM` : 'Añadir tempo'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setDetailsOpen(true)}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-black/[0.08] bg-white px-3 text-xs tabular-nums shadow-2xs transition-colors hover:border-primary/50 hover:bg-accent dark:border-border dark:bg-card"
          >
            <Music className="size-3.5 text-muted-foreground" />
            <span className="font-semibold text-foreground">{fields.timeSignature || '4/4'}</span>
          </button>

          {fields.capo ? (
            <button
              type="button"
              onClick={() => setDetailsOpen(true)}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-black/[0.08] bg-white px-3 text-xs tabular-nums shadow-2xs transition-colors hover:border-primary/50 hover:bg-accent dark:border-border dark:bg-card"
            >
              <span className="text-muted-foreground">Capo</span>
              <span className="font-semibold text-foreground">{fields.capo}</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => setDetailsOpen(true)}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-black/[0.08] bg-white px-3 text-xs shadow-2xs transition-colors hover:border-primary/50 hover:bg-accent dark:border-border dark:bg-card"
          >
            <Tag className="size-3.5 text-muted-foreground" />
            <span className={cn(tags.length > 0 ? 'font-medium text-foreground' : 'text-muted-foreground')}>
              {tags.length > 0 ? `Temas (${tags.length})` : 'Añadir temas'}
            </span>
          </button>

          <Popover>
            <PopoverTrigger asChild>
              <Button type="button" variant="outline" size="sm" className="h-9 gap-1.5 rounded-full bg-white px-3 text-xs shadow-2xs dark:bg-card">
                <Link2 className="size-3.5" />
                Enlaces
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-80 space-y-3 rounded-xl p-3">
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-muted-foreground">Enlace para escuchar</span>
                <input
                  type="url"
                  value={fields.mediaUrl}
                  onChange={set('mediaUrl')}
                  placeholder="https://"
                  className="h-9 w-full rounded-lg border border-input bg-card px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-muted-foreground">Enlace de tutorial</span>
                <input
                  type="url"
                  value={fields.tutorialUrl}
                  onChange={set('tutorialUrl')}
                  placeholder="https://"
                  className="h-9 w-full rounded-lg border border-input bg-card px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
            </PopoverContent>
          </Popover>

          {errors.songKey ? <span className="text-xs text-destructive">{errors.songKey}</span> : null}
        </div>

        {/* Structure pills row + compact "Editar" button */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {arrangement.map((id, index) => {
            const section = previewById.get(id);
            if (!section) return null;
            const style = blockStyleFor(section.type);
            return (
              <button
                key={`${id}-${index}`}
                type="button"
                onClick={() => scrollToEditorBlock(id)}
                title={`${section.label} — clic para editar`}
                className={cn(
                  'grid size-8 shrink-0 place-items-center rounded-full border-2 bg-card font-sans tabular-nums text-[11px] font-bold transition-colors',
                  activeBlockId === id ? style.ringActive : style.ring,
                )}
              >
                {section.code}
              </button>
            );
          })}

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 rounded-full px-3 text-xs font-medium"
            onClick={() => setStructureOpen(true)}
          >
            <ListOrdered className="size-3.5" />
            Editar
          </Button>
        </div>
      </div>

      {/* Split-screen 50% / 50%: two pure white cards floating over the gray canvas */}
      <div className="grid flex-1 gap-5 pt-4 lg:grid-cols-2 lg:overflow-hidden">
        {/* LEFT PANEL: Block Editor Card */}
        <div className="relative flex flex-col rounded-2xl border border-black/[0.04] bg-white p-4 shadow-xs dark:border-border dark:bg-card sm:p-5 lg:max-h-[calc(100dvh-16rem)] lg:overflow-y-auto">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 pl-4">
            <div className="inline-flex items-center rounded-xl border border-input bg-[#F4F4F6] p-0.5 dark:bg-background">
              <button
                type="button"
                onClick={() => setEditorMode('visual')}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors',
                  editorMode === 'visual'
                    ? 'bg-white text-foreground shadow-xs dark:bg-card'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <MousePointerClick className="size-3.5" />
                Modo Visual
              </button>
              <button
                type="button"
                onClick={() => setEditorMode('text')}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors',
                  editorMode === 'text'
                    ? 'bg-white text-foreground shadow-xs dark:bg-card'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <Code2 className="size-3.5" />
                Texto ChordPro
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-9 gap-1.5 rounded-xl px-3 text-xs"
                onClick={() => setAddSectionsOpen(true)}
              >
                <Plus className="size-3.5" />
                Añadir sección
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    className="size-9 rounded-xl"
                    aria-label="Acciones del editor"
                    title="Más acciones del editor"
                  >
                    <Ellipsis className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 rounded-xl">
                  <DropdownMenuItem onSelect={() => setTransposeOpen(true)} className="min-h-10 gap-2">
                    <ArrowUpDown className="size-4" />
                    Transponer…
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => setClearAllOpen(true)}
                    className="min-h-10 gap-2"
                  >
                    <Trash2 className="size-4" />
                    Borrar todas las secciones…
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {blocks.length === 0 ? (
            <div className="mt-3 ml-4 flex flex-1 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-card/40 px-6 py-16 text-center">
              <div className="space-y-1">
                <p className="text-base font-semibold">No se añadieron secciones</p>
                <p className="max-w-xs text-sm text-muted-foreground">
                  Añade estrofas, coros, puentes u otras secciones para comenzar a escribir tu canción.
                </p>
              </div>
              <Button
                type="button"
                className="h-10 gap-1.5 rounded-xl px-4 font-semibold"
                onClick={() => setAddSectionsOpen(true)}
              >
                <Plus className="size-4" />
                Añadir secciones
              </Button>
            </div>
          ) : (
            <div className="space-y-3 pb-20 pl-4">
              {blocks.map((block, index) => (
              <div
                key={block.id}
                id={`editor-block-${block.id}`}
                onDragOver={(event) => {
                  event.preventDefault();
                  if (dragIndex !== null && overIndex !== index) setOverIndex(index);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  if (dragIndex !== null && dragIndex !== index) {
                    moveBlock(dragIndex, index);
                  }
                  setDragIndex(null);
                  setOverIndex(null);
                }}
                className={cn('pt-4', block.repeatCue && 'pb-2')}
              >
                <div
                  onClick={() => setActiveBlockId(block.id)}
                  className={cn(
                    'group relative rounded-xl border bg-card px-4 pt-6 transition-all',
                    block.repeatCue ? 'pb-6' : 'pb-4',
                    activeBlockId === block.id ? 'border-primary/70 ring-1 ring-primary/30' : 'border-border',
                    dragIndex === index && 'opacity-45',
                    overIndex === index && dragIndex !== null && dragIndex !== index && 'border-primary ring-2 ring-primary/50',
                  )}
                >
                  {/* Circular 6-dot drag handle mounted on the left border */}
                  <button
                    type="button"
                    draggable
                    onDragStart={(event) => {
                      setDragIndex(index);
                      event.dataTransfer.effectAllowed = 'move';
                      event.dataTransfer.setData('text/plain', String(index));
                    }}
                    onDragEnd={() => {
                      setDragIndex(null);
                      setOverIndex(null);
                    }}
                    title="Arrastra para reordenar esta sección"
                    aria-label={`Arrastrar ${block.label}`}
                    className="absolute top-1/2 -left-3.5 z-10 grid size-7 -translate-y-1/2 cursor-grab place-items-center rounded-full border border-border bg-card text-muted-foreground opacity-65 shadow-sm transition-opacity hover:border-primary/60 hover:text-foreground group-hover:opacity-100 active:cursor-grabbing"
                  >
                    <GripVertical className="size-3.5" />
                  </button>

                  {/* Badge straddling the top border */}
                  <div className="absolute -top-3.5 left-4 z-10">
                    <BlockBadge section={block} />
                  </div>

                  {/* Block menu (...) */}
                  <div className="absolute top-2 right-2">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-8 rounded-lg text-muted-foreground hover:text-foreground"
                          aria-label={`Opciones de ${block.label}`}
                        >
                          <Ellipsis className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-52 rounded-xl">
                        <DropdownMenuSub>
                          <DropdownMenuSubTrigger className="min-h-9">Cambiar tipo</DropdownMenuSubTrigger>
                          <DropdownMenuSubContent className="max-h-72 overflow-y-auto rounded-xl">
                            {BLOCK_TYPES.map((type) => (
                              <DropdownMenuItem key={type} onSelect={() => changeBlockType(block.id, type)} className="min-h-9 gap-2">
                                <span className={cn('size-2.5 rounded-full', BLOCK_STYLES[type].pillBg.split(' ')[0])} />
                                {BLOCK_STYLES[type].defaultLabel}
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuSubContent>
                        </DropdownMenuSub>
                        <DropdownMenuItem onSelect={() => duplicateBlock(block.id)} className="min-h-9 gap-2">
                          <Copy className="size-3.5" />
                          Duplicar bloque
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => setCueBlockId(block.id)} className="min-h-9 gap-2">
                          <Repeat2 className="size-3.5 text-[#F0341A]" />
                          {block.repeatCue ? 'Editar aviso de repetición' : 'Aviso de repetición…'}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          disabled={blocks.length <= 1}
                          onSelect={() => deleteBlock(block.id)}
                          className="min-h-9 gap-2"
                        >
                          <Trash2 className="size-3.5" />
                          Eliminar bloque
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  {editorMode === 'visual' ? (
                    <VisualChordBlock
                      value={block.chordpro}
                      onChange={(nextVal) => updateBlockText(block.id, nextVal)}
                      suggestions={suggestedChords}
                      onSwitchToText={() => {
                        setEditorMode('text');
                        setActiveBlockId(block.id);
                      }}
                      onFocus={() => setActiveBlockId(block.id)}
                    />
                  ) : (
                    <ChordProBlockInput
                      ref={(node) => {
                        if (node) textareaRefs.current.set(block.id, node);
                        else textareaRefs.current.delete(block.id);
                      }}
                      value={block.chordpro}
                      onChange={(nextVal) => updateBlockText(block.id, nextVal)}
                      onFocus={() => setActiveBlockId(block.id)}
                      ariaLabel={`Contenido de ${block.label}`}
                    />
                  )}

                  {/* Bottom-right compact repeat cue pill or quick "+ Aviso al final" button */}
                  {block.repeatCue ? (
                    <div className="absolute right-4 -bottom-3 z-10">
                      <RepeatCueBadge
                        cue={block.repeatCue}
                        onClick={(event) => {
                          event.stopPropagation();
                          setCueBlockId(block.id);
                        }}
                        title="Clic para editar o quitar el aviso de repetición"
                      />
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setCueBlockId(block.id);
                      }}
                      className="absolute right-3 -bottom-2.5 z-10 inline-flex items-center gap-1 rounded-full border border-dashed border-border bg-card px-2 py-0.5 text-[10px] font-medium text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:border-[#F0341A]/70 hover:text-foreground focus-visible:opacity-100"
                    >
                      <Repeat2 className="size-3 text-[#F0341A]" />
                      + Aviso al final
                    </button>
                  )}
                </div>
              </div>
            ))}
            </div>
          )}

          {/* Floating bottom chord insertion bar (shown in Texto ChordPro mode) */}
          {blocks.length > 0 && editorMode === 'text' ? (
            <div className="sticky bottom-3 z-20 mx-auto mt-auto w-fit max-w-full">
              <div className="flex flex-wrap items-center justify-center gap-1 rounded-2xl border border-border bg-card/95 p-1.5 shadow-lg backdrop-blur">
                {diatonicChords.map((chordName, idx) => (
                  <button
                    key={`${chordName}-${idx}`}
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => insertAtCursor(`[${chordName}]`)}
                    title={`Insertar [${chordName}] (Alt+${idx + 1})`}
                    className="flex flex-col items-center rounded-xl px-2.5 py-1 transition-colors hover:bg-accent"
                  >
                    <span className="font-sans tabular-nums text-sm font-bold text-chord">{chordName}</span>
                    <span className="text-[10px] text-muted-foreground">Alt+{idx + 1}</span>
                  </button>
                ))}
                <span aria-hidden className="mx-0.5 h-7 w-px bg-border" />
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => insertAtCursor('[]', 1)}
                  title="Insertar corchetes vacíos [] (Alt+0)"
                  className="flex flex-col items-center rounded-xl px-2.5 py-1 transition-colors hover:bg-accent"
                >
                  <span className="font-sans tabular-nums text-sm font-bold text-sky-400">[]</span>
                  <span className="text-[10px] text-muted-foreground">Alt+0</span>
                </button>
              </div>
            </div>
          ) : null}
        </div>

        {/* RIGHT PANEL: Live Preview Card */}
        <div className="flex flex-col rounded-2xl border border-black/[0.04] bg-white p-4 shadow-xs dark:border-border dark:bg-card sm:p-5 lg:max-h-[calc(100dvh-16rem)] lg:overflow-y-auto">
          {arrangement.length === 0 ? (
            <div className="flex flex-1 items-center justify-center py-20 text-center">
              <p className="text-sm text-muted-foreground">Aún no hay nada que previsualizar.</p>
            </div>
          ) : (
            <>
              <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
            <div className="min-w-0 space-y-1">
              <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Vista previa en vivo
              </p>
              <h2 className="truncate text-xl font-bold tracking-tight">
                {fields.title.trim() || 'Sin título'}
              </h2>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                {fields.bpm ? (
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Gauge className="size-3.5" />
                    <b className="text-foreground">{fields.bpm}</b> BPM
                  </span>
                ) : null}
                {fields.timeSignature ? (
                  <span className="inline-flex items-center gap-1 font-sans tabular-nums">
                    <Music className="size-3.5" />
                    <b className="text-foreground">{fields.timeSignature}</b>
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1">
                  <User className="size-3.5" />
                  {artistOf(fields)}
                </span>
                {fields.songKey ? (
                  <span>
                    Tono <b className="font-sans tabular-nums text-chord">{fields.songKey}</b>
                  </span>
                ) : null}
                {fields.capo ? <span>Capo {fields.capo}</span> : null}
              </div>
              {tags.length > 0 ? <TagPills tags={tags} className="pt-1" /> : null}
            </div>
          </div>

          {/* Preview Structure Pills */}
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            {arrangement.map((id, index) => {
              const section = previewById.get(id);
              if (!section) return null;
              const style = blockStyleFor(section.type);
              return (
                <span
                  key={`preview-pill-${id}-${index}`}
                  className={cn(
                    'grid size-7 place-items-center rounded-full border-2 bg-card font-sans tabular-nums text-[10px] font-bold',
                    style.ring,
                  )}
                >
                  {section.code}
                </span>
              );
            })}
          </div>

          {/* Preview Block Cards */}
          <div className="space-y-3">
            {arrangement.map((id, index) => {
              const section = previewById.get(id);
              if (!section) return null;
              const hasCue = Boolean(section.repeatCue?.label);

              return (
                <div key={`preview-card-${id}-${index}`} className={cn('pt-4', hasCue && 'pb-2')}>
                  <section
                    className={cn(
                      'relative rounded-xl border border-border bg-card px-4 pt-6',
                      hasCue ? 'pb-6' : 'pb-4',
                    )}
                  >
                    <div className="absolute -top-3.5 left-4 z-10">
                      <BlockBadge section={section} />
                    </div>
                    {section.content ? (
                      <SheetView body={section.content} shapes={shapes} songId={initial.id} prefs={prefs} />
                    ) : (
                      <p className="text-sm text-muted-foreground/60 italic">Sección vacía…</p>
                    )}
                    {hasCue ? (
                      <div className="absolute right-4 -bottom-3 z-10">
                        <RepeatCueBadge cue={section.repeatCue} />
                      </div>
                    ) : null}
                  </section>
                </div>
              );
            })}
          </div>
            </>
          )}
        </div>
      </div>

      {/* Modals */}
      <SongDetailsDialog
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        fields={fields}
        tags={tags}
        allTags={allTags}
        allArtists={allArtists}
        onApply={({ songKey, artist, bpm, timeSignature, capo, tags: nextTags }) => {
          setFields((current) => ({
            ...current,
            songKey,
            artist,
            bpm,
            timeSignature,
            capo,
          }));
          setTags(nextTags);
        }}
      />

      <StructureEditor
        open={structureOpen}
        onOpenChange={setStructureOpen}
        sections={previewSections}
        arrangement={arrangement}
        onChange={setArrangement}
        onUpdateRepeatCue={updateBlockRepeatCue}
      />

      <RepeatCueDialog
        open={Boolean(cueBlockId)}
        onOpenChange={(next) => {
          if (!next) setCueBlockId(null);
        }}
        targetSection={blocks.find((b) => b.id === cueBlockId) ?? null}
        allSections={blocks}
        onSave={(cue) => {
          if (cueBlockId) updateBlockRepeatCue(cueBlockId, cue);
        }}
      />

      <AddSectionsDialog
        open={addSectionsOpen}
        onOpenChange={setAddSectionsOpen}
        existingSections={blocks}
        onAdd={addSections}
      />

      <TransposeEditorDialog
        open={transposeOpen}
        onOpenChange={setTransposeOpen}
        currentKey={fields.songKey}
        onApply={applyTranspose}
      />

      <AlertDialog open={clearAllOpen} onOpenChange={setClearAllOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Borrar todas las secciones?</AlertDialogTitle>
            <AlertDialogDescription>
              Se vaciarán todos los bloques actuales del editor y quedarás con una Estrofa 1 en blanco. Podrás
              cancelar sin guardar si cambias de opinión.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={clearAllSections}>
              Borrar todo
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
