import Link from 'next/link';
import { ArrowRight, Bell, CalendarDays, CalendarPlus, ChevronRight, Heart, Music2, Plus, ScrollText, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { requireUserId } from '@/lib/session';
import { getTeamSettings, listTeamMembers } from '@/lib/team';
import { listSongs } from '@/lib/songs';
import { prepared } from '@/lib/db';

export const metadata = { title: 'Inicio' };
export const dynamic = 'force-dynamic';

const AVATAR_PALETTE = [
  'bg-[#33264a] text-[#c39bf5]',
  'bg-[#3d2c1e] text-[#f0a560]',
  'bg-[#1e3527] text-[#5bda77]',
  'bg-[#1f3245] text-[#4db0ff]',
  'bg-[#2e3033] text-[#a0a2ab]',
];

function initialsOf(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function buildWeekDays() {
  const today = new Date();
  const days = [];
  for (let i = 0; i < 12; i += 1) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    days.push({
      iso: d.toISOString().slice(0, 10),
      weekday: d.toLocaleDateString('es', { weekday: 'short' }).replace('.', ''),
      day: d.getDate(),
      isToday: i === 0,
    });
  }
  return days;
}

export default async function InicioPage() {
  const userId = await requireUserId();
  const team = getTeamSettings(userId);
  const members = listTeamMembers(userId);
  const songs = listSongs(userId);
  const savedSongs = songs.filter((s) => s.favourite).slice(0, 5);

  const todayIso = new Date().toISOString().slice(0, 10);
  const nextEvent =
    prepared(
      `SELECT id, title, event_date AS eventDate, event_time AS eventTime, location, guide_id AS guideId
       FROM events
       WHERE user_id = ? AND status IN ('published', 'scheduled') AND event_date >= ?
       ORDER BY event_date ASC, event_time ASC
       LIMIT 1`,
    ).get(userId, todayIso) ?? null;

  const nextEventSetlist = nextEvent
    ? prepared(
        `SELECT es.id,
                COALESCE(es.item_type, 'song') AS itemType,
                es.song_id AS songId,
                s.title AS songTitle,
                s.artist AS songArtist,
                COALESCE(NULLIF(es.song_key, ''), s.song_key, '') AS songKey,
                s.bpm AS songBpm,
                COALESCE(es.moment_title, '') AS momentTitle
         FROM event_setlist es
         LEFT JOIN songs s ON s.id = es.song_id
         WHERE es.event_id = ?
         ORDER BY es.sort_order ASC, es.id ASC
         LIMIT 6`,
      ).all(nextEvent.id)
    : [];

  const nextEventRoles = nextEvent
    ? prepared(
        `SELECT ea.position_name AS positionName, tm.name AS memberName
         FROM event_assignments ea
         INNER JOIN team_members tm ON tm.id = ea.member_id
         WHERE ea.event_id = ? AND ea.member_id IS NOT NULL
         ORDER BY ea.sort_order ASC
         LIMIT 4`,
      ).all(nextEvent.id)
    : [];

  const upcomingEventDates = new Set(
    prepared(
      `SELECT DISTINCT event_date AS eventDate
       FROM events
       WHERE user_id = ? AND status IN ('published', 'scheduled') AND event_date >= ?`,
    )
      .all(userId, todayIso)
      .map((r) => r.eventDate),
  );

  const nextEventDateParts = (() => {
    if (!nextEvent?.eventDate) return null;
    const m = String(nextEvent.eventDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    const monthShort = d.toLocaleDateString('es', { month: 'short' }).replace('.', '').toUpperCase();
    const weekdayShort = d.toLocaleDateString('es', { weekday: 'short' }).replace('.', '').toLowerCase();
    return { monthShort, dayNum: Number(m[3]), weekdayShort };
  })();

  const weekDays = buildWeekDays();
  const todayLabel = `${weekDays[0].weekday} ${weekDays[0].day}`;

  const nextEventPositionCount = nextEvent
    ? prepared('SELECT COUNT(*) AS cnt FROM event_assignments WHERE event_id = ?').get(nextEvent.id)?.cnt || 0
    : 0;

  return (
    <div className="flex min-h-full flex-1 flex-col">
      {/* ═══ MOBILE NATIVE BENTO DASHBOARD (< md) ═══ */}
      <div className="space-y-5 px-4 pt-5 pb-6 md:hidden">
        {/* Mobile Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight text-zinc-950 dark:text-white">Inicio</h1>
          <Link
            href="/events"
            aria-label="Notificaciones y eventos"
            className="grid size-10 place-items-center rounded-full border border-[#E6E8EC] bg-white text-zinc-700 shadow-2xs dark:border-zinc-800 dark:bg-[#111214] dark:text-zinc-200"
          >
            <Bell className="size-4" />
          </Link>
        </div>

        {/* 2-Column Bento Grid */}
        <div className="grid grid-cols-2 gap-3">
          {/* Left Tall Card: Equipo actual */}
          <Link
            href="/settings?tab=team"
            className="flex flex-col justify-between rounded-2xl border border-[#E6E8EC] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-zinc-800 dark:bg-[#111214]"
          >
            <div>
              <span className="inline-block rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-[10.5px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                Equipo actual
              </span>
              <p className="mt-2.5 line-clamp-2 text-lg leading-tight font-bold tracking-tight text-zinc-950 dark:text-white">
                {team.name}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {members.length} {members.length === 1 ? 'Miembro' : 'Miembros'}
              </p>
            </div>

            <div className="mt-5 flex items-center -space-x-2">
              {members.slice(0, 3).map((member, idx) => (
                <span
                  key={member.id}
                  className={`grid size-8 place-items-center rounded-full border-2 border-white text-[10.5px] font-bold dark:border-[#111214] ${
                    AVATAR_PALETTE[idx % AVATAR_PALETTE.length]
                  }`}
                >
                  {initialsOf(member.name)}
                </span>
              ))}
              {members.length > 3 ? (
                <span className="grid size-8 place-items-center rounded-full border-2 border-white bg-[#F3F4F6] text-[10.5px] font-semibold text-zinc-600 dark:border-[#111214] dark:bg-zinc-800 dark:text-zinc-300">
                  +{members.length - 3}
                </span>
              ) : null}
            </div>
          </Link>

          {/* Right Column: Mini Calendar (top) + Favoritos (bottom) */}
          <div className="flex flex-col gap-3">
            {/* Mini 4-Day Weekly Calendar */}
            <Link
              href="/events"
              className="rounded-2xl border border-[#E6E8EC] bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-zinc-800 dark:bg-[#111214]"
            >
              <div className="grid grid-cols-4 gap-1 text-center">
                {weekDays.slice(0, 4).map((d) => {
                  const hasEvent = upcomingEventDates.has(d.iso);
                  return (
                    <div key={d.iso} className="flex flex-col items-center gap-1">
                      <span className="text-[10px] text-muted-foreground capitalize">{d.weekday.slice(0, 3)}</span>
                      <span
                        className={`grid size-7 place-items-center rounded-full text-xs font-semibold tabular-nums ${
                          d.isToday
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-500/60 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : 'text-foreground'
                        }`}
                      >
                        {d.day}
                      </span>
                      <span className="flex h-1.5 items-center gap-0.5">
                        {d.isToday ? <span className="size-1.5 rounded-full bg-emerald-500" /> : null}
                        {hasEvent ? <span className="size-1.5 rounded-full bg-[#0066FF]" /> : null}
                      </span>
                    </div>
                  );
                })}
              </div>
            </Link>

            {/* Favoritos Card */}
            <Link
              href="/"
              className="flex flex-1 items-center justify-between rounded-2xl border border-[#E6E8EC] bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-zinc-800 dark:bg-[#111214]"
            >
              <div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Heart className="size-3.5 fill-rose-500 text-rose-500" />
                  <span>Favoritos</span>
                </div>
                <p className="mt-1 text-2xl font-bold tracking-tight text-zinc-950 tabular-nums dark:text-white">
                  {songs.filter((s) => s.favourite).length}
                </p>
              </div>
              <span className="grid size-8 place-items-center rounded-xl bg-[#F3F4F6] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                <ChevronRight className="size-4" />
              </span>
            </Link>
          </div>
        </div>

        {/* Section: Próximos */}
        <section className="space-y-2.5">
          <h2 className="text-base font-bold tracking-tight text-zinc-950 dark:text-white">Próximos</h2>
          {nextEvent ? (
            <Link
              href={`/events/${nextEvent.id}`}
              className="block rounded-2xl border border-[#E6E8EC] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-zinc-800 dark:bg-[#111214]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-medium text-muted-foreground">{team.name}</span>
                <span className="shrink-0 rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-[10.5px] font-medium text-zinc-600 tabular-nums dark:bg-zinc-800 dark:text-zinc-300">
                  {nextEventPositionCount} {nextEventPositionCount === 1 ? 'posición' : 'posiciones'}
                </span>
              </div>
              <p className="mt-1.5 text-base font-bold tracking-tight text-zinc-950 dark:text-white">
                {nextEvent.title}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                {nextEventDateParts ? `${nextEventDateParts.dayNum} ${nextEventDateParts.monthShort}` : nextEvent.eventDate}
                {nextEvent.eventTime ? ` • ${nextEvent.eventTime}` : ''}
              </p>
              {nextEventRoles.length > 0 ? (
                <div className="mt-3 flex items-center -space-x-1.5">
                  {nextEventRoles.slice(0, 4).map((r, idx) => (
                    <span
                      key={`${r.memberName}-${idx}`}
                      className={`grid size-7 place-items-center rounded-full border-2 border-white text-[10px] font-bold dark:border-[#111214] ${
                        AVATAR_PALETTE[idx % AVATAR_PALETTE.length]
                      }`}
                    >
                      {initialsOf(r.memberName)}
                    </span>
                  ))}
                </div>
              ) : null}
            </Link>
          ) : (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#E6E8EC] bg-white px-5 py-10 text-center dark:border-zinc-800 dark:bg-[#111214]">
              <CalendarDays className="size-7 text-zinc-400" />
              <p className="text-sm font-semibold text-foreground">Nada planificado todavía</p>
              <Link
                href="/events/new"
                className="mt-1 inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0066FF] px-4 text-xs font-medium text-white"
              >
                <Plus className="size-3.5" />
                Nuevo evento
              </Link>
            </div>
          )}
        </section>
      </div>

      {/* ═══ DESKTOP DASHBOARD (md+) ═══ */}
      <div className="mx-auto hidden w-full max-w-[1440px] flex-1 space-y-5 px-6 pt-6 pb-6 md:block">
        {/* Page Heading Row */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">Inicio</h1>
          <Link
            href="/events"
            title="Actividad y eventos"
            aria-label="Actividad y eventos"
            className="grid size-9 place-items-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <Bell className="size-4" />
          </Link>
        </div>

        {/* 2-Column Dashboard */}
        <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
          {/* Left Main Column */}
          <div className="space-y-6">
            {/* Next Event Card */}
            <section className="flex flex-col rounded-2xl border border-[#E6E8EC] bg-white p-5 shadow-2xs dark:border-zinc-800 dark:bg-[#111214]">
              {nextEvent ? (
                <div className="space-y-4">
                  {/* Event Header */}
                  <Link
                    href={`/events/${nextEvent.id}`}
                    className="group flex flex-wrap items-center justify-between gap-3 rounded-xl p-1 transition-colors hover:bg-[#F5F6F8]/70 dark:hover:bg-zinc-900/60"
                  >
                    <div className="flex items-center gap-3.5">
                      {/* Soft sky-blue date badge */}
                      <div className="flex size-13 shrink-0 flex-col items-center justify-center rounded-2xl bg-[#EBF3FF] text-[#0066FF] dark:bg-[#1f3245] dark:text-[#4db0ff]">
                        <span className="text-[10px] leading-none font-bold tracking-wider uppercase">
                          {nextEventDateParts?.monthShort || 'EVT'}
                        </span>
                        <span className="mt-0.5 text-xl leading-none font-bold tabular-nums">
                          {nextEventDateParts?.dayNum ?? '—'}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <h2 className="truncate text-lg font-semibold tracking-tight text-foreground group-hover:text-[#0066FF]">
                          {nextEvent.title}
                        </h2>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {nextEventDateParts?.weekdayShort ? `${nextEventDateParts.weekdayShort} ` : ''}
                          {nextEvent.eventTime || 'Hora por definir'}
                          {' · '}
                          {nextEvent.location || team.name}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {nextEventRoles.length > 0 ? (
                        <span className="hidden items-center gap-1.5 rounded-full bg-[#F3F4F6] px-3 py-1 text-[11px] font-medium text-foreground sm:inline-flex dark:bg-zinc-800">
                          <span className="truncate max-w-[200px]">
                            {nextEventRoles.map((r) => r.positionName).slice(0, 2).join(' · ')}
                          </span>
                          <span className="grid size-5 place-items-center rounded-full bg-[#12222A] text-[9px] font-bold text-white dark:bg-[#0066FF]">
                            {initialsOf(nextEventRoles[0].memberName)}
                          </span>
                        </span>
                      ) : null}
                      <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </Link>

                  {/* Event Setlist */}
                  <div className="space-y-2 border-t border-[#E6E8EC] pt-3.5 dark:border-zinc-800">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-muted-foreground">
                        Setlist ({nextEventSetlist.length})
                      </span>
                    </div>

                    {nextEventSetlist.length === 0 ? (
                      <p className="rounded-xl bg-[#F5F6F8] px-3.5 py-3 text-xs text-muted-foreground dark:bg-zinc-900">
                        Este evento aún no tiene canciones en su setlist.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {nextEventSetlist.map((item) => {
                          const isMoment = item.itemType === 'moment' || !item.songId;
                          return (
                            <div
                              key={item.id}
                              className="flex items-center justify-between gap-2.5 rounded-xl border border-[#E6E8EC] bg-[#F5F6F8]/60 px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900/60"
                            >
                              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground tabular-nums dark:bg-[#111214]">
                                  {nextEvent.eventTime || '—'}
                                </span>
                                <div className="min-w-0">
                                  {isMoment ? (
                                    <p className="truncate font-semibold text-foreground">{item.momentTitle || 'Momento'}</p>
                                  ) : (
                                    <Link
                                      href={`/songs/${item.songId}`}
                                      className="block truncate font-semibold text-foreground hover:text-[#0066FF] hover:underline"
                                    >
                                      {item.songTitle}
                                    </Link>
                                  )}
                                  <p className="truncate text-[11px] text-muted-foreground">
                                    {isMoment ? 'Momento del culto' : item.songArtist || 'Cancionero'}
                                  </p>
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-1.5">
                                {!isMoment && item.songKey ? (
                                  <span className="rounded-full border border-[#E6E8EC] bg-white px-2 py-0.5 text-[10.5px] font-semibold text-foreground dark:border-zinc-700 dark:bg-[#111214]">
                                    {item.songKey}
                                  </span>
                                ) : null}
                                {!isMoment && item.songBpm ? (
                                  <span className="rounded-full bg-white px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground tabular-nums dark:bg-[#111214]">
                                    {item.songBpm} BPM
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="flex justify-center pt-1.5">
                      <Link
                        href={`/events/${nextEvent.id}`}
                        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 text-xs font-medium text-foreground transition-colors hover:border-[#0066FF]/40 hover:text-[#0066FF] dark:border-zinc-800 dark:bg-zinc-900"
                      >
                        Ver setlist
                        <ArrowRight className="size-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex min-h-[280px] flex-col items-center justify-center gap-3 py-8 text-center">
                  <span className="grid size-14 place-items-center rounded-2xl bg-[#EBF3FF] text-[#0066FF] dark:bg-[#1f3245] dark:text-[#4db0ff]">
                    <CalendarDays className="size-7" />
                  </span>
                  <div className="space-y-1">
                    <h2 className="text-lg font-semibold tracking-tight">Planifica tu primer evento</h2>
                    <p className="max-w-sm text-xs text-muted-foreground">
                      Elige una plantilla, arma el setlist con canciones y momentos, y asigna a los participantes.
                    </p>
                  </div>
                  <Button
                    asChild
                    className="mt-2 h-10 gap-1.5 rounded-full bg-[#0066FF] px-5 text-xs font-medium text-white hover:bg-[#0055D6] active:scale-[0.98]"
                  >
                    <Link href="/events/new">
                      <Plus className="size-4" />
                      Nuevo evento
                    </Link>
                  </Button>
                </div>
              )}
            </section>

            {/* Empezar — Quick Cards */}
            <section className="space-y-3">
              <h2 className="text-sm font-semibold tracking-tight text-foreground">Empezar</h2>
              <div className="grid gap-3.5 sm:grid-cols-2">
                <Link
                  href="/guides"
                  className="group flex items-center gap-3.5 rounded-2xl border border-border bg-card p-4 transition-colors hover:bg-accent"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#12222A] text-[#DEAF00]">
                    <ScrollText className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">Guía de Culto</p>
                    <p className="truncate text-xs text-muted-foreground">Orden, alabanzas y PDF A4</p>
                  </div>
                </Link>

                <Link
                  href="/events"
                  className="group flex items-center gap-3.5 rounded-2xl border border-border bg-card p-4 transition-colors hover:bg-accent"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#1f3245] text-[#4db0ff]">
                    <CalendarPlus className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">Nuevo evento</p>
                    <p className="truncate text-xs text-muted-foreground">Planifica desde una plantilla</p>
                  </div>
                </Link>

                <Link
                  href="/songs/new"
                  className="group flex items-center gap-3.5 rounded-2xl border border-border bg-card p-4 transition-colors hover:bg-accent"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#1f3245] text-[#4db0ff]">
                    <Music2 className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">Añadir canciones</p>
                    <p className="truncate text-xs text-muted-foreground">Importa o escribe cifrados</p>
                  </div>
                </Link>

                <Link
                  href="/settings?tab=team"
                  className="group flex items-center gap-3.5 rounded-2xl border border-border bg-card p-4 transition-colors hover:bg-accent"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#1f3245] text-[#4db0ff]">
                    <Users className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">Gestionar equipo</p>
                    <p className="truncate text-xs text-muted-foreground">Miembros, grupos y roles</p>
                  </div>
                </Link>
              </div>
            </section>
          </div>

          {/* Right Sidebar Widgets */}
          <div className="space-y-4">
            {/* Equipo actual */}
            <Link
              href="/settings?tab=team"
              className="block rounded-2xl border border-border bg-card p-4 transition-colors hover:bg-accent/70"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-medium text-foreground">
                  Equipo actual
                </span>
                <ChevronRight className="size-4 text-muted-foreground" />
              </div>
              <p className="mt-3 text-xl font-bold tracking-tight">{team.name}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {members.length} {members.length === 1 ? 'miembro' : 'miembros'}
              </p>
              <div className="mt-4 flex -space-x-1.5">
                {members.slice(0, 5).map((member, idx) => (
                  <span
                    key={member.id}
                    title={member.name}
                    className={`grid size-8 place-items-center rounded-full border-2 border-card font-mono text-[11px] font-bold ${
                      AVATAR_PALETTE[idx % AVATAR_PALETTE.length]
                    }`}
                  >
                    {initialsOf(member.name)}
                  </span>
                ))}
                {members.length > 5 ? (
                  <span className="grid size-8 place-items-center rounded-full border-2 border-card bg-secondary font-mono text-[11px] font-semibold text-muted-foreground">
                    +{members.length - 5}
                  </span>
                ) : null}
              </div>
            </Link>

            {/* Calendario semanal */}
            <section className="rounded-2xl border border-border bg-card p-4">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-semibold capitalize">{todayLabel}</p>
                <Link
                  href="/events"
                  className="inline-flex items-center gap-0.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  Horario
                  <ChevronRight className="size-3.5" />
                </Link>
              </div>
              <div className="grid grid-cols-12 gap-0.5 text-center">
                {weekDays.map((d) => {
                  const hasEvent = upcomingEventDates.has(d.iso);
                  return (
                    <div key={d.iso} className="flex flex-col items-center gap-1">
                      <span className="text-[10px] text-muted-foreground">{d.weekday.slice(0, 3)}</span>
                      <span
                        className={`grid size-6 place-items-center rounded-full font-mono text-[11px] font-semibold ${
                          d.isToday
                            ? 'border border-emerald-500/70 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : 'text-foreground/85'
                        }`}
                      >
                        {d.day}
                      </span>
                      <span className="flex h-1.5 items-center gap-0.5">
                        {d.isToday ? <span className="size-1.5 rounded-full bg-emerald-500" /> : null}
                        {hasEvent ? <span className="size-1.5 rounded-full bg-[#0066FF]" /> : null}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Canciones guardadas */}
            <section className="rounded-2xl border border-border bg-card p-4">
              {savedSongs.length === 0 ? (
                <div className="space-y-2.5">
                  <Heart className="size-5 text-[#4db0ff]" />
                  <div>
                    <p className="text-sm font-semibold">Aún no hay canciones guardadas</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Toca el corazón en cualquier canción para tenerla a mano el domingo.
                    </p>
                  </div>
                  <Button asChild variant="secondary" size="sm" className="h-9 rounded-xl px-4 text-xs font-semibold">
                    <Link href="/">Explorar canciones</Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">Canciones guardadas</p>
                    <Heart className="size-4 fill-rose-500 text-rose-500" />
                  </div>
                  <ul className="space-y-1">
                    {savedSongs.map((song) => (
                      <li key={song.id}>
                        <Link
                          href={`/songs/${song.id}`}
                          className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-sm transition-colors hover:bg-accent"
                        >
                          <span className="truncate font-medium">{song.title}</span>
                          {song.songKey ? (
                            <span className="rounded-full bg-secondary px-2 py-0.5 font-mono text-[11px] font-bold text-chord">
                              {song.songKey}
                            </span>
                          ) : null}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
