'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  BarChart3,
  Calendar,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Music,
  PanelLeft,
  Plus,
  ScrollText,
  Search,
  UserCheck,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useI18n } from '@/components/i18n-provider';
import { cn } from '@/lib/utils';

const SECTIONS = [
  { id: 'overview', labelKey: 'stats.overview', icon: BarChart3 },
  { id: 'songs', labelKey: 'stats.songs', icon: Music },
  { id: 'members', labelKey: 'stats.members', icon: Users },
  { id: 'events', labelKey: 'stats.events', icon: CalendarDays },
];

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

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatDateEs(iso) {
  if (!iso || typeof iso !== 'string') return '—';
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return iso;
  const month = MONTHS_SHORT[Number(m[2]) - 1] ?? m[2];
  return `${Number(m[3])} ${month} ${m[1]}`;
}

function formatMonthLabel(yearMonth) {
  const m = String(yearMonth || '').match(/^(\d{4})-(\d{2})$/);
  if (!m) return 'Mes específico';
  return `${MONTHS_FULL[Number(m[2]) - 1]} ${m[1]}`;
}

function initialsOf(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function daysBetween(isoA, isoB) {
  if (!isoA || !isoB) return null;
  const a = new Date(`${isoA}T00:00:00`);
  const b = new Date(`${isoB}T00:00:00`);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return null;
  return Math.floor((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

function getDateRangeForPeriod(periodMode, specificMonth) {
  const now = new Date();
  const todayIso = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;

  if (periodMode === 'last_month') {
    const start = new Date(now);
    start.setDate(start.getDate() - 30);
    return {
      startIso: `${start.getFullYear()}-${pad2(start.getMonth() + 1)}-${pad2(start.getDate())}`,
      endIso: todayIso,
      label: 'Último mes',
    };
  }

  if (periodMode === 'last_3_months') {
    const start = new Date(now);
    start.setMonth(start.getMonth() - 3);
    return {
      startIso: `${start.getFullYear()}-${pad2(start.getMonth() + 1)}-${pad2(start.getDate())}`,
      endIso: todayIso,
      label: 'Últimos 3 meses',
    };
  }

  if (periodMode === 'this_year') {
    return {
      startIso: `${now.getFullYear()}-01-01`,
      endIso: `${now.getFullYear()}-12-31`,
      label: `Este año (${now.getFullYear()})`,
    };
  }

  // specific_month: YYYY-MM
  const match = String(specificMonth || '').match(/^(\d{4})-(\d{2})$/);
  const y = match ? Number(match[1]) : now.getFullYear();
  const m = match ? Number(match[2]) : now.getMonth() + 1;
  const lastDay = new Date(y, m, 0).getDate();
  return {
    startIso: `${y}-${pad2(m)}-01`,
    endIso: `${y}-${pad2(m)}-${pad2(lastDay)}`,
    label: formatMonthLabel(`${y}-${pad2(m)}`),
  };
}

function inRange(dateStr, startIso, endIso) {
  if (!dateStr) return false;
  const d = String(dateStr).slice(0, 10);
  return d >= startIso && d <= endIso;
}

function downloadCsv(filename, headers, rows) {
  const escapeCell = (val) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csvBody = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ].join('\r\n');

  const blob = new Blob([`\uFEFF${csvBody}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function KpiCard({ label, value, hint, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-[#E6E8EC] bg-white p-5 shadow-2xs dark:border-zinc-800 dark:bg-[#111214]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{label}</span>
        {Icon ? (
          <span className="grid size-8 place-items-center rounded-xl bg-[#F5F6F8] text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
            <Icon className="size-4" />
          </span>
        ) : null}
      </div>
      <p className="mt-2.5 text-3xl font-bold tracking-tight text-zinc-950 tabular-nums dark:text-white">{value}</p>
      {hint ? <p className="mt-1 text-xs font-normal text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function StatsShell({ dataset }) {
  const { t } = useI18n();
  const now = new Date();
  const currentYM = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [section, setSection] = useState('overview');
  const [periodMode, setPeriodMode] = useState('last_month'); // 'last_month' | 'last_3_months' | 'this_year' | 'specific_month'
  const [specificMonth, setSpecificMonth] = useState(currentYM);
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(now.getFullYear());

  // Songs tab state
  const [songFilter, setSongFilter] = useState('sung'); // 'sung' | 'unsung'
  const [songQuery, setSongQuery] = useState('');

  // Members tab state
  const [memberQuery, setMemberQuery] = useState('');

  const todayIso = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
  const range = useMemo(
    () => getDateRangeForPeriod(periodMode, specificMonth),
    [periodMode, specificMonth],
  );

  // Filtered datasets for the selected period
  const periodEvents = useMemo(
    () => (dataset.events ?? []).filter((e) => inRange(e.eventDate, range.startIso, range.endIso)),
    [dataset.events, range],
  );

  const periodGuides = useMemo(
    () => (dataset.guides ?? []).filter((g) => inRange(g.serviceDate, range.startIso, range.endIso)),
    [dataset.guides, range],
  );

  const periodSongPlays = useMemo(
    () => (dataset.songPlays ?? []).filter((p) => inRange(p.date, range.startIso, range.endIso)),
    [dataset.songPlays, range],
  );

  const periodAssignments = useMemo(
    () => (dataset.assignments ?? []).filter((a) => inRange(a.eventDate, range.startIso, range.endIso)),
    [dataset.assignments, range],
  );

  // Combined services/events timeline for Overview & Events tab
  const combinedServices = useMemo(() => {
    const evRows = periodEvents.map((e) => ({
      key: `event-${e.id}`,
      kind: 'event',
      id: e.id,
      title: e.title,
      date: e.eventDate,
      subtitle: e.eventTime ? `${e.eventTime} hs` : 'Evento planificado',
      songCount: Number(e.songCount) || 0,
      confirmedCount: Number(e.confirmedCount) || 0,
      href: `/events/${e.id}`,
    }));
    const gdRows = periodGuides.map((g) => ({
      key: `guide-${g.id}`,
      kind: 'guide',
      id: g.id,
      title: g.title,
      date: g.serviceDate,
      subtitle: g.churchName || 'Guía de Culto',
      songCount: Number(g.songCount) || 0,
      confirmedCount: 0,
      href: `/guides/${g.id}`,
    }));
    return [...evRows, ...gdRows].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  }, [periodEvents, periodGuides]);

  // Overview monthly/bucket chart series
  const chartBuckets = useMemo(() => {
    const byKey = new Map();
    const useMonthlyBuckets = periodMode === 'this_year' || periodMode === 'last_3_months';

    const bucketOf = (iso) => {
      if (!iso) return { key: 'unknown', label: '—' };
      if (useMonthlyBuckets) {
        const ym = iso.slice(0, 7);
        const mIdx = Number(ym.slice(5, 7)) - 1;
        return { key: ym, label: `${MONTHS_SHORT[mIdx] ?? ym} ${ym.slice(2, 4)}` };
      }
      return { key: iso.slice(0, 10), label: formatDateEs(iso).replace(/\s\d{4}$/, '') };
    };

    const ensure = (iso) => {
      const b = bucketOf(iso);
      if (!byKey.has(b.key)) {
        byKey.set(b.key, { key: b.key, label: b.label, events: 0, confirmed: 0, songs: 0 });
      }
      return byKey.get(b.key);
    };

    for (const s of combinedServices) {
      const b = ensure(s.date);
      b.events += 1;
      b.confirmed += s.confirmedCount;
    }
    for (const p of periodSongPlays) {
      const b = ensure(p.date);
      b.songs += 1;
    }

    return [...byKey.values()].sort((a, b) => a.key.localeCompare(b.key)).slice(-12);
  }, [combinedServices, periodSongPlays, periodMode]);

  const maxBucketVal = useMemo(() => {
    let m = 1;
    for (const b of chartBuckets) {
      m = Math.max(m, b.events, b.confirmed, b.songs);
    }
    return m;
  }, [chartBuckets]);

  // Songs ranking & unsung calculation
  const { sungSongs, unsungSongs } = useMemo(() => {
    const counts = new Map();
    const lastDateInPeriod = new Map();
    const lastDateEver = new Map();

    for (const p of dataset.songPlays ?? []) {
      const prevEver = lastDateEver.get(p.songId);
      if (!prevEver || String(p.date) > String(prevEver)) {
        lastDateEver.set(p.songId, p.date);
      }
    }

    for (const p of periodSongPlays) {
      counts.set(p.songId, (counts.get(p.songId) || 0) + 1);
      const prev = lastDateInPeriod.get(p.songId);
      if (!prev || String(p.date) > String(prev)) {
        lastDateInPeriod.set(p.songId, p.date);
      }
    }

    const q = songQuery.trim().toLowerCase();
    const sung = [];
    const unsung = [];

    for (const s of dataset.songs ?? []) {
      if (q && !s.title.toLowerCase().includes(q) && !(s.artist || '').toLowerCase().includes(q)) {
        continue;
      }
      const times = counts.get(s.id) || 0;
      const row = {
        id: s.id,
        title: s.title,
        artist: s.artist || '—',
        songKey: s.songKey || '',
        times,
        lastDate: times > 0 ? lastDateInPeriod.get(s.id) : lastDateEver.get(s.id) || null,
      };
      if (times > 0) sung.push(row);
      else unsung.push(row);
    }

    sung.sort((a, b) => b.times - a.times || String(b.lastDate || '').localeCompare(String(a.lastDate || '')));
    unsung.sort((a, b) => a.title.localeCompare(b.title));

    return { sungSongs: sung, unsungSongs: unsung };
  }, [dataset.songs, dataset.songPlays, periodSongPlays, songQuery]);

  // Members metrics
  const memberRows = useMemo(() => {
    const q = memberQuery.trim().toLowerCase();
    return (dataset.members ?? [])
      .filter((m) => !q || m.name.toLowerCase().includes(q) || (m.role || '').toLowerCase().includes(q))
      .map((m) => {
        const inPeriod = periodAssignments.filter((a) => a.memberId === m.id);
        const allTime = (dataset.assignments ?? []).filter((a) => a.memberId === m.id);
        const lastEventDate = allTime[0]?.eventDate ?? null;
        const daysSince = lastEventDate ? daysBetween(lastEventDate, todayIso) : null;
        const inactive60 = daysSince === null || daysSince > 60;

        const positions = new Set(
          inPeriod
            .map((a) => a.positionName || a.groupName)
            .filter(Boolean),
        );
        if (positions.size === 0 && m.role) positions.add(m.role);

        return {
          id: m.id,
          name: m.name,
          email: m.email || '',
          roleSummary: [...positions].join(', ') || 'Miembro',
          confirmed: inPeriod.filter((a) => (a.responseStatus || 'confirmed') === 'confirmed').length,
          declined: inPeriod.filter((a) => a.responseStatus === 'declined').length,
          noResponse: inPeriod.filter((a) => a.responseStatus === 'pending').length,
          lastEventDate,
          inactive60,
        };
      })
      .sort((a, b) => b.confirmed - a.confirmed || a.name.localeCompare(b.name));
  }, [dataset.members, dataset.assignments, periodAssignments, memberQuery, todayIso]);

  const confirmedAssignmentsCount = useMemo(
    () => periodAssignments.filter((a) => (a.responseStatus || 'confirmed') === 'confirmed').length,
    [periodAssignments],
  );

  const declinedAssignmentsCount = useMemo(
    () => periodAssignments.filter((a) => a.responseStatus === 'declined').length,
    [periodAssignments],
  );

  const teamDeclineRatePct = useMemo(() => {
    const responded = confirmedAssignmentsCount + declinedAssignmentsCount;
    if (responded === 0) return 0;
    return Math.round((declinedAssignmentsCount / responded) * 100);
  }, [confirmedAssignmentsCount, declinedAssignmentsCount]);

  const activeMembersCount = useMemo(
    () =>
      new Set(
        periodAssignments
          .filter((a) => (a.responseStatus || 'confirmed') === 'confirmed')
          .map((a) => a.memberId),
      ).size,
    [periodAssignments],
  );

  const uniqueSongsInPeriod = useMemo(
    () => new Set(periodSongPlays.map((p) => p.songId)).size,
    [periodSongPlays],
  );

  const handleExportCsv = () => {
    const suffix = range.startIso + '_' + range.endIso;
    if (section === 'songs') {
      const list = songFilter === 'sung' ? sungSongs : unsungSongs;
      downloadCsv(
        `SongStage_Canciones_${suffix}.csv`,
        ['Título', 'Artista', 'Tonalidad', 'Veces cantada', 'Última fecha cantada'],
        list.map((s) => [s.title, s.artist, s.songKey || '—', s.times, formatDateEs(s.lastDate)]),
      );
    } else if (section === 'members') {
      downloadCsv(
        `SongStage_Miembros_${suffix}.csv`,
        ['Miembro', 'Confirmado como', 'Confirmados', 'Rechazos', 'Sin respuesta', 'Último evento'],
        memberRows.map((m) => [
          m.name,
          m.roleSummary,
          m.confirmed,
          m.declined,
          m.noResponse,
          formatDateEs(m.lastEventDate),
        ]),
      );
    } else if (section === 'events') {
      downloadCsv(
        `SongStage_Eventos_${suffix}.csv`,
        ['Fecha', 'Tipo', 'Título', 'Canciones', 'Confirmados'],
        combinedServices.map((ev) => [
          ev.date,
          ev.kind === 'guide' ? 'Guía de Culto' : 'Evento',
          ev.title,
          ev.songCount,
          ev.confirmedCount,
        ]),
      );
    }
  };

  const totalTeam = (dataset.members ?? []).length;
  const totalCatalog = (dataset.songs ?? []).length;
  const teamActivityPct = totalTeam > 0 ? Math.round((activeMembersCount / totalTeam) * 100) : 0;
  const catalogRotationPct = totalCatalog > 0 ? Math.round((uniqueSongsInPeriod / totalCatalog) * 100) : 0;

  const activeSectionObj = SECTIONS.find((s) => s.id === section) ?? SECTIONS[0];
  const activeSectionLabel = t(activeSectionObj.labelKey);

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden bg-[#F5F6F8] dark:bg-[#18191C] md:bg-white md:dark:bg-[#111214]">
      {/* Layer 1: Secondary Collapsible White Sidebar (224px, NO border-r) */}
      {sidebarOpen ? (
        <aside className="hidden w-[224px] shrink-0 flex-col overflow-y-auto bg-white px-3 py-4 dark:bg-[#111214] lg:flex">
          <div className="px-2.5 pb-3">
            <h1 className="text-lg font-bold tracking-tight text-zinc-950 dark:text-white">{t('stats.title')}</h1>
          </div>

          <nav className="flex flex-col gap-1">
            {SECTIONS.map(({ id, labelKey, icon: Icon }) => {
              const active = section === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSection(id)}
                  className={cn(
                    'inline-flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors select-none',
                    active
                      ? 'bg-[#EBF3FF] text-[#0066FF] dark:bg-[#1f3245] dark:text-[#4db0ff]'
                      : 'text-muted-foreground hover:bg-zinc-100 hover:text-foreground dark:hover:bg-zinc-800/70',
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  <span>{t(labelKey)}</span>
                </button>
              );
            })}
          </nav>
        </aside>
      ) : null}

      {/* Layer 2: Rounded Gray Main Canvas */}
      <div
        className={cn(
          'flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#F5F6F8] dark:bg-[#18191C] md:m-2.5 md:rounded-[22px]',
          sidebarOpen && 'lg:ml-0',
        )}
      >
        {/* Fixed Breadcrumb Bar */}
        <div className="flex h-12 shrink-0 items-center gap-2 border-b border-black/[0.04] px-5 dark:border-white/[0.06]">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            title={sidebarOpen ? 'Ocultar panel lateral' : 'Mostrar panel lateral'}
            aria-label={sidebarOpen ? 'Ocultar panel lateral' : 'Mostrar panel lateral'}
            className="hidden size-8 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-black/[0.05] hover:text-foreground lg:grid dark:hover:bg-white/[0.06]"
          >
            <PanelLeft className="size-4" />
          </button>
          <span className="text-xs text-muted-foreground">{t('stats.title')}</span>
          <ChevronRight className="size-3.5 text-muted-foreground/60" />
          <span className="text-xs font-medium text-foreground">{activeSectionLabel}</span>

          {/* Mobile Section Switcher */}
          <div className="ml-auto flex items-center gap-1 lg:hidden">
            {SECTIONS.map(({ id, labelKey }) => (
              <button
                key={id}
                type="button"
                onClick={() => setSection(id)}
                className={cn(
                  'cursor-pointer rounded-lg px-2 py-1 text-[11px] font-medium',
                  section === id ? 'bg-white text-[#0066FF] shadow-2xs dark:bg-[#111214]' : 'text-muted-foreground',
                )}
              >
                {t(labelKey)}
              </button>
            ))}
          </div>
        </div>

        {/* Single Internal Scroll Area — Full Canvas Width */}
        <div data-app-scroll className="min-h-0 min-w-0 flex-1 overflow-y-auto px-4 pt-5 pb-24 sm:px-8 md:py-6">
        <div className="w-full max-w-none space-y-6">
          {/* Common Top Header & Period Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
                {activeSectionLabel}
              </h1>
              <p className="text-xs font-normal text-muted-foreground">
                Período: <span className="font-medium text-foreground">{range.label}</span> ({formatDateEs(range.startIso)} –{' '}
                {formatDateEs(range.endIso)})
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Unified Capsule Period Selector */}
              <div className="inline-flex flex-wrap items-center gap-0.5 rounded-full bg-[#ECEEF2] p-1 dark:bg-zinc-800/80">
                {[
                  { id: 'last_month', label: t('stats.lastMonth') },
                  { id: 'last_3_months', label: t('stats.last3Months') },
                  { id: 'this_year', label: t('stats.thisYear') },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPeriodMode(opt.id)}
                    className={cn(
                      'cursor-pointer rounded-full px-3.5 py-1.5 text-xs transition-all select-none',
                      periodMode === opt.id
                        ? 'bg-white font-medium text-zinc-950 shadow-sm dark:bg-zinc-900 dark:text-white'
                        : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200',
                    )}
                  >
                    {opt.label}
                  </button>
                ))}

                {/* Specific Month 3x4 Grid Popover */}
                <Popover open={monthPickerOpen} onOpenChange={setMonthPickerOpen}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className={cn(
                        'inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs transition-all select-none',
                        periodMode === 'specific_month'
                          ? 'bg-white font-medium text-zinc-950 shadow-sm dark:bg-zinc-900 dark:text-white'
                          : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200',
                      )}
                    >
                      <Calendar className="size-3.5" />
                      {periodMode === 'specific_month' ? formatMonthLabel(specificMonth) : t('stats.specificMonth')}
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="end" sideOffset={8} className="w-64 rounded-2xl border border-[#E6E8EC] bg-white p-3 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
                    <div className="mb-2.5 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setPickerYear((y) => y - 1)}
                        className="grid size-7 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground"
                        aria-label="Año anterior"
                      >
                        <ChevronLeft className="size-4" />
                      </button>
                      <span className="text-xs font-semibold tabular-nums">{pickerYear}</span>
                      <button
                        type="button"
                        onClick={() => setPickerYear((y) => y + 1)}
                        className="grid size-7 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground"
                        aria-label="Año siguiente"
                      >
                        <ChevronRight className="size-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {MONTHS_SHORT.map((mLabel, idx) => {
                        const ym = `${pickerYear}-${pad2(idx + 1)}`;
                        const selected = periodMode === 'specific_month' && specificMonth === ym;
                        return (
                          <button
                            key={ym}
                            type="button"
                            onClick={() => {
                              setSpecificMonth(ym);
                              setPeriodMode('specific_month');
                              setMonthPickerOpen(false);
                            }}
                            className={cn(
                              'cursor-pointer rounded-xl py-2 text-xs font-medium transition-colors select-none',
                              selected
                                ? 'bg-[#0066FF] text-white'
                                : 'bg-[#F4F4F6] text-foreground hover:bg-[#EBF3FF] hover:text-[#0066FF] dark:bg-background',
                            )}
                          >
                            {mLabel}
                          </button>
                        );
                      })}
                    </div>
                  </PopoverContent>
                </Popover>
              </div>

              {/* CSV Export on table sections */}
              {section !== 'overview' ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleExportCsv}
                  className="h-9 cursor-pointer gap-1.5 rounded-xl bg-white text-xs font-medium select-none dark:bg-card"
                >
                  <Download className="size-3.5" />
                  Exportar CSV
                </Button>
              ) : null}
            </div>
          </div>

          {/* ═══════════════════════════════════════════════════════════════════
              SECCIÓN 1 — RESUMEN
          ═══════════════════════════════════════════════════════════════════ */}
          {section === 'overview' ? (
            <div className="space-y-5">
              {/* 4 KPI Cards */}
              <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
                <KpiCard
                  label="Eventos"
                  value={combinedServices.length}
                  hint={`${periodEvents.length} eventos · ${periodGuides.length} guías`}
                  icon={CalendarDays}
                />
                <KpiCard
                  label="Confirmados"
                  value={confirmedAssignmentsCount}
                  hint={`${activeMembersCount} miembros distintos`}
                  icon={UserCheck}
                />
                <KpiCard
                  label="Veces tocadas"
                  value={periodSongPlays.length}
                  hint={`${uniqueSongsInPeriod} canciones únicas`}
                  icon={Music}
                />
                <KpiCard
                  label="Miembros del equipo"
                  value={totalTeam}
                  hint="Registrados en SongStage"
                  icon={Users}
                />
              </div>

              {/* Central Chart / Summary Panel */}
              <div className="rounded-2xl border border-border/80 bg-white p-5 shadow-2xs dark:bg-card">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      Eventos, miembros confirmados y canciones
                    </h3>
                    <p className="text-xs font-normal text-muted-foreground">
                      Actividad registrada durante {range.label.toLowerCase()}
                    </p>
                  </div>
                  {chartBuckets.length > 0 ? (
                    <div className="flex items-center gap-3 text-[11px] font-medium text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="size-2.5 rounded-xs bg-[#12222A] dark:bg-sky-400" />
                        Eventos/Guías
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="size-2.5 rounded-xs bg-[#DEAF00]" />
                        Confirmados
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="size-2.5 rounded-xs bg-emerald-500" />
                        Canciones
                      </span>
                    </div>
                  ) : null}
                </div>

                {chartBuckets.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-[#F4F4F6]/60 px-6 py-12 text-center dark:bg-background/50">
                    <span className="grid size-11 place-items-center rounded-2xl bg-white text-muted-foreground shadow-2xs dark:bg-card">
                      <BarChart3 className="size-5" />
                    </span>
                    <p className="mt-3 text-sm font-semibold text-foreground">
                      No hay eventos ni cultos registrados en este período
                    </p>
                    <p className="mt-1 max-w-md text-xs font-normal text-muted-foreground">
                      Planifica un evento o crea una Guía de Culto para ver las métricas de canciones y participación
                      de tu equipo.
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      <Button asChild size="sm" className="cursor-pointer rounded-xl text-xs font-medium select-none">
                        <Link href="/events/new">
                          <Plus className="mr-1.5 size-3.5" />
                          Planificar un evento
                        </Link>
                      </Button>
                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="cursor-pointer rounded-xl text-xs font-medium select-none"
                      >
                        <Link href="/guides/new">
                          <ScrollText className="mr-1.5 size-3.5" />
                          Nueva Guía de Culto
                        </Link>
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex h-52 items-end gap-3 overflow-x-auto pt-4 pb-1">
                    {chartBuckets.map((b) => {
                      const hEv = Math.max(b.events > 0 ? 10 : 2, Math.round((b.events / maxBucketVal) * 140));
                      const hConf = Math.max(b.confirmed > 0 ? 10 : 2, Math.round((b.confirmed / maxBucketVal) * 140));
                      const hSongs = Math.max(b.songs > 0 ? 10 : 2, Math.round((b.songs / maxBucketVal) * 140));
                      return (
                        <div key={b.key} className="flex min-w-[54px] flex-1 flex-col items-center gap-2">
                          <div className="flex h-[145px] items-end gap-1">
                            <div
                              title={`${b.label}: ${b.events} eventos/guías`}
                              style={{ height: `${hEv}px` }}
                              className="w-3 rounded-t-md bg-[#12222A] transition-all dark:bg-sky-400"
                            />
                            <div
                              title={`${b.label}: ${b.confirmed} confirmados`}
                              style={{ height: `${hConf}px` }}
                              className="w-3 rounded-t-md bg-[#DEAF00] transition-all"
                            />
                            <div
                              title={`${b.label}: ${b.songs} canciones tocadas`}
                              style={{ height: `${hSongs}px` }}
                              className="w-3 rounded-t-md bg-emerald-500 transition-all"
                            />
                          </div>
                          <span className="truncate text-[10px] font-medium text-muted-foreground">{b.label}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Bottom Adoption / Team Activity Card */}
              <div className="rounded-2xl border border-border/80 bg-white p-5 shadow-2xs dark:bg-card">
                <div className="mb-4 flex items-center gap-2">
                  <Activity className="size-4 text-primary" />
                  <h3 className="text-sm font-semibold text-foreground">Adopción y actividad del equipo</h3>
                </div>
                <div className="grid gap-5 md:grid-cols-2">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-medium text-foreground">Participación del equipo en el período</span>
                      <span className="font-semibold text-foreground tabular-nums">{teamActivityPct}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#F4F4F6] dark:bg-background">
                      <div
                        style={{ width: `${teamActivityPct}%` }}
                        className="h-full rounded-full bg-[#12222A] transition-all dark:bg-sky-400"
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] font-normal text-muted-foreground">
                      {activeMembersCount} de {totalTeam} miembros participaron en eventos del período.
                    </p>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-medium text-foreground">Rotación del repertorio</span>
                      <span className="font-semibold text-foreground tabular-nums">{catalogRotationPct}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#F4F4F6] dark:bg-background">
                      <div
                        style={{ width: `${catalogRotationPct}%` }}
                        className="h-full rounded-full bg-[#DEAF00] transition-all"
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] font-normal text-muted-foreground">
                      {uniqueSongsInPeriod} de {totalCatalog} canciones del cancionero fueron cantadas.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {/* ═══════════════════════════════════════════════════════════════════
              SECCIÓN 2 — CANCIONES (REPERTORIO CANTADO)
          ═══════════════════════════════════════════════════════════════════ */}
          {section === 'songs' ? (
            <div className="space-y-4">
              {/* Último culto registrado */}
              <div className="rounded-2xl border border-border/80 bg-white p-4 shadow-2xs dark:bg-card">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                      Último culto registrado
                    </p>
                    {dataset.lastService ? (
                      <div className="mt-0.5 flex flex-wrap items-center gap-2">
                        <Link
                          href={dataset.lastService.href}
                          className="text-sm font-semibold text-foreground hover:text-primary"
                        >
                          {dataset.lastService.title}
                        </Link>
                        <span className="rounded-full bg-[#F4F4F6] px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums dark:bg-background">
                          {formatDateEs(dataset.lastService.date)}
                        </span>
                      </div>
                    ) : (
                      <p className="mt-0.5 text-xs font-normal text-muted-foreground">
                        Todavía no hay cultos ni eventos con canciones registradas.
                      </p>
                    )}
                  </div>
                  {dataset.lastService ? (
                    <Link
                      href={dataset.lastService.href}
                      className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                    >
                      Ver detalle
                      <ExternalLink className="size-3" />
                    </Link>
                  ) : null}
                </div>

                {dataset.lastService?.songs?.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {dataset.lastService.songs.map((s, idx) => (
                      <Link
                        key={`${s.songId}-${idx}`}
                        href={`/songs/${s.songId}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-[#F4F4F6] px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-primary/10 dark:bg-background"
                      >
                        <Music className="size-3 text-muted-foreground" />
                        <span>{s.title}</span>
                        {s.songKey ? (
                          <span className="rounded-full bg-white px-1.5 py-0.2 text-[10px] font-semibold text-chord dark:bg-card">
                            {s.songKey}
                          </span>
                        ) : null}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>

              {/* Filter Tabs + Search */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-0.5 rounded-full bg-[#ECEEF2] p-1 dark:bg-zinc-800/80">
                  <button
                    type="button"
                    onClick={() => setSongFilter('sung')}
                    className={cn(
                      'cursor-pointer rounded-full px-3.5 py-1.5 text-xs transition-all select-none',
                      songFilter === 'sung'
                        ? 'bg-white font-medium text-zinc-950 shadow-sm dark:bg-zinc-900 dark:text-white'
                        : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400',
                    )}
                  >
                    {t('stats.sung')} ({sungSongs.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSongFilter('unsung')}
                    className={cn(
                      'cursor-pointer rounded-full px-3.5 py-1.5 text-xs transition-all select-none',
                      songFilter === 'unsung'
                        ? 'bg-white font-medium text-zinc-950 shadow-sm dark:bg-zinc-900 dark:text-white'
                        : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400',
                    )}
                  >
                    {t('stats.unsung')} ({unsungSongs.length})
                  </button>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    value={songQuery}
                    onChange={(e) => setSongQuery(e.target.value)}
                    placeholder="Buscar canción o artista…"
                    className="h-9 w-full rounded-xl border border-border bg-white pr-3 pl-8 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-card"
                  />
                </div>
              </div>

              {/* Ranking Table */}
              <div className="overflow-hidden rounded-2xl border border-border/80 bg-white shadow-2xs dark:bg-card">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-border bg-[#F4F4F6]/70 text-[11px] font-medium text-muted-foreground dark:bg-background/60">
                        <th className="px-4 py-3">Título</th>
                        <th className="px-4 py-3">Artista</th>
                        <th className="px-4 py-3 text-center">Veces cantada en el período</th>
                        <th className="px-4 py-3 text-right">Última fecha cantada</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {(songFilter === 'sung' ? sungSongs : unsungSongs).length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-4 py-10 text-center text-xs text-muted-foreground">
                            {songFilter === 'sung'
                              ? 'No se cantaron canciones en el período seleccionado.'
                              : 'Todas las canciones coinciden como cantadas en este período.'}
                          </td>
                        </tr>
                      ) : (
                        (songFilter === 'sung' ? sungSongs : unsungSongs).map((s) => (
                          <tr key={s.id} className="transition-colors hover:bg-[#F4F4F6]/50 dark:hover:bg-background/40">
                            <td className="px-4 py-3 font-medium text-foreground">
                              <Link href={`/songs/${s.id}`} className="hover:text-primary hover:underline">
                                {s.title}
                              </Link>
                            </td>
                            <td className="px-4 py-3 font-normal text-muted-foreground">{s.artist}</td>
                            <td className="px-4 py-3 text-center">
                              <span
                                className={cn(
                                  'inline-flex min-w-7 items-center justify-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums',
                                  s.times >= 2
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                                    : s.times === 1
                                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                                      : 'bg-[#F4F4F6] text-muted-foreground dark:bg-background',
                                )}
                              >
                                {s.times}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right font-normal text-muted-foreground tabular-nums">
                              {formatDateEs(s.lastDate)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : null}

          {/* ═══════════════════════════════════════════════════════════════════
              SECCIÓN 3 — MIEMBROS
          ═══════════════════════════════════════════════════════════════════ */}
          {section === 'members' ? (
            <div className="space-y-4">
              {/* 4 KPI Cards */}
              <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
                <KpiCard label="Miembros activos" value={activeMembersCount} hint={`de ${totalTeam} en equipo`} icon={Users} />
                <KpiCard label="Confirmados" value={confirmedAssignmentsCount} hint="asignaciones confirmadas" icon={UserCheck} />
                <KpiCard
                  label="Tasa de rechazo del equipo"
                  value={`${teamDeclineRatePct}%`}
                  hint={declinedAssignmentsCount > 0 ? `${declinedAssignmentsCount} rechazos en período` : 'sin rechazos registrados'}
                  icon={Activity}
                />
                <KpiCard label="Eventos" value={periodEvents.length} hint="publicados en el período" icon={CalendarDays} />
              </div>

              <div className="flex items-center justify-end">
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    value={memberQuery}
                    onChange={(e) => setMemberQuery(e.target.value)}
                    placeholder="Buscar miembro o rol…"
                    className="h-9 w-full rounded-xl border border-border bg-white pr-3 pl-8 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-card"
                  />
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-border/80 bg-white shadow-2xs dark:bg-card">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-border bg-[#F4F4F6]/70 text-[11px] font-medium text-muted-foreground dark:bg-background/60">
                        <th className="px-4 py-3">Miembro</th>
                        <th className="px-4 py-3">Confirmado como</th>
                        <th className="px-4 py-3 text-center">Confirmados</th>
                        <th className="px-4 py-3 text-center">Rechazos</th>
                        <th className="px-4 py-3 text-center">Sin respuesta</th>
                        <th className="px-4 py-3 text-right">Último evento</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {memberRows.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-10 text-center text-xs text-muted-foreground">
                            No hay miembros registrados todavía. Puedes añadir integrantes desde{' '}
                            <Link href="/settings" className="font-medium text-primary hover:underline">
                              Ajustes
                            </Link>
                            .
                          </td>
                        </tr>
                      ) : (
                        memberRows.map((m) => (
                          <tr key={m.id} className="transition-colors hover:bg-[#F4F4F6]/50 dark:hover:bg-background/40">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2.5">
                                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#12222A] text-[11px] font-semibold text-white dark:bg-primary/20 dark:text-primary">
                                  {initialsOf(m.name)}
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate font-medium text-foreground">{m.name}</p>
                                  {m.inactive60 ? (
                                    <span className="mt-0.5 inline-block rounded-full bg-amber-100/80 px-2 py-0.2 text-[10px] font-medium text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
                                      Sin eventos en 60 días
                                    </span>
                                  ) : null}
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 font-normal text-muted-foreground">{m.roleSummary}</td>
                            <td className="px-4 py-3 text-center font-semibold text-foreground tabular-nums">
                              {m.confirmed}
                            </td>
                            <td className="px-4 py-3 text-center font-normal text-muted-foreground tabular-nums">
                              {m.declined}
                            </td>
                            <td className="px-4 py-3 text-center font-normal text-muted-foreground tabular-nums">
                              {m.noResponse}
                            </td>
                            <td className="px-4 py-3 text-right font-normal text-muted-foreground tabular-nums">
                              {formatDateEs(m.lastEventDate)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : null}

          {/* ═══════════════════════════════════════════════════════════════════
              SECCIÓN 4 — EVENTOS
          ═══════════════════════════════════════════════════════════════════ */}
          {section === 'events' ? (
            <div className="space-y-4">
              {combinedServices.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-white px-6 py-14 text-center dark:bg-card">
                  <span className="grid size-11 place-items-center rounded-2xl bg-[#F4F4F6] text-muted-foreground dark:bg-background">
                    <CalendarDays className="size-5" />
                  </span>
                  <p className="mt-3 text-sm font-semibold text-foreground">
                    Sin eventos en {range.label.toLowerCase()}
                  </p>
                  <p className="mt-1 max-w-sm text-xs font-normal text-muted-foreground">
                    Crea un nuevo evento o una Guía de Culto para comenzar a registrar el historial de servicios.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    <Button asChild size="sm" className="cursor-pointer rounded-xl text-xs font-medium select-none">
                      <Link href="/events/new">
                        <Plus className="mr-1.5 size-3.5" />
                        Planificar un evento
                      </Link>
                    </Button>
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="cursor-pointer rounded-xl text-xs font-medium select-none"
                    >
                      <Link href="/guides/new">
                        <ScrollText className="mr-1.5 size-3.5" />
                        Nueva Guía de Culto
                      </Link>
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="overflow-hidden rounded-2xl border border-border/80 bg-white shadow-2xs dark:bg-card">
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-border bg-[#F4F4F6]/70 text-[11px] font-medium text-muted-foreground dark:bg-background/60">
                          <th className="px-4 py-3">Fecha</th>
                          <th className="px-4 py-3">Tipo</th>
                          <th className="px-4 py-3">Título</th>
                          <th className="px-4 py-3 text-center">Canciones</th>
                          <th className="px-4 py-3 text-center">Confirmados</th>
                          <th className="px-4 py-3 text-right">Acción</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/70">
                        {combinedServices.map((ev) => (
                          <tr key={ev.key} className="transition-colors hover:bg-[#F4F4F6]/50 dark:hover:bg-background/40">
                            <td className="px-4 py-3 font-medium text-foreground tabular-nums">
                              {formatDateEs(ev.date)}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={cn(
                                  'inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold',
                                  ev.kind === 'guide'
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                                    : 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300',
                                )}
                              >
                                {ev.kind === 'guide' ? 'Guía de Culto' : 'Evento'}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-medium text-foreground">{ev.title}</p>
                              <p className="text-[11px] font-normal text-muted-foreground">{ev.subtitle}</p>
                            </td>
                            <td className="px-4 py-3 text-center font-semibold text-foreground tabular-nums">
                              {ev.songCount}
                            </td>
                            <td className="px-4 py-3 text-center font-normal text-muted-foreground tabular-nums">
                              {ev.kind === 'event' ? ev.confirmedCount : '—'}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <Link
                                href={ev.href}
                                className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                              >
                                Abrir
                                <ExternalLink className="size-3" />
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
        </div>
      </div>
    </div>
  );
}
