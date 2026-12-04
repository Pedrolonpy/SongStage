'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Fuse from 'fuse.js';
import {
  ArrowDownAZ,
  ArrowUpZA,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  Ellipsis,
  FileCode2,
  FileText,
  Folder,
  FolderInput,
  FolderPlus,
  Heart,
  Library,
  Music2,
  PanelLeft,
  PencilLine,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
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
} from '@/components/ui/alert-dialog';
import { ResponsiveDialog } from '@/components/ui/responsive-dialog';
import { TagPill } from '@/components/tag-pills';
import {
  AdvancedFilterDialog,
  DEFAULT_FILTERS,
  activeFilterCount,
  matchesAdvancedFilters,
} from '@/components/advanced-filter-dialog';
import { ImportFilesDialog } from '@/components/chordpro-import-button';
import {
  createFolderAction,
  deleteFolderAction,
  moveSongToFolderAction,
  removeSongFromList,
} from '@/app/songs/actions';
import { switchFavourite } from '@/app/songs/[id]/actions';
import { artistOf } from '@/lib/display';
import { useHydrated, useStoredChoice } from '@/lib/hooks';
import { cn } from '@/lib/utils';

const FUSE_OPTIONS = {
  keys: [
    { name: 'title', weight: 4 },
    { name: 'artist', weight: 2 },
    { name: 'body', weight: 1.5 },
    { name: 'tags', weight: 1 },
    { name: 'songKey', weight: 1 },
  ],
  threshold: 0.35,
  ignoreLocation: true,
};

const byTitle = (a, b) => a.title.localeCompare(b.title, 'es', { sensitivity: 'base' });

const SORTS = {
  title: { label: 'Título', compare: byTitle },
  artist: {
    label: 'Artista',
    compare: (a, b) => artistOf(a).localeCompare(artistOf(b), 'es', { sensitivity: 'base' }) || byTitle(a, b),
  },
  key: {
    label: 'Tonalidad',
    compare: (a, b) => (a.songKey || 'zzz').localeCompare(b.songKey || 'zzz', 'es', { sensitivity: 'base' }) || byTitle(a, b),
  },
  tempo: {
    label: 'Tempo',
    compare: (a, b) => (a.bpm ?? 9999) - (b.bpm ?? 9999) || byTitle(a, b),
  },
  recent: {
    label: 'Último uso',
    compare: (a, b) => (b.viewedAt ?? 0) - (a.viewedAt ?? 0) || byTitle(a, b),
  },
  added: {
    label: 'Fecha de incorporación',
    compare: (a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0) || byTitle(a, b),
  },
};
const SORT_KEYS = Object.keys(SORTS);
const DIR_CHOICES = ['asc', 'desc'];

const DAY = 24 * 60 * 60 * 1000;

function formatLastUsed(timestamp) {
  if (!timestamp) return 'Nunca tocada';
  const startOfToday = new Date().setHours(0, 0, 0, 0);
  const days = Math.ceil((startOfToday - timestamp) / DAY);
  if (days <= 0) return 'Hoy';
  if (days === 1) return 'Ayer';
  if (days < 7) return `Hace ${days} días`;
  const date = new Date(timestamp);
  const thisYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString('es', { day: 'numeric', month: 'short', ...(thisYear ? {} : { year: 'numeric' }) });
}

