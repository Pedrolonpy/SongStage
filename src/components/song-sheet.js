'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useTheme } from 'next-themes';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Gauge,
  Guitar,
  Heart,
  Headphones,
  ListOrdered,
  Minus,
  Music,
  Pause,
  PencilLine,
  Plus,
  StickyNote,
  User,
} from 'lucide-react';
import { SheetView } from '@/components/sheet-view';
import { ChordDialog } from '@/components/chord-dialog';
import { SongsDrawer } from '@/components/songs-drawer';
import { PlayMode } from '@/components/play-mode';
import { MetronomeDrawer } from '@/components/metronome-drawer';
import { SaveNotice } from '@/components/save-notice';
import { ChordGrid, MetronomeSettings, TextSize, Transpose } from '@/components/song-tools';
import { BlockBadge, RepeatCueBadge, StructureEditor } from '@/components/structure-editor';
import { SongPreferences } from '@/components/song-preferences';
import { PrintOptionsDialog } from '@/components/print-options-dialog';
import { PrintSongSheet } from '@/components/print-song-sheet';
import { TagPills } from '@/components/tag-pills';
import { VideoTutorial } from '@/components/video-tutorial';
import { CollapsibleCard } from '@/components/collapsible-card';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ResponsiveDialog } from '@/components/ui/responsive-dialog';
import { Button } from '@/components/ui/button';
import { siteConfig } from '@/components/config';
import { tokenizeSheet, sheetChords } from '@/lib/sheet/tokenize';
import { transposeSheet } from '@/lib/sheet/transpose';
import { blockStyleFor, resolveSongStructure, structureToBody } from '@/lib/sheet/blocks';
import { effectiveSongKey } from '@/lib/chords/notation';
import { parseSongAppearance, resolveAppearance } from '@/lib/appearance';
import { exportSongPdf } from '@/lib/pdf/export-song-pdf';
import { artistOf } from '@/lib/display';
import {
  saveBpm,
  saveMdNotes,
  saveMetronome,
  saveScrollSpeed,
  saveSongAppearance,
  saveStructure,
  saveTranspose,
  switchFavourite,
} from '@/app/songs/[id]/actions';
import { DEFAULT_BPM, DEFAULT_PRESET, PRESETS, isSilent, parsePattern, patternLabel, serialisePattern } from '@/lib/metronome';
import { initialSpeed } from '@/lib/scroll-speed';
import { useMetronome } from '@/lib/use-metronome';
import { useAutosave } from '@/lib/use-autosave';
import { useMediaQuery, useStoredChoice } from '@/lib/hooks';
import { cn } from '@/lib/utils';

const TRANSPOSE_LIMIT = 6;
const COLUMN_CHOICES = ['1', '2'];
const VIEW_CHOICES = ['both', 'chords', 'lyrics'];
const CHORD_MODE_CHOICES = ['american', 'nashville', 'roman'];

function timeSignatureOf(pattern) {
  const label = patternLabel(pattern);
  const match = /^\d+\/\d+/.exec(label);
  if (match) return match[0];
  if (pattern.subbeats === 3) return `${pattern.beats * 3}/8`;
  return `${pattern.beats}/4`;
}

function safePdfTitle(title, key) {
  const base =
    String(title ?? 'Cancion')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '_') || 'Cancion';
  return key ? `${base}_${key.replace('#', 's')}` : base;
}

function ChordsCard({ chords, shapes, prefs, onOpen }) {
  const names = chords.length > 0 ? <span className="font-sans tabular-nums font-semibold text-chord">{chords.join('  ')}</span> : null;

  return (
    <CollapsibleCard icon={Guitar} title="Acordes" summary={names}>
      <div className="space-y-3 p-4">
        <ChordGrid chords={chords} shapes={shapes} prefs={prefs} onOpen={onOpen} />
        <a
          href={siteConfig.links.reactChords}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground hover:underline"
        >
          Buscar otras posiciones en react-chords
          <ExternalLink className="size-3.5" aria-hidden />
        </a>
      </div>
    </CollapsibleCard>
  );
}

