'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BarChart3,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  FileDown,
  Music,
  PencilLine,
  Plus,
  ScrollText,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ResponsiveDialog } from '@/components/ui/responsive-dialog';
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
import {
  deleteWorshipGuideAction,
  duplicateWorshipGuideAction,
  fetchWorshipGuideForPdfAction,
} from '@/app/guides/actions';
import { formatGuideDate } from '@/lib/guides/layout';
import { exportWorshipGuidePdf } from '@/lib/pdf/export-guide-pdf';
import { cn } from '@/lib/utils';

const MONTH_META = [
  { num: 1, pad: '01', short: 'Ene', full: 'Enero' },
  { num: 2, pad: '02', short: 'Feb', full: 'Febrero' },
  { num: 3, pad: '03', short: 'Mar', full: 'Marzo' },
  { num: 4, pad: '04', short: 'Abr', full: 'Abril' },
  { num: 5, pad: '05', short: 'May', full: 'Mayo' },
  { num: 6, pad: '06', short: 'Jun', full: 'Junio' },
  { num: 7, pad: '07', short: 'Jul', full: 'Julio' },
  { num: 8, pad: '08', short: 'Ago', full: 'Agosto' },
  { num: 9, pad: '09', short: 'Sep', full: 'Septiembre' },
  { num: 10, pad: '10', short: 'Oct', full: 'Octubre' },
  { num: 11, pad: '11', short: 'Nov', full: 'Noviembre' },
  { num: 12, pad: '12', short: 'Dic', full: 'Diciembre' },
];

function shortDayMonth(iso = '') {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? ''));
  return m ? `${m[3]}/${m[2]}` : iso;
}