export function SongList({ songs, folders = [] }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [pending, startTransition] = useTransition();

  // Sidebar view: 'all' | 'favourites' | { folderId: number }
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [view, setView] = useState('all');
  const [showAllFolders, setShowAllFolders] = useState(false);

  // Search, sort, advanced filters
  const [query, setQuery] = useState('');
  const [sort, setSort] = useStoredChoice('songstage.sort', 'title', SORT_KEYS);
  const [dir, setDir] = useStoredChoice('songstage.sortDir', 'asc', DIR_CHOICES);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);

  // Modals
  const [importModal, setImportModal] = useState({ open: false, mode: 'chordpro' });
  const [mobileShowSheet, setMobileShowSheet] = useState(false);
  const [mobileAddOpen, setMobileAddOpen] = useState(false);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [folderError, setFolderError] = useState(null);
  const [deletingSong, setDeletingSong] = useState(null);

  const fuse = useMemo(() => new Fuse(songs, FUSE_OPTIONS), [songs]);

  const artists = useMemo(() => {
    const set = new Set();
    for (const song of songs) set.add(artistOf(song));
    return [...set].sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }));
  }, [songs]);

  const allTags = useMemo(() => {
    const set = new Set();
    for (const song of songs) for (const tag of song.tags ?? []) set.add(tag);
    return [...set].sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }));
  }, [songs]);

  const favouritesCount = useMemo(() => songs.filter((s) => s.favourite).length, [songs]);

  const activeFolderId = typeof view === 'object' ? view.folderId : null;
  const activeFolder = activeFolderId ? folders.find((f) => f.id === activeFolderId) ?? null : null;

  const viewTitle =
    view === 'favourites'
      ? 'Canciones guardadas'
      : activeFolder
        ? activeFolder.name
        : 'Todas las canciones';

  // Filter by sidebar view first
  const scopedSongs = useMemo(() => {
    if (view === 'favourites') return songs.filter((s) => s.favourite);
    if (activeFolderId) return songs.filter((s) => (s.folderIds ?? []).includes(activeFolderId));
    return songs;
  }, [songs, view, activeFolderId]);

  const searching = query.trim() !== '';
  const filterCount = activeFilterCount(filters);

  const results = useMemo(() => {
    let list = searching
      ? fuse.search(query).map((hit) => hit.item).filter((song) => scopedSongs.some((s) => s.id === song.id))
      : [...scopedSongs];

    if (filterCount > 0) {
      list = list.filter((song) => matchesAdvancedFilters(song, filters));
    }

    if (!searching) {
      list.sort(SORTS[sort].compare);
      if (dir === 'desc') list.reverse();
    }

    return list;
  }, [searching, fuse, query, scopedSongs, filterCount, filters, sort, dir]);

  const previewFilterCount = (candidateFilters) =>
    scopedSongs.filter((song) => matchesAdvancedFilters(song, candidateFilters)).length;

  const handleCreateFolder = (event) => {
    event.preventDefault();
    setFolderError(null);
    startTransition(async () => {
      const res = await createFolderAction(newFolderName);
      if (res?.error) {
        setFolderError(res.error);
        return;
      }
      setNewFolderName('');
      setNewFolderOpen(false);
      router.refresh();
    });
  };

  const handleDeleteFolder = (folderId) => {
    startTransition(async () => {
      await deleteFolderAction(folderId);
      if (activeFolderId === folderId) setView('all');
      router.refresh();
    });
  };

  const handleMoveToFolder = (songId, folderId) => {
    startTransition(async () => {
      await moveSongToFolderAction(songId, folderId);
      router.refresh();
    });
  };

  const handleToggleFav = (songId) => {
    startTransition(async () => {
      await switchFavourite(songId);
      router.refresh();
    });
  };

  const handleDeleteSong = () => {
    if (!deletingSong) return;
    const id = deletingSong.id;
    setDeletingSong(null);
    startTransition(async () => {
      await removeSongFromList(id);
      router.refresh();
    });
  };

  const visibleFolders = showAllFolders ? folders : folders.slice(0, 6);

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden bg-[#F5F6F8] dark:bg-[#18191C] md:bg-white md:dark:bg-[#111214]">
      {/* Layer 1: Secondary Collapsible White Sidebar (224px, NO border-r) */}
      {sidebarOpen ? (
        <aside className="hidden w-[224px] shrink-0 flex-col overflow-y-auto bg-white p-3 dark:bg-[#111214] lg:flex">
          <div className="space-y-6">
            <div className="space-y-1">
              <p className="px-2.5 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Biblioteca
              </p>
              <button
                type="button"
                onClick={() => setView('all')}
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors',
                  view === 'all'
                    ? 'bg-primary/15 text-primary ring-1 ring-primary/30'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                <Library className="size-4 shrink-0" />
                <span className="flex-1 truncate text-left">Todas las canciones</span>
                <span className="rounded-full bg-secondary px-2 py-0.5 font-sans tabular-nums text-xs tabular-nums text-foreground">
                  {songs.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setView('favourites')}
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors',
                  view === 'favourites'
                    ? 'bg-primary/15 text-primary ring-1 ring-primary/30'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                <Heart className={cn('size-4 shrink-0', view === 'favourites' && 'fill-current')} />
                <span className="flex-1 truncate text-left">Canciones guardadas</span>
                <span className="rounded-full bg-secondary px-2 py-0.5 font-sans tabular-nums text-xs tabular-nums text-foreground">
                  {favouritesCount}
                </span>
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between px-2.5">
                <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Carpetas
                </p>
                {folders.length > 6 ? (
                  <button
                    type="button"
                    onClick={() => setShowAllFolders((v) => !v)}
                    className="inline-flex items-center gap-0.5 text-xs text-primary hover:underline"
                  >
                    {showAllFolders ? 'Ver menos' : 'Ver todo'}
                    <ChevronRight className="size-3" />
                  </button>
                ) : null}
              </div>

              <div className="space-y-0.5">
                {visibleFolders.map((folder) => {
                  const active = activeFolderId === folder.id;
                  return (
                    <div key={folder.id} className="group flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setView({ folderId: folder.id })}
                        className={cn(
                          'flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors',
                          active
                            ? 'bg-primary/15 text-primary ring-1 ring-primary/30'
                            : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                        )}
                      >
                        <Folder className="size-4 shrink-0 text-blue-500" />
                        <span className="flex-1 truncate text-left">{folder.name}</span>
                        <span className="font-sans tabular-nums text-xs tabular-nums opacity-70">{folder.songCount}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteFolder(folder.id)}
                        title={`Eliminar carpeta ${folder.name}`}
                        aria-label={`Eliminar carpeta ${folder.name}`}
                        className="grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setNewFolderOpen(true)}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <FolderPlus className="size-4 shrink-0 text-primary" />
                  <span>Nueva carpeta</span>
                </button>
              </div>
            </div>
          </div>
        </aside>
      ) : null}

      {/* Layer 2: Rounded Gray Main Canvas */}
      <div
        className={cn(
          'flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#F5F6F8] dark:bg-[#18191C] md:m-2.5 md:rounded-[22px]',
          sidebarOpen && 'lg:ml-0',
        )}
      >
        <div className="hidden h-12 shrink-0 items-center gap-2 border-b border-black/[0.04] px-5 dark:border-white/[0.06] md:flex">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            title={sidebarOpen ? 'Ocultar panel lateral' : 'Mostrar panel lateral'}
            aria-label={sidebarOpen ? 'Ocultar panel lateral' : 'Mostrar panel lateral'}
            className="hidden size-8 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-black/[0.05] hover:text-foreground lg:grid dark:hover:bg-white/[0.06]"
          >
            <PanelLeft className="size-4" />
          </button>
          <nav aria-label="Ruta" className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <button type="button" onClick={() => setView('all')} className="cursor-pointer hover:text-foreground hover:underline">
              Canciones
            </button>
            <ChevronRight className="size-3.5 opacity-60" />
            <span className="font-medium text-foreground">{viewTitle}</span>
          </nav>
        </div>

        {/* ═══ MOBILE CANCIONES VIEW (< md) ═══ */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-4 pt-5 md:hidden">
          {/* Mobile Header: "47 Canciones ▾" + Circular "+" */}
          <div className="mb-3 flex shrink-0 items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setMobileShowSheet(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 text-2xl font-bold tracking-tight text-zinc-950 dark:text-white select-none"
            >
              <span className="truncate">
                {activeFolder ? activeFolder.name : view === 'favourites' ? 'Guardados' : `${results.length} Canciones`}
              </span>
              <ChevronDown className="size-5 shrink-0 text-zinc-500" />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMobileAddOpen((v) => !v)}
                aria-label="Añadir o importar canciones"
                className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border border-[#E6E8EC] bg-white text-zinc-800 shadow-2xs active:scale-95 dark:border-zinc-800 dark:bg-[#111214] dark:text-white"
              >
                <Plus className="size-5" />
              </button>

              {mobileAddOpen ? (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setMobileAddOpen(false)}
                  />
                  <div className="absolute top-12 right-0 z-50 w-56 overflow-hidden rounded-2xl border border-[#E6E8EC] bg-white p-1.5 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
                    <Link
                      href="/songs/new"
                      onClick={() => setMobileAddOpen(false)}
                      className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-foreground active:bg-zinc-100 dark:active:bg-zinc-800"
                    >
                      <Plus className="size-4 text-[#0066FF]" />
                      Añadir canción
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileAddOpen(false);
                        setImportModal({ open: true, mode: 'chordpro' });
                      }}
                      className="flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-foreground active:bg-zinc-100 dark:active:bg-zinc-800"
                    >
                      <FileCode2 className="size-4 text-sky-500" />
                      Importar canciones
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          </div>

          {/* Mobile Search Pill with inline filter icon */}
          <div className="mb-3 flex shrink-0 items-center gap-2 rounded-full border border-[#E6E8EC] bg-white px-3.5 py-2 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-zinc-800 dark:bg-[#111214]">
            <Search className="size-4 shrink-0 text-zinc-400" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por título o letra"
              aria-label="Buscar por título o letra"
              className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-zinc-400"
            />
            <button
              type="button"
              onClick={() => setFilterOpen(true)}
              aria-label="Filtros"
              className={cn(
                'grid size-7 shrink-0 cursor-pointer place-items-center rounded-full transition-colors',
                filterCount > 0 ? 'bg-[#EBF3FF] text-[#0066FF]' : 'text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800',
              )}
            >
              <SlidersHorizontal className="size-3.5" />
            </button>
          </div>

          {/* Mobile Song Cards List */}
          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pb-24">
            {results.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#E6E8EC] bg-white px-5 py-12 text-center dark:border-zinc-800 dark:bg-[#111214]">
                <Music2 className="size-7 text-zinc-400" />
                <p className="text-sm font-semibold">
                  {searching || filterCount > 0 ? 'No se encontraron canciones' : 'Todavía no hay canciones aquí'}
                </p>
              </div>
            ) : (
              results.map((song) => (
                <div
                  key={`m-${song.id}`}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] ring-1 ring-black/[0.03] dark:bg-[#111214] dark:ring-zinc-800"
                >
                  <Link href={`/songs/${song.id}`} className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-zinc-950 dark:text-white">{song.title}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="truncate text-xs text-muted-foreground">{artistOf(song)}</span>
                      {song.songKey ? (
                        <span className="shrink-0 rounded-full bg-[#F3F4F6] px-2 py-0.2 text-[10.5px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                          {song.songKey}
                        </span>
                      ) : null}
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleToggleFav(song.id)}
                    aria-label={song.favourite ? 'Quitar de guardados' : 'Guardar canción'}
                    className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-zinc-400 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    <Heart
                      className={cn(
                        'size-4',
                        song.favourite ? 'fill-rose-500 text-rose-500' : 'text-zinc-400',
                      )}
                    />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* ═══ DESKTOP CANCIONES VIEW (md+) ═══ */}
        <section
          aria-label="Biblioteca de canciones"
          className="hidden min-h-0 min-w-0 flex-1 flex-col overflow-hidden px-6 pt-5 pb-5 md:flex"
        >
        {/* Fixed Page Header: Title + Counter + Split Blue Button */}
        <div className="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">{viewTitle}</h1>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-muted-foreground ring-1 ring-[#E6E8EC] tabular-nums dark:bg-[#111214] dark:ring-zinc-800">
              {results.length}
            </span>
          </div>

          {/* Split blue button: + Nueva canción | ⌄ */}
          <div className="inline-flex h-10 items-center overflow-hidden rounded-xl bg-[#0066FF] text-white transition-transform active:scale-[0.98]">
            <Link
              href="/songs/new"
              className="inline-flex h-full cursor-pointer items-center gap-1.5 px-3.5 text-xs font-medium transition-colors hover:bg-[#0055D6] select-none"
            >
              <Plus className="size-4" />
              <span>Nueva canción</span>
            </Link>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Más opciones para añadir o importar"
                  className="grid h-full w-9 cursor-pointer place-items-center border-l border-white/20 transition-colors hover:bg-[#0055D6] select-none"
                >
                  <ChevronDown className="size-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 rounded-2xl border border-[#E6E8EC] bg-white p-1.5 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
                <DropdownMenuItem asChild className="min-h-9 cursor-pointer gap-2 rounded-xl">
                  <Link href="/songs/new">
                    <Plus className="size-4" />
                    Añadir canción
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuLabel className="text-[11px] tracking-wider text-muted-foreground uppercase">
                  Importar desde
                </DropdownMenuLabel>
                <DropdownMenuItem
                  className="min-h-9 cursor-pointer gap-2 rounded-xl"
                  onSelect={() => setImportModal({ open: true, mode: 'pdf' })}
                >
                  <FileText className="size-4 text-rose-400" />
                  PDF
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="min-h-9 cursor-pointer gap-2 rounded-xl"
                  onSelect={() => setImportModal({ open: true, mode: 'chordpro' })}
                >
                  <FileCode2 className="size-4 text-sky-400" />
                  Archivos ChordPro
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="min-h-9 cursor-pointer gap-2 rounded-xl"
                  onSelect={() => setImportModal({ open: true, mode: 'onsong' })}
                >
                  <Music2 className="size-4 text-amber-400" />
                  OnSong
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Layer 3 White Card: Fixed Toolbar + Fixed Column Headers + Internal Scroll Rows */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-[#E6E8EC] bg-white dark:border-zinc-800 dark:bg-[#111214]">
          {/* Fixed Toolbar inside white card */}
          <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-[#E6E8EC] p-3 dark:border-zinc-800">
            {/* Search */}
            <label className="flex h-9 min-w-52 flex-1 items-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#F3F4F6]/60 px-3 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#0066FF]/30 dark:border-zinc-800 dark:bg-zinc-900">
              <Search className="size-3.5 shrink-0 text-muted-foreground" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar por título o letra"
                aria-label="Buscar por título o letra"
                className="h-full min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground"
              />
            </label>

            {/* Filtros button */}
            <Button
              type="button"
              variant={filterCount > 0 ? 'secondary' : 'outline'}
              className={cn(
                'h-9 cursor-pointer gap-2 rounded-xl border-[#E5E7EB] bg-white px-3 text-xs font-medium text-[#1F2937] hover:bg-[#EAECEF] select-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200',
                filterCount > 0 && 'border-[#0066FF]/40 bg-[#EBF3FF] text-[#0066FF]',
              )}
              onClick={() => setFilterOpen(true)}
            >
              <SlidersHorizontal className="size-3.5" />
              <span>Filtros</span>
              {filterCount > 0 ? (
                <span className="grid size-4 place-items-center rounded-full bg-[#0066FF] text-[10px] font-bold text-white">
                  {filterCount}
                </span>
              ) : null}
            </Button>

            {/* Sort dropdown + A-Z / Z-A toggle */}
            <div className="flex items-center overflow-hidden rounded-xl border border-[#E5E7EB] bg-white dark:border-zinc-800 dark:bg-zinc-900">
              <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-10 items-center gap-1.5 px-3 text-sm font-medium hover:bg-accent"
                >
                  <span>{SORTS[sort].label}</span>
                  <ChevronDown className="size-3.5 text-muted-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 rounded-xl">
                <DropdownMenuLabel>Ordenar por</DropdownMenuLabel>
                {SORT_KEYS.map((key) => (
                  <DropdownMenuItem key={key} onSelect={() => setSort(key)} className="min-h-10 gap-2">
                    <Check className={cn('size-4 text-primary', sort === key ? 'opacity-100' : 'opacity-0')} />
                    {SORTS[key].label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <button
              type="button"
              onClick={() => setDir(dir === 'asc' ? 'desc' : 'asc')}
              title={dir === 'asc' ? 'Orden ascendente (A–Z)' : 'Orden descendente (Z–A)'}
              aria-label={dir === 'asc' ? 'Cambiar a orden descendente' : 'Cambiar a orden ascendente'}
              className="inline-flex h-10 items-center gap-1 border-l border-input px-2.5 text-xs font-semibold text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              {dir === 'asc' ? <ArrowDownAZ className="size-4" /> : <ArrowUpZA className="size-4" />}
              <span className="hidden sm:inline">{dir === 'asc' ? 'A–Z' : 'Z–A'}</span>
            </button>
          </div>
          </div>

          {/* Scrollable Table or Empty State (ONLY songs scroll!) */}
          <div data-app-scroll className="min-h-0 flex-1 overflow-y-auto">
            {results.length === 0 ? (
              <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
                <span className="grid size-12 place-items-center rounded-xl bg-[#F3F4F6] text-[#0066FF] dark:bg-zinc-800">
                  <Music2 className="size-6" />
                </span>
                <div className="space-y-1">
                  <p className="font-semibold">
                    {searching || filterCount > 0 ? 'No se encontraron canciones' : 'Todavía no hay canciones aquí'}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {searching || filterCount > 0
                      ? 'Prueba ajustando tu búsqueda o limpiando los filtros.'
                      : 'Crea una nueva canción o importa tus archivos ChordPro.'}
                  </p>
                </div>
                {filterCount > 0 ? (
                  <Button type="button" variant="outline" className="h-9 rounded-xl px-4 text-xs" onClick={() => setFilters(DEFAULT_FILTERS)}>
                    Limpiar filtros
                  </Button>
                ) : (
                  <div className="flex flex-wrap justify-center gap-2 pt-1">
                    <Button asChild className="h-9 rounded-xl bg-[#0066FF] px-4 text-xs font-medium text-white hover:bg-[#0055D6]">
                      <Link href="/songs/new">
                        <Plus className="size-4" />
                        Nueva canción
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-9 rounded-xl px-4 text-xs"
                      onClick={() => setImportModal({ open: true, mode: 'chordpro' })}
                    >
                      Importar ChordPro
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <table className="w-full border-collapse text-left text-sm">
                <thead className="sticky top-0 z-10 bg-white dark:bg-[#111214]">
                  <tr className="border-b border-[#E6E8EC] text-[11px] font-semibold tracking-wider text-muted-foreground uppercase dark:border-zinc-800">
                    <th className="py-3 pr-3 pl-4">Título</th>
                    <th className="hidden py-3 px-3 sm:table-cell">Artista</th>
                    <th className="py-3 px-3 text-center">Tonalidad</th>
                    <th className="hidden py-3 px-3 text-right md:table-cell">Tempo</th>
                    <th className="hidden py-3 px-3 text-right lg:table-cell">Último uso</th>
                    <th className="py-3 pr-3 pl-2 text-right">
                      <span className="sr-only">Acciones</span>
                    </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {results.map((song) => (
                  <tr key={song.id} className="group transition-colors hover:bg-accent/50">
                    <td className="py-3 pr-3 pl-4">
                      <Link href={`/songs/${song.id}`} className="block min-w-0">
                        <span className="block truncate font-semibold text-foreground group-hover:text-primary">
                          {song.title}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground sm:hidden">
                          {artistOf(song)}
                        </span>
                        {song.tags?.length > 0 ? (
                          <span className="mt-1 flex flex-wrap gap-1">
                            {song.tags.slice(0, 3).map((tag) => (
                              <TagPill key={tag} name={tag} className="text-[11px]" />
                            ))}
                          </span>
                        ) : null}
                      </Link>
                    </td>

                    <td className="hidden max-w-48 truncate py-3 px-3 text-muted-foreground sm:table-cell">
                      {artistOf(song)}
                    </td>

                    <td className="py-3 px-3 text-center">
                      {song.songKey ? (
                        <span className="inline-grid size-8 place-items-center rounded-full bg-secondary font-sans tabular-nums text-xs font-bold text-chord">
                          {song.songKey}
                        </span>
                      ) : (
                        <span className="text-muted-foreground/50">—</span>
                      )}
                    </td>

                    <td className="hidden py-3 px-3 text-right font-sans tabular-nums text-xs text-muted-foreground tabular-nums md:table-cell">
                      {song.bpm ? `${song.bpm} BPM` : '—'}
                    </td>

                    <td className="hidden py-3 px-3 text-right text-xs text-muted-foreground lg:table-cell">
                      {hydrated ? formatLastUsed(song.viewedAt) : '—'}
                    </td>

                    <td className="py-3 pr-3 pl-2 text-right">
                      <div className="inline-flex items-center justify-end gap-0.5">
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => handleToggleFav(song.id)}
                          aria-label={song.favourite ? 'Quitar de favoritas' : 'Agregar a favoritas'}
                          className="grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                        >
                          <Heart
                            className={cn(
                              'size-4',
                              song.favourite ? 'fill-rose-500 text-rose-500' : 'text-muted-foreground',
                            )}
                          />
                        </button>

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              type="button"
                              aria-label={`Opciones de ${song.title}`}
                              className="grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                            >
                              <Ellipsis className="size-4" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-52 rounded-xl">
                            <DropdownMenuItem asChild className="min-h-9 gap-2">
                              <Link href={`/songs/${song.id}/edit`}>
                                <PencilLine className="size-4" />
                                Editar
                              </Link>
                            </DropdownMenuItem>

                            <DropdownMenuSub>
                              <DropdownMenuSubTrigger className="min-h-9 gap-2">
                                <FolderInput className="size-4" />
                                Mover a carpeta
                              </DropdownMenuSubTrigger>
                              <DropdownMenuSubContent className="w-48 rounded-xl">
                                <DropdownMenuItem
                                  onSelect={() => handleMoveToFolder(song.id, null)}
                                  className="min-h-9 gap-2"
                                >
                                  <Check
                                    className={cn(
                                      'size-3.5 text-primary',
                                      (song.folderIds ?? []).length === 0 ? 'opacity-100' : 'opacity-0',
                                    )}
                                  />
                                  Sin carpeta
                                </DropdownMenuItem>
                                {folders.length > 0 ? <DropdownMenuSeparator /> : null}
                                {folders.map((folder) => {
                                  const inFolder = (song.folderIds ?? []).includes(folder.id);
                                  return (
                                    <DropdownMenuItem
                                      key={folder.id}
                                      onSelect={() => handleMoveToFolder(song.id, folder.id)}
                                      className="min-h-9 gap-2"
                                    >
                                      <Check
                                        className={cn(
                                          'size-3.5 text-primary',
                                          inFolder ? 'opacity-100' : 'opacity-0',
                                        )}
                                      />
                                      <Folder className="size-3.5 text-blue-500" />
                                      <span className="truncate">{folder.name}</span>
                                    </DropdownMenuItem>
                                  );
                                })}
                              </DropdownMenuSubContent>
                            </DropdownMenuSub>

                            <DropdownMenuSeparator />

                            <DropdownMenuItem asChild className="min-h-9 gap-2">
                              <Link href={`/songs/${song.id}`}>
                                <FileText className="size-4" />
                                Exportar PDF
                              </Link>
                            </DropdownMenuItem>

                            <DropdownMenuItem asChild className="min-h-9 gap-2">
                              <a href={`/songs/${song.id}/export/chordpro`}>
                                <Download className="size-4" />
                                Exportar ChordPro
                              </a>
                            </DropdownMenuItem>

                            <DropdownMenuSeparator />

                            <DropdownMenuItem
                              variant="destructive"
                              className="min-h-9 gap-2"
                              onSelect={() => setDeletingSong(song)}
                            >
                              <Trash2 className="size-4" />
                              Eliminar
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          </div>
        </div>
      </section>
      </div>

      {/* Mobile Bottom Sheet: "Mostrar" (Folders & Views) */}
      {mobileShowSheet ? (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/45 backdrop-blur-[1px] md:hidden"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileShowSheet(false);
          }}
        >
          <div className="w-full max-h-[78vh] overflow-y-auto rounded-t-3xl bg-white p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl dark:bg-[#111214]">
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
            <h3 className="mb-3 text-base font-bold text-zinc-950 dark:text-white">Mostrar</h3>

            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  setView('all');
                  setMobileShowSheet(false);
                }}
                className="flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-foreground hover:bg-[#F5F6F8] dark:hover:bg-zinc-900"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Library className="size-4 text-[#0066FF]" />
                  Todas las canciones
                </span>
                <span className="flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
                  {songs.length}
                  {view === 'all' ? <Check className="size-4 text-[#0066FF]" /> : null}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setView('favourites');
                  setMobileShowSheet(false);
                }}
                className="flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-foreground hover:bg-[#F5F6F8] dark:hover:bg-zinc-900"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Heart className="size-4 text-rose-500" />
                  Guardados
                </span>
                <span className="flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
                  {favouritesCount}
                  {view === 'favourites' ? <Check className="size-4 text-[#0066FF]" /> : null}
                </span>
              </button>
            </div>

            <div className="mt-4 border-t border-[#E6E8EC] pt-3 dark:border-zinc-800">
              <p className="mb-2 px-3 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Carpetas
              </p>
              <div className="space-y-1">
                {folders.map((folder) => {
                  const active = activeFolderId === folder.id;
                  return (
                    <button
                      key={folder.id}
                      type="button"
                      onClick={() => {
                        setView({ folderId: folder.id });
                        setMobileShowSheet(false);
                      }}
                      className="flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-foreground hover:bg-[#F5F6F8] dark:hover:bg-zinc-900"
                    >
                      <span className="inline-flex min-w-0 items-center gap-2.5">
                        <Folder className="size-4 shrink-0 text-blue-500" />
                        <span className="truncate">{folder.name}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground tabular-nums">
                        {folder.songCount ?? 0}
                        {active ? <Check className="size-4 text-[#0066FF]" /> : null}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  setMobileShowSheet(false);
                  setNewFolderOpen(true);
                }}
                className="mt-3 flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#EBF3FF] text-xs font-semibold text-[#0066FF] dark:bg-[#1f3245] dark:text-[#4db0ff]"
              >
                <FolderPlus className="size-4" />
                Crear carpeta
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Modals */}
      <AdvancedFilterDialog
        open={filterOpen}
        onOpenChange={setFilterOpen}
        filters={filters}
        onApply={setFilters}
        artists={artists}
        allTags={allTags}
        previewCount={previewFilterCount}
      />

      <ImportFilesDialog
        open={importModal.open}
        onOpenChange={(open) => setImportModal((c) => ({ ...c, open }))}
        mode={importModal.mode}
        folderId={activeFolderId}
      />

      <ResponsiveDialog
        open={newFolderOpen}
        onOpenChange={(open) => {
          setNewFolderOpen(open);
          if (!open) {
            setNewFolderName('');
            setFolderError(null);
          }
        }}
        title="Nueva carpeta"
        description="Organiza tus canciones en carpetas personalizadas (ej. Alabanza Domingo)."
        className="sm:max-w-sm"
      >
        <form onSubmit={handleCreateFolder} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <label htmlFor="folder-name" className="block text-sm font-medium">
              Nombre de la carpeta
            </label>
            <input
              id="folder-name"
              value={newFolderName}
              onChange={(event) => {
                setNewFolderName(event.target.value);
                if (folderError) setFolderError(null);
              }}
              placeholder="Ej. Alabanza Domingo"
              autoFocus
              className="h-11 w-full rounded-xl border border-input bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            {folderError ? <p className="text-xs text-destructive">{folderError}</p> : null}
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" className="h-10 rounded-xl" onClick={() => setNewFolderOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="h-10 rounded-xl" disabled={pending || !newFolderName.trim()}>
              Crear carpeta
            </Button>
          </div>
        </form>
      </ResponsiveDialog>

      <AlertDialog open={Boolean(deletingSong)} onOpenChange={(open) => !open && setDeletingSong(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar “{deletingSong?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>
              La canción y sus etiquetas se eliminarán permanentemente. Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Conservar</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={handleDeleteSong}>
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