function StructureMap({ sections, arrangement, onReorder, onEdit }) {
  const [dragIndex, setDragIndex] = useState(null);
  const byId = useMemo(() => new Map(sections.map((section) => [section.id, section])), [sections]);

  if (arrangement.length === 0) return null;

  const scrollToBlock = (index) => {
    const el = document.getElementById(`song-block-${index}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="no-print flex flex-wrap items-center gap-2 py-1" role="navigation" aria-label="Mapa de estructura">
      {arrangement.map((id, index) => {
        const section = byId.get(id);
        if (!section) return null;
        const style = blockStyleFor(section.type);

        return (
          <button
            key={`${id}-${index}`}
            type="button"
            draggable
            title={`${section.label} — clic para ir, arrastra para mover`}
            onClick={() => scrollToBlock(index)}
            onDragStart={(event) => {
              setDragIndex(index);
              event.dataTransfer.effectAllowed = 'move';
            }}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              if (dragIndex !== null && dragIndex !== index) {
                const next = [...arrangement];
                const [moved] = next.splice(dragIndex, 1);
                next.splice(index, 0, moved);
                onReorder(next);
              }
              setDragIndex(null);
            }}
            onDragEnd={() => setDragIndex(null)}
            className={cn(
              'grid size-8 shrink-0 place-items-center rounded-full border-2 bg-card font-sans tabular-nums text-[11px] font-bold transition-colors',
              'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
              style.ring,
              dragIndex === index && 'opacity-40',
            )}
          >
            {section.code}
          </button>
        );
      })}

      <button
        type="button"
        onClick={onEdit}
        title="Editar estructura"
        aria-label="Editar estructura"
        className="inline-flex h-8 items-center gap-1 rounded-full border border-dashed border-border px-2.5 text-xs text-muted-foreground transition-colors hover:border-primary/60 hover:bg-accent hover:text-foreground"
      >
        <ListOrdered className="size-3.5" />
        Editar
      </button>
    </div>
  );
}

export function SongSheet({ song, shapes, prefs, songs, globalAppearance }) {
  const narrow = useMediaQuery('(max-width: 639px)');
  const defaultFontSize = narrow ? 0.9375 : 1;
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const isLight = mounted && resolvedTheme === 'light';

  const initialStructure = useMemo(() => resolveSongStructure(song), [song]);
  const [sections, setSections] = useState(() => initialStructure.sections);
  const [arrangement, setArrangement] = useState(() => initialStructure.arrangement);

  // Per-song appearance overrides (fallback to global defaults)
  const [songAppearance, setSongAppearance] = useState(() => parseSongAppearance(song.appearanceJson));
  const [, startAppearanceTransition] = useTransition();
  const appearance = useMemo(
    () => resolveAppearance(globalAppearance, songAppearance),
    [globalAppearance, songAppearance],
  );
  const activeLyricColor = isLight ? appearance.pdfLyricColor : appearance.screenLyricColor;
  const activeChordColor = isLight ? appearance.pdfChordColor : appearance.screenChordColor;

  // Persisted view preferences
  const [columns, setColumns] = useStoredChoice('songstage.columns', '1', COLUMN_CHOICES);
  const [viewMode, setViewMode] = useStoredChoice('songstage.viewMode', 'both', VIEW_CHOICES);
  const [chordMode, setChordMode] = useStoredChoice('songstage.chordMode', 'american', CHORD_MODE_CHOICES);
  const [showDetails, setShowDetails] = useState(true);
  const [compactView, setCompactView] = useState(false);

  const [transpose, setTranspose] = useState(song.transpose);
  const [fontSize, setFontSize] = useState(null);
  const [tempo, setTempo] = useState(song.bpm ?? DEFAULT_BPM);
  const [pattern, setPattern] = useState(() => parsePattern(song.metronome) ?? { ...PRESETS[DEFAULT_PRESET] });
  const [speed, setSpeed] = useState(() => initialSpeed(song.scrollSpeed));
  const [favourite, setFavourite] = useState(Boolean(song.favourite));
  const [mdNotes, setMdNotes] = useState(song.mdNotes ?? '');
  const [mdDraft, setMdDraft] = useState(song.mdNotes ?? '');
  const [mdOpen, setMdOpen] = useState(false);
  const [savingMd, startMdTransition] = useTransition();

  const [printOpen, setPrintOpen] = useState(false);
  const [printOptions, setPrintOptions] = useState(() => ({
    viewMode: 'both',
    chordMode: 'american',
    compact: false,
    includeMdNotes: true,
    chordSizePt: 10,
    lyricSizePt: 12,
    pdfFont: appearance.pdfFont,
    pdfLyricColor: appearance.pdfLyricColor,
    pdfChordColor: appearance.pdfChordColor,
  }));

  const [panel, setPanel] = useState(null);
  const [chord, setChord] = useState(null);
  const [stage, setStage] = useState(false);
  const scrollContainerRef = useRef(null);
  const [mobileAutoScroll, setMobileAutoScroll] = useState(false);

  // Smooth touch Auto-scroll loop for mobile (< md)
  useEffect(() => {
    if (!mobileAutoScroll) return undefined;
    let rafId = 0;
    let lastTs = performance.now();
    let carry = 0;

    const getScrollTarget = () => {
      const appScroll = document.querySelector('[data-app-scroll]');
      if (appScroll && appScroll.scrollHeight > appScroll.clientHeight + 2) return appScroll;
      const inner = scrollContainerRef.current;
      if (inner && inner.scrollHeight > inner.clientHeight + 2) return inner;
      return document.scrollingElement || document.documentElement;
    };

    const tick = (now) => {
      const dt = Math.min(100, now - lastTs) / 1000;
      lastTs = now;
      const pxPerSec = 14 + Number(speed || 10) * 4.5;
      carry += pxPerSec * dt;
      if (carry >= 1) {
        const step = Math.floor(carry);
        carry -= step;
        const target = getScrollTarget();
        if (target) {
          const maxScroll = target.scrollHeight - target.clientHeight;
          if (target.scrollTop >= maxScroll - 1) {
            setMobileAutoScroll(false);
            return;
          }
          target.scrollTop += step;
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [mobileAutoScroll, speed]);

  const { running, toggle: toggleMetronome, playhead } = useMetronome(pattern, tempo);

  const structureSnapshot = useMemo(() => ({ sections, arrangement }), [sections, arrangement]);
  const initialStructureSnapshot = useMemo(
    () => ({ sections: initialStructure.sections, arrangement: initialStructure.arrangement }),
    [initialStructure],
  );

  const saves = [
    useAutosave(transpose, (value) => saveTranspose(song.id, value), { initial: song.transpose }),
    useAutosave(tempo, (value) => saveBpm(song.id, value), { initial: song.bpm ?? DEFAULT_BPM }),
    useAutosave(pattern, (value) => saveMetronome(song.id, serialisePattern(value)), { serialise: serialisePattern }),
    useAutosave(speed, (value) => saveScrollSpeed(song.id, value), { initial: initialSpeed(song.scrollSpeed) }),
    useAutosave(structureSnapshot, (value) => saveStructure(song.id, value.sections, value.arrangement), {
      initial: initialStructureSnapshot,
      serialise: JSON.stringify,
    }),
  ];
  const failed = saves.some((save) => save.status === 'error');
  const retry = () => saves.filter((save) => save.status === 'error').forEach((save) => save.retry());

  const shift = useCallback(
    (delta) => setTranspose((current) => Math.min(TRANSPOSE_LIMIT, Math.max(-TRANSPOSE_LIMIT, current + delta))),
    [],
  );

  useEffect(() => {
    document.body.dataset.stage = String(stage);
    return () => {
      delete document.body.dataset.stage;
    };
  }, [stage]);

  const toggleStage = useCallback(async () => {
    if (stage) {
      setStage(false);
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
      return;
    }
    setStage(true);
    await document.documentElement.requestFullscreen?.().catch(() => {});
  }, [stage]);

  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement) setStage(false);
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const sectionById = useMemo(() => new Map(sections.map((section) => [section.id, section])), [sections]);
  const effectiveBody = useMemo(() => structureToBody(sections, arrangement), [sections, arrangement]);
  const currentKey = effectiveSongKey(song.songKey, transpose);
  const timeSignature = timeSignatureOf(pattern);

  const chords = useMemo(
    () => sheetChords(transposeSheet(tokenizeSheet(effectiveBody), transpose)),
    [effectiveBody, transpose],
  );

  const openChord = setChord;
  const openPanel = (name) => setPanel((current) => (current === name ? null : name));
  const panelProps = (name) => ({ open: panel === name, onOpenChange: (open) => setPanel(open ? name : null) });

  const twoCols = columns === '2';
  const showChords = viewMode === 'both' || viewMode === 'chords';
  const showLyrics = viewMode === 'both' || viewMode === 'lyrics';

  // Sections rendered on screen (compact ignores arrangement repeats)
  const displayedBlocks = useMemo(() => {
    if (compactView) return sections.map((section, idx) => ({ section, key: `compact-${section.id}-${idx}` }));
    return arrangement
      .map((id, idx) => {
        const section = sectionById.get(id);
        return section ? { section, key: `${id}-${idx}`, idx } : null;
      })
      .filter(Boolean);
  }, [compactView, sections, arrangement, sectionById]);

  const handleUpdateAppearance = useCallback(
    (patch) => {
      const next = { ...(songAppearance ?? {}), ...patch };
      setSongAppearance(next);
      startAppearanceTransition(() => {
        saveSongAppearance(song.id, next);
      });
    },
    [song.id, songAppearance],
  );

  const handleResetAppearance = useCallback(() => {
    setSongAppearance(null);
    startAppearanceTransition(() => {
      saveSongAppearance(song.id, null);
    });
  }, [song.id]);

  const handleUpdateRepeatCue = useCallback((sectionId, cue) => {
    setSections((current) =>
      current.map((sec) => (sec.id === sectionId ? { ...sec, repeatCue: cue } : sec)),
    );
  }, []);

  const handleExportPdf = async (chosenOpts) => {
    setPrintOptions(chosenOpts);
    // Persist PDF font/color overrides per song if different from global
    const pdfChanged =
      chosenOpts.pdfFont !== appearance.pdfFont ||
      chosenOpts.pdfLyricColor !== appearance.pdfLyricColor ||
      chosenOpts.pdfChordColor !== appearance.pdfChordColor;
    if (pdfChanged) {
      handleUpdateAppearance({
        pdfFont: chosenOpts.pdfFont,
        pdfLyricColor: chosenOpts.pdfLyricColor,
        pdfChordColor: chosenOpts.pdfChordColor,
      });
    }

    await exportSongPdf({
      song,
      sections,
      arrangement,
      transpose,
      currentKey,
      tempo,
      timeSignature,
      twoColumns: twoCols,
      mdNotes,
      options: chosenOpts,
      appearance,
    });
  };

  const handleSaveMdNotes = (event) => {
    event.preventDefault();
    startMdTransition(async () => {
      await saveMdNotes(song.id, mdDraft);
      setMdNotes(mdDraft.trim());
      setMdOpen(false);
    });
  };

  const handleToggleFavourite = () => {
    setFavourite((v) => !v);
    switchFavourite(song.id);
  };

  const sizeControl = (
    <TextSize fontSize={fontSize ?? defaultFontSize} defaultFontSize={defaultFontSize} onFontSize={setFontSize} />
  );

  const actionCapsule = (
    <div className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-black/[0.06] bg-white p-1 shadow-sm dark:border-border dark:bg-card">
      {/* Quick Key Selector Popover */}
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            title="Cambiar tonalidad"
            aria-label="Cambiar tonalidad"
            className="inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-lg px-2.5 font-sans tabular-nums text-sm font-bold text-chord transition-colors hover:bg-accent"
          >
            <span>{currentKey || (transpose === 0 ? '±0' : transpose > 0 ? `+${transpose}` : transpose)}</span>
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" sideOffset={8} className="w-fit rounded-2xl p-3">
          <p className="mb-2 text-center text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            Tonalidad
          </p>
          <Transpose
            songKey={song.songKey}
            transpose={transpose}
            limit={TRANSPOSE_LIMIT}
            onBy={shift}
            onReset={() => setTranspose(0)}
          />
        </PopoverContent>
      </Popover>

      <span aria-hidden className="h-5 w-px bg-border" />

      {/* Preferencias Popover */}
      <SongPreferences
        songId={song.id}
        songTitle={song.title}
        viewMode={viewMode}
        onViewMode={setViewMode}
        chordMode={chordMode}
        onChordMode={setChordMode}
        sizeControl={sizeControl}
        showDetails={showDetails}
        onShowDetails={setShowDetails}
        compactView={compactView}
        onCompactView={setCompactView}
        twoColumns={twoCols}
        onTwoColumns={(next) => setColumns(next ? '2' : '1')}
        isLight={isLight}
        appearance={appearance}
        onUpdateAppearance={handleUpdateAppearance}
        onResetAppearance={handleResetAppearance}
        onOpenMdNotes={() => {
          setMdDraft(mdNotes);
          setMdOpen(true);
        }}
        onOpenPrintPdf={() => {
          setPrintOptions((c) => ({
            ...c,
            viewMode,
            chordMode,
            compact: compactView,
            pdfFont: appearance.pdfFont,
            pdfLyricColor: appearance.pdfLyricColor,
            pdfChordColor: appearance.pdfChordColor,
          }));
          setPrintOpen(true);
        }}
      />

      <span aria-hidden className="h-5 w-px bg-border" />

      {/* Direct Edit Button */}
      <Link
        href={`/songs/${song.id}/edit`}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-foreground transition-colors hover:bg-accent"
      >
        <PencilLine className="size-3.5" />
        <span className="hidden sm:inline">Editar</span>
      </Link>
    </div>
  );

  return (
    <>
      {/* Dedicated Print / PDF layout */}
      <PrintSongSheet
        song={song}
        sections={sections}
        arrangement={arrangement}
        transpose={transpose}
        currentKey={currentKey}
        tempo={tempo}
        timeSignature={timeSignature}
        twoColumns={twoCols}
        mdNotes={mdNotes}
        options={printOptions}
        appearance={appearance}
      />

      {/* Interactive Screen Layout */}
      <div data-song-page className="no-print flex min-h-full flex-1 flex-col">
        {/* Main Song Content over gray floating canvas */}
        <div className="flex flex-1 flex-col">
          <div className={cn('mx-auto flex w-full flex-1 flex-col px-3.5 pt-2 pb-24 sm:px-6 md:pt-4', twoCols ? 'max-w-5xl' : 'max-w-4xl')}>
            {/* ═══ MOBILE CLEAN SONG VIEWER HEADER (< md) ═══ */}
            <div className="sticky top-0 z-30 -mx-3.5 mb-3 flex items-center justify-between gap-2 bg-[#F5F6F8]/95 px-3.5 py-2 backdrop-blur-md dark:bg-[#18191C]/95 md:hidden">
              {/* Left: Circular Back "<" + Auto-scroll "⇕" */}
              <div className="flex items-center gap-2">
                <Link
                  href="/"
                  aria-label="Volver a Canciones"
                  className="grid size-10 place-items-center rounded-full border border-[#E6E8EC] bg-white text-zinc-800 shadow-2xs active:scale-95 dark:border-zinc-800 dark:bg-[#111214] dark:text-white"
                >
                  <ChevronLeft className="size-5" />
                </Link>

                <button
                  type="button"
                  onClick={() => setMobileAutoScroll((v) => !v)}
                  aria-label={mobileAutoScroll ? 'Pausar auto-scroll' : 'Iniciar auto-scroll'}
                  className={cn(
                    'grid size-10 cursor-pointer place-items-center rounded-full border shadow-2xs transition-colors active:scale-95',
                    mobileAutoScroll
                      ? 'border-[#0066FF] bg-[#0066FF] text-white'
                      : 'border-[#E6E8EC] bg-white text-zinc-800 dark:border-zinc-800 dark:bg-[#111214] dark:text-white',
                  )}
                >
                  <ArrowUpDown className="size-4" />
                </button>
              </div>

              {/* Right: Single Dark Rounded Capsule with 4 Functional Actions */}
              <div className="inline-flex items-center gap-0.5 rounded-full bg-zinc-900/95 p-1 text-white shadow-sm dark:bg-zinc-800/95">
                {/* 1. Key / Transpose Popover */}
                <Popover>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      aria-label="Transponer tonalidad"
                      className="inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-full px-2 text-xs font-bold text-white transition-colors hover:bg-white/15"
                    >
                      {currentKey || (transpose === 0 ? '±0' : transpose > 0 ? `+${transpose}` : transpose)}
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="end" sideOffset={10} className="w-fit rounded-2xl p-3 shadow-xl">
                    <p className="mb-2 text-center text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Tonalidad
                    </p>
                    <Transpose
                      songKey={song.songKey}
                      transpose={transpose}
                      limit={TRANSPOSE_LIMIT}
                      onBy={shift}
                      onReset={() => setTranspose(0)}
                    />
                  </PopoverContent>
                </Popover>

                {/* 2. Metronome Toggle */}
                <button
                  type="button"
                  onClick={toggleMetronome}
                  aria-label={running ? 'Detener metrónomo' : 'Iniciar metrónomo'}
                  className={cn(
                    'grid size-8 cursor-pointer place-items-center rounded-full transition-colors',
                    running ? 'bg-[#0066FF] text-white animate-pulse' : 'text-white/90 hover:bg-white/15',
                  )}
                >
                  <Gauge className="size-4" />
                </button>

                {/* 3. Edit Song */}
                <Link
                  href={`/songs/${song.id}/edit`}
                  aria-label="Editar canción"
                  className="grid size-8 place-items-center rounded-full text-white/90 transition-colors hover:bg-white/15"
                >
                  <PencilLine className="size-4" />
                </Link>

                {/* 4. View Preferences (Font size, Chords, PDF) */}
                <div className="[&_button]:h-8 [&_button]:w-8 [&_button]:rounded-full [&_button]:px-0 [&_button]:text-white [&_button]:hover:bg-white/15 [&_button_span]:hidden">
                  <SongPreferences
                    songId={song.id}
                    songTitle={song.title}
                    viewMode={viewMode}
                    onViewMode={setViewMode}
                    chordMode={chordMode}
                    onChordMode={setChordMode}
                    sizeControl={sizeControl}
                    showDetails={showDetails}
                    onShowDetails={setShowDetails}
                    compactView={compactView}
                    onCompactView={setCompactView}
                    twoColumns={twoCols}
                    onTwoColumns={(next) => setColumns(next ? '2' : '1')}
                    isLight={isLight}
                    appearance={appearance}
                    onUpdateAppearance={handleUpdateAppearance}
                    onResetAppearance={handleResetAppearance}
                    onOpenMdNotes={() => {
                      setMdDraft(mdNotes);
                      setMdOpen(true);
                    }}
                    onOpenPrintPdf={() => {
                      setPrintOptions((c) => ({
                        ...c,
                        viewMode,
                        chordMode,
                        compact: compactView,
                        pdfFont: appearance.pdfFont,
                        pdfLyricColor: appearance.pdfLyricColor,
                        pdfChordColor: appearance.pdfChordColor,
                      }));
                      setPrintOpen(true);
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Mobile Song Title + Meta + Section Navigation Circles */}
            <div className="mb-3 space-y-2.5 md:hidden">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h1 className="text-xl leading-tight font-bold tracking-tight text-zinc-950 dark:text-white">
                    {song.title}
                  </h1>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground tabular-nums">
                    {artistOf(song)} • {tempo} BPM
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleToggleFavourite}
                  aria-label={favourite ? 'Quitar de favoritas' : 'Guardar en favoritas'}
                  className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border border-[#E6E8EC] bg-white active:scale-95 dark:border-zinc-800 dark:bg-[#111214]"
                >
                  <Heart className={cn('size-4', favourite ? 'fill-rose-500 text-rose-500' : 'text-zinc-400')} />
                </button>
              </div>

              {displayedBlocks.length > 0 ? (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {displayedBlocks.map(({ section, key, idx }, i) => {
                    const style = blockStyleFor(section);
                    return (
                      <button
                        key={`m-pill-${key}`}
                        type="button"
                        onClick={() => {
                          const target = document.getElementById(`song-block-${idx ?? i}`);
                          target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        style={{ backgroundColor: style.bg, color: style.text }}
                        className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-[11px] font-bold shadow-2xs active:scale-95 select-none"
                      >
                        {section.code}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>

            {/* Desktop Breadcrumb directly on the gray canvas (md+) */}
            <div className="hide-in-stage mb-3 hidden items-center justify-between gap-2 md:flex">
              <nav aria-label="Ruta" className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                <Link href="/" className="hover:text-foreground hover:underline">
                  Canciones
                </Link>
                <ChevronRight className="size-3.5 shrink-0 opacity-60" />
                <span className="truncate font-medium text-foreground">{song.title}</span>
              </nav>

              {!showDetails ? actionCapsule : null}
            </div>

            <article className="flex min-w-0 flex-1 flex-col space-y-4">
              {showDetails ? (
                <div className="hide-in-stage hidden space-y-3 md:block">
                  {/* Compact Header on gray canvas: Title/meta left, Floating white capsule + controls right */}
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-2">
                      <h1 className="text-2xl leading-tight font-bold tracking-tight sm:text-[1.75rem]">
                        {song.title}
                      </h1>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                          <Gauge className="size-4 shrink-0 text-muted-foreground/80" aria-hidden />
                          <b className="font-semibold text-foreground">{tempo}</b> BPM
                        </span>

                        <span className="inline-flex items-center gap-1.5 font-sans tabular-nums">
                          <Music className="size-4 shrink-0 text-muted-foreground/80" aria-hidden />
                          <b className="font-semibold text-foreground">{timeSignature}</b>
                        </span>

                        <span className="inline-flex items-center gap-1.5">
                          <User className="size-4 shrink-0 text-muted-foreground/80" aria-hidden />
                          <span className="truncate">{artistOf(song)}</span>
                        </span>

                        {song.capo ? (
                          <span>
                            Capo <b className="font-semibold text-foreground">{song.capo}</b>
                          </span>
                        ) : null}

                        {song.tags?.length > 0 ? <TagPills tags={song.tags} /> : null}
                      </div>
                    </div>

                    {/* Right-aligned controls aligned with title: Floating white capsule on top, Metronome + Heart below */}
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      {actionCapsule}

                      <div className="flex items-center gap-1.5">
                        {song.mediaUrl ? (
                          <Button asChild variant="outline" size="sm" className="h-9 gap-1.5 rounded-full bg-white text-xs shadow-xs dark:bg-card">
                            <a href={song.mediaUrl} target="_blank" rel="noopener noreferrer">
                              <Headphones className="size-3.5" />
                              Escuchar
                            </a>
                          </Button>
                        ) : null}

                        <MetronomeSettings
                          label={patternLabel(pattern)}
                          tempo={tempo}
                          onOpen={() => setPanel('metronome')}
                        />

                        <button
                          type="button"
                          onClick={handleToggleFavourite}
                          aria-label={favourite ? 'Quitar de favoritas' : 'Guardar en favoritas'}
                          className="grid size-10 place-items-center rounded-xl border border-black/[0.06] bg-white shadow-xs transition-colors hover:bg-accent dark:border-input dark:bg-card"
                        >
                          <Heart
                            className={cn(
                              'size-4',
                              favourite ? 'fill-rose-500 text-rose-500' : 'text-muted-foreground',
                            )}
                          />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* MD Notes Banner (when present) */}
                  {mdNotes ? (
                    <div className="flex items-start gap-2.5 rounded-xl border border-border bg-card/80 px-3.5 py-2.5 text-sm">
                      <StickyNote className="mt-0.5 size-4 shrink-0 text-brand" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                          Notas MD
                        </p>
                        <p className="mt-0.5 whitespace-pre-wrap text-foreground/90">{mdNotes}</p>
                      </div>
                    </div>
                  ) : null}

                  {/* Structure Pills */}
                  {!compactView ? (
                    <StructureMap
                      sections={sections}
                      arrangement={arrangement}
                      onReorder={setArrangement}
                      onEdit={() => setPanel('structure')}
                    />
                  ) : null}
                </div>
              ) : null}

              <VideoTutorial url={song.tutorialUrl} />

              <ChordsCard chords={chords} shapes={shapes} prefs={prefs} onOpen={openChord} />

              {/* Clean cards on mobile (no double border); floating white container on desktop (md+) */}
              <div
                ref={scrollContainerRef}
                className="flex-1 bg-transparent p-0 md:overflow-y-auto md:rounded-2xl md:border md:border-black/[0.04] md:bg-white md:p-6 md:shadow-xs dark:md:border-border dark:md:bg-card"
              >
                {displayedBlocks.length > 0 ? (
                  <div className={cn(twoCols ? 'md:columns-2 md:gap-5' : 'space-y-3')}>
                    {displayedBlocks.map(({ section, key, idx }, i) => {
                      const hasCue = Boolean(section.repeatCue?.label);
                      return (
                        <div key={key} className={cn('break-inside-avoid pt-4', hasCue && 'pb-2', twoCols && 'mb-2')}>
                          <section
                            id={`song-block-${idx ?? i}`}
                            className={cn(
                              'relative scroll-mt-24 rounded-xl border border-black/[0.07] bg-white px-4 pt-6 dark:border-border dark:bg-[#191b1c] sm:px-5',
                              hasCue ? 'pb-6 sm:pb-7' : 'pb-4 sm:pb-5',
                            )}
                          >
                            <div className="absolute -top-3.5 left-4 z-10">
                              <BlockBadge section={section} />
                            </div>
                            <SheetView
                              body={section.content}
                              transpose={transpose}
                              showChords={showChords}
                              showLyrics={showLyrics}
                              chordMode={chordMode}
                              currentKey={currentKey}
                              fontSize={fontSize}
                              fontFamily={appearance.screenFontCss}
                              chordColor={activeChordColor}
                              lyricColor={activeLyricColor}
                              onChord={openChord}
                            />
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
                ) : (
                  <SheetView
                    body={song.body}
                    transpose={transpose}
                    showChords={showChords}
                    showLyrics={showLyrics}
                    chordMode={chordMode}
                    currentKey={currentKey}
                    fontSize={fontSize}
                    fontFamily={appearance.screenFontCss}
                    chordColor={activeChordColor}
                    lyricColor={activeLyricColor}
                    onChord={openChord}
                  />
                )}
              </div>
            </article>
          </div>
        </div>

        {/* Mobile Floating Auto-scroll Mini Speed Bar (< md, visible when active) */}
        {mobileAutoScroll ? (
          <div className="fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-zinc-900/95 px-2.5 py-1.5 text-white shadow-xl backdrop-blur-md md:hidden">
            <button
              type="button"
              onClick={() => setSpeed((s) => Math.max(1, Number(s) - 1))}
              aria-label="Más lento"
              className="grid size-8 cursor-pointer place-items-center rounded-full hover:bg-white/15 active:scale-95"
            >
              <Minus className="size-4" />
            </button>
            <span className="min-w-10 text-center text-xs font-semibold tabular-nums">{speed}x</span>
            <button
              type="button"
              onClick={() => setSpeed((s) => Math.min(20, Number(s) + 1))}
              aria-label="Más rápido"
              className="grid size-8 cursor-pointer place-items-center rounded-full hover:bg-white/15 active:scale-95"
            >
              <Plus className="size-4" />
            </button>
            <span className="mx-0.5 h-4 w-px bg-white/20" />
            <button
              type="button"
              onClick={() => setMobileAutoScroll(false)}
              aria-label="Pausar auto-scroll"
              className="grid size-8 cursor-pointer place-items-center rounded-full bg-[#0066FF] text-white active:scale-95"
            >
              <Pause className="size-3.5 fill-current" />
            </button>
          </div>
        ) : null}

        {/* Floating Bottom Play Capsule (Desktop md+) */}
        <SaveNotice failed={failed} onRetry={retry} className="fixed right-4 bottom-20 left-4 z-40 mx-auto max-w-md" />
        <div className="hidden md:block">
          <PlayMode
            speed={speed}
            onSpeed={setSpeed}
            onPanel={openPanel}
            onTransposeBy={shift}
            scrollRef={scrollContainerRef}
            stage={stage}
            onToggleStage={toggleStage}
            metronomeRunning={running}
            metronomeSilent={isSilent(pattern)}
            onToggleMetronome={toggleMetronome}
          />
        </div>

        {/* Drawers & Modals */}
        <SongsDrawer {...panelProps('songs')} songs={songs} currentId={song.id} />
        <ChordDialog chord={chord} onClose={() => setChord(null)} shapes={shapes} songId={song.id} prefs={prefs} />
        <StructureEditor
          {...panelProps('structure')}
          sections={sections}
          arrangement={arrangement}
          onChange={setArrangement}
          onUpdateRepeatCue={handleUpdateRepeatCue}
        />
        <MetronomeDrawer
          {...panelProps('metronome')}
          bpm={tempo}
          onBpm={setTempo}
          pattern={pattern}
          onPattern={setPattern}
          running={running}
          playhead={playhead}
          onToggle={toggleMetronome}
        />

        {/* Print Options Modal */}
        <PrintOptionsDialog
          open={printOpen}
          onOpenChange={setPrintOpen}
          initialOptions={printOptions}
          globalAppearance={appearance.global}
          hasMdNotes={Boolean(mdNotes)}
          onExport={handleExportPdf}
        />

        {/* MD Notes Modal */}
        <ResponsiveDialog
          open={mdOpen}
          onOpenChange={setMdOpen}
          title="Editar notas MD"
          description="Indicaciones del director musical (dinámica, entradas, cortes, modulación…)."
          className="sm:max-w-md"
        >
          <form onSubmit={handleSaveMdNotes} className="space-y-4 pt-2">
            <textarea
              value={mdDraft}
              onChange={(event) => setMdDraft(event.target.value)}
              rows={5}
              autoFocus
              placeholder="Ej. Intro solo piano y pad. Entra batería en Coro 1. Subir 1 tono en último Coro…"
              className="w-full resize-y rounded-xl border border-input bg-card p-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" className="h-10 rounded-xl" onClick={() => setMdOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" className="h-10 rounded-xl" disabled={savingMd}>
                {savingMd ? 'Guardando…' : 'Guardar notas'}
              </Button>
            </div>
          </form>
        </ResponsiveDialog>
      </div>
    </>
  );
}