export function GuidesList({ guides = [], songs = [], songHistory = [] }) {
  const router = useRouter();
  const now = new Date();
  const [activeTab, setActiveTab] = useState('guides'); // 'guides' | 'repertoire'
  const [showAll, setShowAll] = useState(false);
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1); // 1..12
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(now.getFullYear());
  const [repSort, setRepSort] = useState('frequency'); // 'frequency' | 'recent'

  const [dupTarget, setDupTarget] = useState(null);
  const [dupDate, setDupDate] = useState(now.toISOString().slice(0, 10));
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [exportingId, setExportingId] = useState(null);
  const [pending, startTransition] = useTransition();

  // Set of "YYYY-MM" keys that have at least one guide in SQLite (for subtle calendar dots)
  const populatedMonths = useMemo(() => {
    const set = new Set();
    for (const g of guides) {
      const ym = String(g.serviceDate ?? '').slice(0, 7);
      if (ym.length === 7) set.add(ym);
    }
    return set;
  }, [guides]);

  const monthPad = String(month).padStart(2, '0');
  const currentMonthMeta = MONTH_META[month - 1] ?? MONTH_META[0];
  const ymPrefix = `${year}-${monthPad}`;

  const stepMonth = (delta) => {
    setShowAll(false);
    let nextM = month + delta;
    let nextY = year;
    if (nextM < 1) {
      nextM = 12;
      nextY -= 1;
    } else if (nextM > 12) {
      nextM = 1;
      nextY += 1;
    }
    setMonth(nextM);
    setYear(nextY);
    setPickerYear(nextY);
  };

  const filteredGuides = useMemo(() => {
    if (showAll) return guides;
    return guides.filter((g) => String(g.serviceDate ?? '').startsWith(ymPrefix));
  }, [guides, showAll, ymPrefix]);

  // Repertoire calculations for the selected period
  const filteredHistory = useMemo(() => {
    if (showAll) return songHistory;
    return songHistory.filter((row) => String(row.serviceDate ?? '').startsWith(ymPrefix));
  }, [songHistory, showAll, ymPrefix]);

  const latestService = useMemo(() => {
    if (guides.length === 0) return null;
    const latest = guides[0];
    const sungThatDay = songHistory.filter((r) => r.guideId === latest.id);
    return { guide: latest, songs: sungThatDay };
  }, [guides, songHistory]);

  const repertoireRanking = useMemo(() => {
    const byKey = new Map();
    for (const row of filteredHistory) {
      const key = row.songId ? `id:${row.songId}` : `title:${row.songTitle.toLowerCase()}`;
      const existing = byKey.get(key);
      if (existing) {
        existing.count += 1;
        if (!existing.dates.includes(row.serviceDate)) existing.dates.push(row.serviceDate);
        if (row.serviceDate > existing.lastDate) existing.lastDate = row.serviceDate;
      } else {
        byKey.set(key, {
          key,
          songId: row.songId,
          title: row.songTitle,
          artist: row.songArtist,
          count: 1,
          dates: [row.serviceDate],
          lastDate: row.serviceDate,
        });
      }
    }

    const list = [...byKey.values()];
    if (repSort === 'recent') {
      list.sort((a, b) => b.lastDate.localeCompare(a.lastDate) || b.count - a.count);
    } else {
      list.sort((a, b) => b.count - a.count || b.lastDate.localeCompare(a.lastDate));
    }
    return list;
  }, [filteredHistory, repSort]);

  const handleDuplicate = (event) => {
    event.preventDefault();
    if (!dupTarget) return;
    startTransition(async () => {
      const res = await duplicateWorshipGuideAction(dupTarget.id, dupDate);
      setDupTarget(null);
      if (res?.id) {
        router.push(`/guides/${res.id}`);
        router.refresh();
      }
    });
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setDeleteTarget(null);
    startTransition(async () => {
      await deleteWorshipGuideAction(id);
      router.refresh();
    });
  };

  const handleExportPdf = async (guideId) => {
    setExportingId(guideId);
    try {
      const res = await fetchWorshipGuideForPdfAction(guideId);
      if (res?.guide) {
        await exportWorshipGuidePdf(res.guide, songs);
      }
    } finally {
      setExportingId(null);
    }
  };

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 pt-6 pb-6">
      {/* Header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-normal text-zinc-500">Planificación de Alabanza</p>
          <div className="mt-0.5 flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
              Guía de Dirección de Culto
            </h1>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-zinc-500 shadow-2xs tabular-nums dark:bg-card">
              {filteredGuides.length} {filteredGuides.length === 1 ? 'culto' : 'cultos'}
            </span>
          </div>
        </div>

        <Button asChild className="h-10 gap-2 rounded-full px-5 text-sm font-medium shadow-xs">
          <Link href="/guides/new">
            <Plus className="size-4" />
            Crear nueva guía
          </Link>
        </Button>
      </div>

      {/* Tabs + Modern Month/Year Picker Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/[0.04] bg-white p-3 shadow-xs dark:border-border dark:bg-card">
        {/* Segmented Tabs: Guías del mes | Repertorio cantado */}
        <div className="inline-flex items-center rounded-xl bg-[#F4F4F6] p-1 dark:bg-background">
          <button
            type="button"
            onClick={() => setActiveTab('guides')}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-all',
              activeTab === 'guides'
                ? 'bg-white text-zinc-900 shadow-xs dark:bg-card dark:text-zinc-100'
                : 'text-zinc-500 hover:text-foreground',
            )}
          >
            <ScrollText className="size-3.5" />
            Guías del mes
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('repertoire')}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-all',
              activeTab === 'repertoire'
                ? 'bg-white text-zinc-900 shadow-xs dark:bg-card dark:text-zinc-100'
                : 'text-zinc-500 hover:text-foreground',
            )}
          >
            <BarChart3 className="size-3.5" />
            Repertorio cantado
          </button>
        </div>

        {/* Modern Month/Year Capsule Picker */}
        <div className="flex items-center gap-1.5">
          <div className="inline-flex items-center rounded-full border border-black/[0.08] bg-[#F4F4F6]/80 p-0.5 dark:border-border dark:bg-background">
            <button
              type="button"
              onClick={() => stepMonth(-1)}
              aria-label="Mes anterior"
              className="grid size-8 place-items-center rounded-full text-zinc-500 transition-colors hover:bg-white hover:text-foreground dark:hover:bg-card"
            >
              <ChevronLeft className="size-4" />
            </button>

            <Popover
              open={pickerOpen}
              onOpenChange={(next) => {
                setPickerOpen(next);
                if (next) setPickerYear(year);
              }}
            >
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className={cn(
                    'inline-flex h-8 min-w-36 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors',
                    !showAll
                      ? 'bg-white text-zinc-900 shadow-2xs dark:bg-card dark:text-zinc-100'
                      : 'text-zinc-500 hover:bg-white/70 hover:text-foreground',
                  )}
                >
                  <Calendar className="size-3.5 text-primary" />
                  <span className="tabular-nums">
                    {currentMonthMeta.full} {year}
                  </span>
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" sideOffset={8} className="w-64 rounded-2xl p-3 shadow-lg">
                {/* Year Stepper */}
                <div className="mb-3 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setPickerYear((y) => y - 1)}
                    aria-label="Año anterior"
                    className="grid size-7 place-items-center rounded-lg text-zinc-500 hover:bg-accent hover:text-foreground"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                  <span className="text-sm font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                    {pickerYear}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPickerYear((y) => y + 1)}
                    aria-label="Año siguiente"
                    className="grid size-7 place-items-center rounded-lg text-zinc-500 hover:bg-accent hover:text-foreground"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>

                {/* 3x4 Month Grid */}
                <div className="grid grid-cols-3 gap-1.5">
                  {MONTH_META.map((m) => {
                    const isSelected = !showAll && year === pickerYear && month === m.num;
                    const hasGuides = populatedMonths.has(`${pickerYear}-${m.pad}`);
                    return (
                      <button
                        key={m.pad}
                        type="button"
                        onClick={() => {
                          setYear(pickerYear);
                          setMonth(m.num);
                          setShowAll(false);
                          setPickerOpen(false);
                        }}
                        className={cn(
                          'relative flex h-9 flex-col items-center justify-center rounded-xl text-xs font-medium transition-colors',
                          isSelected
                            ? 'bg-primary text-primary-foreground'
                            : 'text-zinc-700 hover:bg-accent dark:text-zinc-300',
                        )}
                      >
                        <span>{m.short}</span>
                        {hasGuides ? (
                          <span
                            aria-hidden
                            className={cn(
                              'absolute bottom-1 size-1.5 rounded-full',
                              isSelected ? 'bg-primary-foreground' : 'bg-primary',
                            )}
                          />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </PopoverContent>
            </Popover>

            <button
              type="button"
              onClick={() => stepMonth(1)}
              aria-label="Mes siguiente"
              className="grid size-8 place-items-center rounded-full text-zinc-500 transition-colors hover:bg-white hover:text-foreground dark:hover:bg-card"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className={cn(
              'h-9 rounded-full border px-3.5 text-xs font-medium transition-colors',
              showAll
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-black/[0.08] bg-white text-zinc-600 hover:bg-accent dark:border-border dark:bg-card dark:text-zinc-300',
            )}
          >
            Todos
          </button>
        </div>
      </div>

      {/* TAB 1: GUÍAS DEL MES */}
      {activeTab === 'guides' ? (
        filteredGuides.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-white px-6 py-16 text-center dark:bg-card">
            <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
              <ScrollText className="size-6" />
            </span>
            <div className="space-y-1">
              <p className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                No hay guías registradas en {showAll ? 'el historial' : `${currentMonthMeta.full} ${year}`}
              </p>
              <p className="max-w-sm text-sm font-normal text-zinc-500">
                Crea una nueva Guía de Dirección de Culto modular o navega a otro mes para consultar cultos anteriores.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {guides.length > 0 && !showAll ? (
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-full px-4 text-xs font-medium"
                  onClick={() => setShowAll(true)}
                >
                  Ver todo el historial ({guides.length})
                </Button>
              ) : null}
              <Button asChild className="h-9 gap-1.5 rounded-full px-4 text-xs font-medium">
                <Link href="/guides/new">
                  <Plus className="size-3.5" />
                  Crear nueva guía
                </Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredGuides.map((guide) => (
              <div
                key={guide.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/[0.04] bg-white p-4 shadow-xs transition-colors hover:border-primary/30 dark:border-border dark:bg-card"
              >
                <Link href={`/guides/${guide.id}`} className="flex min-w-0 flex-1 items-center gap-3.5">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#12222A] text-white">
                    <ScrollText className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {formatGuideDate(guide.serviceDate)} · {guide.title}
                      </span>
                      <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-zinc-500">
                        {guide.includeChords ? 'Con acordes' : 'Solo letra'}
                      </span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs font-normal text-zinc-500">
                      <span className="truncate">{guide.churchName}</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Music className="size-3" />
                        {guide.songCount} {guide.songCount === 1 ? 'alabanza' : 'alabanzas'}
                      </span>
                      <span className="tabular-nums">
                        {guide.itemCount} {guide.itemCount === 1 ? 'bloque' : 'bloques'}
                      </span>
                    </div>
                  </div>
                </Link>

                <div className="flex shrink-0 items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 gap-1.5 rounded-xl px-3 text-xs font-medium"
                    disabled={exportingId === guide.id}
                    onClick={() => handleExportPdf(guide.id)}
                  >
                    <FileDown className="size-3.5 text-rose-500" />
                    {exportingId === guide.id ? 'Generando…' : 'PDF'}
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 gap-1.5 rounded-xl px-3 text-xs font-medium"
                    onClick={() => {
                      setDupTarget(guide);
                      setDupDate(now.toISOString().slice(0, 10));
                    }}
                  >
                    <Copy className="size-3.5" />
                    Duplicar
                  </Button>

                  <Button asChild size="sm" className="h-9 gap-1.5 rounded-xl px-3 text-xs font-medium">
                    <Link href={`/guides/${guide.id}`}>
                      <PencilLine className="size-3.5" />
                      Editar
                    </Link>
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-9 rounded-xl text-zinc-400 hover:text-destructive"
                    title="Eliminar guía"
                    aria-label="Eliminar guía"
                    onClick={() => setDeleteTarget(guide)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        /* TAB 2: REPERTORIO CANTADO */
        <div className="space-y-4">
          {/* 1. Último culto registrado */}
          {latestService ? (
            <section className="rounded-2xl border border-black/[0.04] bg-white p-4 shadow-xs dark:border-border dark:bg-card">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Clock className="size-4 text-primary" />
                  <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    Último culto registrado
                  </h2>
                </div>
                <Link
                  href={`/guides/${latestService.guide.id}`}
                  className="text-xs font-medium text-primary hover:underline tabular-nums"
                >
                  {formatGuideDate(latestService.guide.serviceDate)} · Ver guía
                </Link>
              </div>

              {latestService.songs.length === 0 ? (
                <p className="text-xs font-normal text-zinc-500">
                  El último culto no tiene alabanzas vinculadas.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {latestService.songs.map((s) =>
                    s.songId ? (
                      <Link
                        key={s.itemId}
                        href={`/songs/${s.songId}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.06] bg-[#F4F4F6] px-3 py-1 text-xs font-medium text-zinc-800 transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary dark:border-border dark:bg-background dark:text-zinc-200"
                      >
                        <Music className="size-3 text-primary" />
                        {s.songTitle}
                      </Link>
                    ) : (
                      <span
                        key={s.itemId}
                        className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.06] bg-[#F4F4F6] px-3 py-1 text-xs font-medium text-zinc-700 dark:border-border dark:bg-background dark:text-zinc-300"
                      >
                        <Music className="size-3 text-zinc-400" />
                        {s.songTitle}
                      </span>
                    ),
                  )}
                </div>
              )}
            </section>
          ) : null}

          {/* 2. Resumen rápido del período */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-black/[0.04] bg-white p-4 shadow-xs dark:border-border dark:bg-card">
              <p className="text-xs font-normal text-zinc-500">Total de cultos</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                {filteredGuides.length}
              </p>
            </div>
            <div className="rounded-2xl border border-black/[0.04] bg-white p-4 shadow-xs dark:border-border dark:bg-card">
              <p className="text-xs font-normal text-zinc-500">Alabanzas cantadas</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                {filteredHistory.length}
              </p>
            </div>
            <div className="rounded-2xl border border-black/[0.04] bg-white p-4 shadow-xs dark:border-border dark:bg-card">
              <p className="text-xs font-normal text-zinc-500">Canciones distintas</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                {repertoireRanking.length}
              </p>
            </div>
          </div>

          {/* 3. Ranking / Lista de canciones del mes */}
          <section className="rounded-2xl border border-black/[0.04] bg-white p-4 shadow-xs dark:border-border dark:bg-card">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Canciones cantadas {showAll ? '(todo el historial)' : `en ${currentMonthMeta.full} ${year}`}
              </h2>
              <div className="inline-flex items-center rounded-lg bg-[#F4F4F6] p-0.5 text-xs dark:bg-background">
                <button
                  type="button"
                  onClick={() => setRepSort('frequency')}
                  className={cn(
                    'rounded-md px-2.5 py-1 font-medium transition-colors',
                    repSort === 'frequency'
                      ? 'bg-white text-zinc-900 shadow-2xs dark:bg-card dark:text-zinc-100'
                      : 'text-zinc-500 hover:text-foreground',
                  )}
                >
                  Más cantadas
                </button>
                <button
                  type="button"
                  onClick={() => setRepSort('recent')}
                  className={cn(
                    'rounded-md px-2.5 py-1 font-medium transition-colors',
                    repSort === 'recent'
                      ? 'bg-white text-zinc-900 shadow-2xs dark:bg-card dark:text-zinc-100'
                      : 'text-zinc-500 hover:text-foreground',
                  )}
                >
                  Más recientes
                </button>
              </div>
            </div>

            {repertoireRanking.length === 0 ? (
              <p className="py-10 text-center text-sm font-normal text-zinc-500">
                No hay alabanzas registradas en este período.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {repertoireRanking.map((item) => (
                  <li key={item.key} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      {item.songId ? (
                        <Link
                          href={`/songs/${item.songId}`}
                          className="block truncate text-sm font-medium text-zinc-900 hover:text-primary hover:underline dark:text-zinc-100"
                        >
                          {item.title}
                        </Link>
                      ) : (
                        <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">{item.title}</p>
                      )}
                      {item.artist ? <p className="truncate text-xs font-normal text-zinc-500">{item.artist}</p> : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex flex-wrap gap-1">
                        {item.dates.map((d) => (
                          <span
                            key={d}
                            className="rounded-md bg-[#F4F4F6] px-2 py-0.5 text-[11px] font-normal text-zinc-600 tabular-nums dark:bg-background dark:text-zinc-400"
                          >
                            {shortDayMonth(d)}
                          </span>
                        ))}
                      </div>

                      <span
                        className={cn(
                          'rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums',
                          item.count >= 2
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                            : 'bg-secondary text-zinc-600 dark:text-zinc-300',
                        )}
                      >
                        {item.count} {item.count === 1 ? 'vez' : 'veces'}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* Duplicate Dialog */}
      <ResponsiveDialog
        open={Boolean(dupTarget)}
        onOpenChange={(open) => {
          if (!open) setDupTarget(null);
        }}
        title="Duplicar guía para otra fecha"
        description="Se clonará toda la estructura, bloques y canciones para que puedas adaptarla al próximo culto."
        className="sm:max-w-sm"
      >
        <form onSubmit={handleDuplicate} className="space-y-4 pt-2">
          <label className="block space-y-1.5">
            <span className="block text-xs font-medium text-zinc-600 dark:text-zinc-300">Nueva fecha del culto</span>
            <input
              type="date"
              required
              value={dupDate}
              onChange={(e) => setDupDate(e.target.value)}
              className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" className="h-9 rounded-full px-4 text-xs font-medium" onClick={() => setDupTarget(null)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={pending} className="h-9 rounded-full px-4 text-xs font-medium">
              {pending ? 'Duplicando…' : 'Duplicar y abrir'}
            </Button>
          </div>
        </form>
      </ResponsiveDialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar esta guía de culto?</AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminará permanentemente la guía del {deleteTarget ? formatGuideDate(deleteTarget.serviceDate) : ''}.
              Tus canciones del cancionero no se verán afectadas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={handleDelete}>
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      </div>
    </div>
  );
}
