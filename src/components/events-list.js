'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CalendarDays,
  ChevronDown,
  Clock,
  Copy,
  Layers,
  MapPin,
  Plus,
  ScrollText,
  Search,
  SlidersHorizontal,
  Trash2,
  Users,
} from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useI18n } from '@/components/i18n-provider';
import { deleteEventAction, duplicateLastEventAction } from '@/app/events/actions';
import { cn } from '@/lib/utils';

const MONTHS_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const MONTHS_FULL = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

function formatLongDateEs(iso) {
  if (!iso || typeof iso !== 'string') return 'Sin fecha';
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return iso;
  return `${m[3]} ${MONTHS_FULL[Number(m[2]) - 1] ?? m[2]}`;
}

function formatDateEs(iso) {
  if (!iso || typeof iso !== 'string') return 'Sin fecha';
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return iso;
  const mon = MONTHS_SHORT[Number(m[2]) - 1] ?? m[2];
  return `${Number(m[3])} ${mon} ${m[1]}`;
}

function isPublished(status) {
  return status === 'published' || status === 'scheduled';
}

function NewEventSplitButton({ hasEvents, onDuplicate, pending }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="inline-flex items-stretch overflow-hidden rounded-xl bg-[#0066FF] text-white transition-transform active:scale-[0.98]">
      <Link
        href="/events/new"
        className="inline-flex h-10 cursor-pointer items-center gap-1.5 px-3.5 text-xs font-medium transition-colors hover:bg-[#0055D6] select-none"
      >
        <Plus className="size-4" />
        Nuevo evento
      </Link>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label="Más opciones de nuevo evento"
            className="grid h-10 w-8 cursor-pointer place-items-center border-l border-white/20 transition-colors hover:bg-[#0055D6] select-none"
          >
            <ChevronDown className="size-3.5" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" sideOffset={6} className="w-56 rounded-2xl border border-[#E6E8EC] bg-white p-1.5 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
          <Link
            href="/events/new"
            onClick={() => setOpen(false)}
            className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-accent"
          >
            <Plus className="size-3.5 text-primary" />
            Crear evento
          </Link>
          <button
            type="button"
            disabled={!hasEvents || pending}
            onClick={() => {
              setOpen(false);
              onDuplicate();
            }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Copy className="size-3.5 text-muted-foreground" />
            Duplicar el último evento
          </button>
        </PopoverContent>
      </Popover>
    </div>
  );
}

export function EventsList({ initialEvents = [], templates = [] }) {
  const router = useRouter();
  const { t } = useI18n();
  const [events, setEvents] = useState(initialEvents);
  const [tab, setTab] = useState('upcoming'); // 'upcoming' | 'past' | 'drafts'
  const [query, setQuery] = useState('');
  const [templateFilter, setTemplateFilter] = useState('');
  const [mobilePlusOpen, setMobilePlusOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const todayIso = new Date().toISOString().slice(0, 10);

  const { upcoming, past, drafts } = useMemo(() => {
    const up = [];
    const pa = [];
    const dr = [];
    for (const ev of events) {
      if (!isPublished(ev.status)) {
        dr.push(ev);
      } else if (ev.eventDate && ev.eventDate < todayIso) {
        pa.push(ev);
      } else {
        up.push(ev);
      }
    }
    up.sort((a, b) => String(a.eventDate || '9999').localeCompare(String(b.eventDate || '9999')));
    pa.sort((a, b) => String(b.eventDate || '').localeCompare(String(a.eventDate || '')));
    dr.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    return { upcoming: up, past: pa, drafts: dr };
  }, [events, todayIso]);

  const activeList = useMemo(() => {
    const base = tab === 'upcoming' ? upcoming : tab === 'past' ? past : drafts;
    const q = query.trim().toLowerCase();
    return base.filter((ev) => {
      if (templateFilter && String(ev.templateId || '') !== String(templateFilter)) return false;
      if (
        q &&
        !ev.title.toLowerCase().includes(q) &&
        !(ev.location || '').toLowerCase().includes(q) &&
        !(ev.templateName || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [tab, upcoming, past, drafts, query, templateFilter]);

  const handleDuplicateLast = () => {
    startTransition(async () => {
      const res = await duplicateLastEventAction();
      if (res?.id) {
        router.push(`/events/${res.id}`);
      }
    });
  };

  const handleDelete = (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm('¿Eliminar este evento de forma permanente?')) return;
    setEvents((prev) => prev.filter((item) => item.id !== id));
    startTransition(async () => {
      await deleteEventAction(id);
      router.refresh();
    });
  };

  const featuredUpcoming = upcoming[0] ?? null;
  const mobileFilteredUpcoming = useMemo(() => {
    const q = query.trim().toLowerCase();
    return upcoming.filter((ev) => !q || ev.title.toLowerCase().includes(q) || (ev.location || '').toLowerCase().includes(q));
  }, [upcoming, query]);
  const mobileFilteredPast = useMemo(() => {
    const q = query.trim().toLowerCase();
    return past.filter((ev) => !q || ev.title.toLowerCase().includes(q) || (ev.location || '').toLowerCase().includes(q));
  }, [past, query]);

  return (
    <div className="flex min-h-full flex-1 flex-col">
      {/* ═══ MOBILE EVENTOS VIEW (< md) ═══ */}
      <div className="space-y-5 px-4 pt-5 pb-6 md:hidden">
        {/* Mobile Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight text-zinc-950 dark:text-white">{t('events.title')}</h1>
          <Popover open={mobilePlusOpen} onOpenChange={setMobilePlusOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label="Nuevo evento"
                className="grid size-10 cursor-pointer place-items-center rounded-full border border-[#E6E8EC] bg-white text-zinc-800 shadow-2xs dark:border-zinc-800 dark:bg-[#111214] dark:text-white"
              >
                <Plus className="size-5" />
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              sideOffset={6}
              className="w-56 rounded-2xl border border-[#E6E8EC] bg-white p-1.5 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
            >
              <Link
                href="/events/new"
                onClick={() => setMobilePlusOpen(false)}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-medium text-foreground hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <Plus className="size-4 text-[#0066FF]" />
                Añadir nuevo evento
              </Link>
              <Link
                href="/settings?tab=event-templates"
                onClick={() => setMobilePlusOpen(false)}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-medium text-foreground hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <Layers className="size-4 text-zinc-500" />
                Añadir desde plantillas
              </Link>
            </PopoverContent>
          </Popover>
        </div>

        {/* Mobile Search Bar */}
        <div className="flex items-center gap-2 rounded-full border border-[#E6E8EC] bg-white px-3.5 py-2 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-zinc-800 dark:bg-[#111214]">
          <Search className="size-4 shrink-0 text-zinc-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar eventos"
            aria-label="Buscar eventos"
            className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-zinc-400"
          />
          <SlidersHorizontal className="size-3.5 shrink-0 text-zinc-400" />
        </div>

        {/* Featured Next Event Gradient Card */}
        {featuredUpcoming ? (
          <Link
            href={`/events/${featuredUpcoming.id}`}
            className="block rounded-2xl bg-gradient-to-br from-[#DCEBFF] via-[#E8E5FF] to-[#F3E8FF] p-5 shadow-xs dark:from-[#1b2b44] dark:via-[#222240] dark:to-[#2a1f3d]"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-zinc-800 shadow-2xs tabular-nums dark:bg-zinc-900/90 dark:text-zinc-100">
              {featuredUpcoming.eventTime || '09:30'} • {formatLongDateEs(featuredUpcoming.eventDate)}
            </span>
            <h2 className="mt-4 text-xl font-bold tracking-tight text-zinc-950 dark:text-white">
              {featuredUpcoming.title}
            </h2>
            {featuredUpcoming.location ? (
              <p className="mt-1 text-xs font-medium text-zinc-600 dark:text-zinc-300">{featuredUpcoming.location}</p>
            ) : null}
          </Link>
        ) : null}

        {/* Próximos eventos */}
        <section className="space-y-2.5">
          <h2 className="text-sm font-bold tracking-tight text-zinc-950 dark:text-white">
            Próximos eventos ({mobileFilteredUpcoming.length})
          </h2>
          {mobileFilteredUpcoming.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E6E8EC] bg-white px-5 py-8 text-center text-xs text-muted-foreground dark:border-zinc-800 dark:bg-[#111214]">
              No hay próximos eventos programados.
            </div>
          ) : (
            <div className="space-y-2">
              {mobileFilteredUpcoming.map((ev) => (
                <Link
                  key={`m-up-${ev.id}`}
                  href={`/events/${ev.id}`}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] ring-1 ring-black/[0.03] dark:bg-[#111214] dark:ring-zinc-800"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-zinc-950 dark:text-white">{ev.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                      {formatDateEs(ev.eventDate)}
                      {ev.eventTime ? ` • ${ev.eventTime}` : ''}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F3F4F6] px-2.5 py-1 text-[11px] font-semibold text-zinc-700 tabular-nums dark:bg-zinc-800 dark:text-zinc-200">
                    <Users className="size-3" />
                    {Number(ev.filledPositions) || 0}/{Number(ev.totalPositions) || 0}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Eventos pasados */}
        {mobileFilteredPast.length > 0 ? (
          <section className="space-y-2.5">
            <h2 className="text-sm font-bold tracking-tight text-zinc-950 dark:text-white">
              Eventos pasados ({mobileFilteredPast.length})
            </h2>
            <div className="space-y-2">
              {mobileFilteredPast.map((ev) => (
                <Link
                  key={`m-pa-${ev.id}`}
                  href={`/events/${ev.id}`}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] ring-1 ring-black/[0.03] dark:bg-[#111214] dark:ring-zinc-800"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-zinc-950 dark:text-white">{ev.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                      {formatDateEs(ev.eventDate)}
                      {ev.eventTime ? ` • ${ev.eventTime}` : ''}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F3F4F6] px-2.5 py-1 text-[11px] font-medium text-muted-foreground tabular-nums dark:bg-zinc-800">
                    <Users className="size-3" />
                    {Number(ev.filledPositions) || 0}/{Number(ev.totalPositions) || 0}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </div>

      {/* ═══ DESKTOP EVENTOS VIEW (md+) ═══ */}
      <div className="mx-auto hidden w-full max-w-[1360px] flex-1 space-y-5 px-6 pt-6 pb-6 md:block">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">{t('events.title')}</h1>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-muted-foreground shadow-2xs ring-1 ring-border tabular-nums dark:bg-card">
              {events.length}
            </span>
          </div>

          <NewEventSplitButton
            hasEvents={events.length > 0}
            onDuplicate={handleDuplicateLast}
            pending={pending}
          />
        </div>

        {/* Segmented Capsule Tabs + Search + Template Filter */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex flex-wrap items-center rounded-full bg-[#F0F1F4] p-1 text-xs dark:bg-zinc-800/80">
            {[
              { id: 'upcoming', label: t('events.upcoming'), count: upcoming.length },
              { id: 'past', label: t('events.past'), count: past.length },
              { id: 'drafts', label: t('events.drafts'), count: drafts.length },
            ].map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={cn(
                    'inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 transition-all duration-150 select-none',
                    active
                      ? 'bg-white font-medium text-zinc-950 shadow-sm dark:bg-zinc-900 dark:text-white'
                      : 'font-normal text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200',
                  )}
                >
                  <span>{item.label}</span>
                  <span
                    className={cn(
                      'text-[11px] font-medium tabular-nums',
                      active ? 'text-zinc-400 dark:text-zinc-400' : 'text-zinc-400/80',
                    )}
                  >
                    {item.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <label className="flex h-9 items-center gap-2 rounded-xl border border-border bg-white px-3 dark:bg-card">
              <Search className="size-3.5 text-muted-foreground" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar eventos"
                aria-label="Buscar eventos"
                className="w-44 bg-transparent text-xs outline-none placeholder:text-muted-foreground"
              />
            </label>

            <select
              aria-label="Filtrar por plantilla"
              value={templateFilter}
              onChange={(e) => setTemplateFilter(e.target.value)}
              className="h-9 cursor-pointer rounded-xl border border-border bg-white px-3 text-xs font-medium text-foreground outline-none dark:bg-card"
            >
              <option value="">Todas las plantillas</option>
              {templates.map((t) => (
                <option key={t.id} value={t.id} className="bg-card text-foreground">
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Empty State or Event Cards */}
        {activeList.length === 0 ? (
          <div className="flex flex-col items-center gap-3.5 rounded-2xl border border-dashed border-border bg-white px-6 py-16 text-center shadow-2xs dark:bg-card">
            <span className="grid size-12 place-items-center rounded-2xl bg-[#F4F4F6] text-primary dark:bg-background">
              <CalendarDays className="size-6" />
            </span>
            <div className="space-y-1">
              <p className="text-base font-semibold text-foreground">
                {tab === 'upcoming'
                  ? 'No hay próximos eventos'
                  : tab === 'past'
                    ? 'No hay eventos pasados todavía'
                    : 'No tienes borradores guardados'}
              </p>
              <p className="max-w-md text-xs font-normal text-muted-foreground">
                Planifica cultos, asigna participantes por categoría de ministerio, coordina ensayos y vincula la Guía
                de Dirección de Culto.
              </p>
            </div>
            <div className="pt-1">
              <NewEventSplitButton
                hasEvents={events.length > 0}
                onDuplicate={handleDuplicateLast}
                pending={pending}
              />
            </div>
          </div>
        ) : (
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {activeList.map((ev) => {
              const totalPos = Number(ev.totalPositions) || 0;
              const filledPos = Number(ev.filledPositions) || 0;
              const pct = totalPos > 0 ? Math.round((filledPos / totalPos) * 100) : 0;
              const published = isPublished(ev.status);

              return (
                <Link
                  key={ev.id}
                  href={`/events/${ev.id}`}
                  className="group relative flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-white shadow-2xs transition-all hover:border-primary/40 hover:shadow-sm dark:bg-card"
                >
                  {/* Optional Cover Banner */}
                  {ev.coverImage ? (
                    <div className="h-28 w-full overflow-hidden bg-[#F4F4F6] dark:bg-background">
                      <img src={ev.coverImage} alt="" className="h-full w-full object-cover" />
                    </div>
                  ) : null}

                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold',
                            published
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
                          )}
                        >
                          <span
                            className={cn('size-1.5 rounded-full', published ? 'bg-emerald-600' : 'bg-amber-600')}
                          />
                          {published ? 'Publicado' : 'Borrador'}
                        </span>
                        {ev.templateName ? (
                          <span className="rounded-full bg-[#F4F4F6] px-2 py-0.5 text-[10px] font-medium text-muted-foreground dark:bg-background">
                            {ev.templateName}
                          </span>
                        ) : null}
                      </div>

                      <button
                        type="button"
                        onClick={(e) => handleDelete(e, ev.id)}
                        title="Eliminar evento"
                        aria-label="Eliminar evento"
                        className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-lg text-muted-foreground opacity-0 transition-all hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>

                    <h3 className="mt-2.5 line-clamp-1 text-base font-semibold tracking-tight text-foreground group-hover:text-primary">
                      {ev.title}
                    </h3>

                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-normal text-muted-foreground">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <CalendarDays className="size-3.5" />
                        {formatDateEs(ev.eventDate)}
                      </span>
                      {ev.eventTime ? (
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="size-3.5" />
                          {ev.eventTime} hs
                        </span>
                      ) : null}
                      {ev.location ? (
                        <span className="inline-flex items-center gap-1 truncate">
                          <MapPin className="size-3.5 shrink-0" />
                          <span className="truncate">{ev.location}</span>
                        </span>
                      ) : null}
                    </div>

                    {/* Positions Progress */}
                    <div className="mt-4 pt-3 border-t border-border/70">
                      <div className="mb-1.5 flex items-center justify-between text-[11px]">
                        <span className="inline-flex items-center gap-1 font-medium text-muted-foreground">
                          <Users className="size-3.5" />
                          {filledPos} de {totalPos} posiciones cubiertas
                        </span>
                        <span className="font-semibold text-foreground tabular-nums">{pct}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F4F4F6] dark:bg-background">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full rounded-full bg-[#0B74DE] transition-all"
                        />
                      </div>
                    </div>

                    {/* Linked Worship Guide Quick Badge */}
                    {ev.guideId ? (
                      <div className="mt-3 flex items-center justify-between rounded-xl bg-[#F4F4F6]/80 px-2.5 py-1.5 text-[11px] dark:bg-background/80">
                        <span className="inline-flex items-center gap-1.5 truncate font-medium text-foreground">
                          <ScrollText className="size-3.5 shrink-0 text-amber-600" />
                          <span className="truncate">{ev.guideTitle || 'Guía de Culto vinculada'}</span>
                        </span>
                        <span
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            router.push(`/guides/${ev.guideId}`);
                          }}
                          className="shrink-0 cursor-pointer font-semibold text-primary hover:underline"
                        >
                          Abrir guía
                        </span>
                      </div>
                    ) : null}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
