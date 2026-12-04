'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Bell,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  ImagePlus,
  Info,
  ListMusic,
  MapPin,
  Play,
  Plus,
  ScrollText,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  CoverImageModal,
  DatePickerPopover,
  formatShortWeekdayDate,
  LocationPickerPopover,
  TimePickerPopover,
} from '@/components/event-pickers';
import {
  AddMomentModal,
  AddRehearsalModal,
  AddReminderModal,
  AddSongsModal,
  AssignMembersModal,
  PublishConfirmModal,
  SetlistManagerModal,
} from '@/components/event-modals';
import {
  createLinkedGuideForEventAction,
  deleteEventAction,
  duplicateEventAction,
  saveEventAction,
} from '@/app/events/actions';
import { KEY_ROOTS } from '@/lib/sheet/blocks';
import { cn } from '@/lib/utils';

const ALL_KEYS = KEY_ROOTS.flatMap((k) => [k, `${k}m`]);

function initialsOf(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function nextStatusOf(cur) {
  if (cur === 'confirmed') return 'pending';
  if (cur === 'pending') return 'declined';
  return 'confirmed';
}

export function EventEditor({
  initialEvent,
  members = [],
  templates = [],
  guides = [],
  songs = [],
  folders = [],
}) {
  const router = useRouter();

  const [event, setEvent] = useState(() => ({
    id: initialEvent.id ?? null,
    title: initialEvent.title ?? '',
    eventDate: initialEvent.eventDate ?? '',
    eventTime: initialEvent.eventTime ?? '',
    location: initialEvent.location ?? '',
    status: initialEvent.status === 'published' || initialEvent.status === 'scheduled' ? 'published' : 'draft',
    templateId: initialEvent.templateId ?? '',
    coverImage: initialEvent.coverImage ?? null,
    guideId: initialEvent.guideId ?? '',
    notes: initialEvent.notes ?? '',
    assignments: Array.isArray(initialEvent.assignments) ? initialEvent.assignments : [],
    rehearsals: Array.isArray(initialEvent.rehearsals) ? initialEvent.rehearsals : [],
    reminders: Array.isArray(initialEvent.reminders) ? initialEvent.reminders : [],
    setlist: Array.isArray(initialEvent.setlist) ? initialEvent.setlist : [],
  }));

  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState(null);

  // Modal open states
  const [coverModalOpen, setCoverModalOpen] = useState(false);
  const [assignModal, setAssignModal] = useState(null); // { groupName, positionName }
  const [rehearsalModalOpen, setRehearsalModalOpen] = useState(false);
  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [songsModalOpen, setSongsModalOpen] = useState(false);
  const [momentModalOpen, setMomentModalOpen] = useState(false);
  const [setlistModalOpen, setSetlistModalOpen] = useState(false);

  // Inline add group/position
  const [addingGroup, setAddingGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [addingPosForGroup, setAddingPosForGroup] = useState(null);
  const [newPosName, setNewPosName] = useState('');

  const membersById = useMemo(() => new Map(members.map((m) => [Number(m.id), m])), [members]);

  const setField = (key, val) => {
    setFeedback(null);
    setEvent((prev) => ({ ...prev, [key]: val }));
  };

  // Group assignments into: [{ groupName, positions: [{ positionName, entries: [...] }] }]
  const groupedRoles = useMemo(() => {
    const groupMap = new Map();
    for (const a of event.assignments) {
      const gName = a.groupName || 'General';
      const pName = a.positionName || 'Posición';
      if (!groupMap.has(gName)) groupMap.set(gName, new Map());
      const posMap = groupMap.get(gName);
      if (!posMap.has(pName)) posMap.set(pName, []);
      posMap.get(pName).push(a);
    }
    return [...groupMap.entries()].map(([groupName, posMap]) => ({
      groupName,
      positions: [...posMap.entries()].map(([positionName, entries]) => ({
        positionName,
        entries,
      })),
    }));
  }, [event.assignments]);

  const totalAssignedMembers = useMemo(
    () => new Set(event.assignments.filter((a) => a.memberId).map((a) => Number(a.memberId))).size,
    [event.assignments],
  );

  // Replace members for a given (groupName, positionName) from AssignMembersModal
  const handleSaveRoleMembers = (groupName, positionName, memberIds) => {
    setFeedback(null);
    setEvent((prev) => {
      const existingStatus = new Map();
      for (const a of prev.assignments) {
        if (a.groupName === groupName && a.positionName === positionName && a.memberId) {
          existingStatus.set(Number(a.memberId), a.responseStatus || 'confirmed');
        }
      }

      // Find first occurrence index to preserve position order
      const firstIdx = prev.assignments.findIndex(
        (a) => a.groupName === groupName && a.positionName === positionName,
      );
      const withoutRole = prev.assignments.filter(
        (a) => !(a.groupName === groupName && a.positionName === positionName),
      );

      const replacement =
        memberIds.length === 0
          ? [
              {
                id: `slot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                groupName,
                positionName,
                memberId: null,
                responseStatus: 'pending',
              },
            ]
          : memberIds.map((mId, idx) => ({
              id: `asg-${Date.now()}-${idx}-${mId}`,
              groupName,
              positionName,
              memberId: Number(mId),
              responseStatus: existingStatus.get(Number(mId)) || 'confirmed',
            }));

      const insertAt = firstIdx === -1 ? withoutRole.length : Math.min(firstIdx, withoutRole.length);
      const next = [...withoutRole];
      next.splice(insertAt, 0, ...replacement);
      return { ...prev, assignments: next };
    });
  };

  const toggleAssignmentStatus = (assignId) => {
    setFeedback(null);
    setEvent((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) =>
        a.id === assignId ? { ...a, responseStatus: nextStatusOf(a.responseStatus || 'confirmed') } : a,
      ),
    }));
  };

  const removePosition = (groupName, positionName) => {
    setEvent((prev) => ({
      ...prev,
      assignments: prev.assignments.filter(
        (a) => !(a.groupName === groupName && a.positionName === positionName),
      ),
    }));
  };

  const handleAddPosition = (groupName) => {
    const clean = newPosName.trim();
    if (!clean) return;
    setEvent((prev) => ({
      ...prev,
      assignments: [
        ...prev.assignments,
        {
          id: `pos-${Date.now()}`,
          groupName,
          positionName: clean,
          memberId: null,
          responseStatus: 'pending',
        },
      ],
    }));
    setNewPosName('');
    setAddingPosForGroup(null);
  };

  const handleAddGroup = () => {
    const clean = newGroupName.trim();
    if (!clean) return;
    setEvent((prev) => ({
      ...prev,
      assignments: [
        ...prev.assignments,
        {
          id: `grp-${Date.now()}`,
          groupName: clean,
          positionName: 'Participante',
          memberId: null,
          responseStatus: 'pending',
        },
      ],
    }));
    setNewGroupName('');
    setAddingGroup(false);
  };

  // Setlist helpers
  const handleAddSongs = (pickedSongs) => {
    setFeedback(null);
    setEvent((prev) => ({
      ...prev,
      setlist: [
        ...prev.setlist,
        ...pickedSongs.map((s, idx) => ({
          id: `sl-${Date.now()}-${idx}-${s.id}`,
          itemType: 'song',
          songId: s.id,
          songTitle: s.title,
          songArtist: s.artist || '',
          songKey: s.songKey || '',
          songBpm: s.bpm ?? null,
          momentTitle: '',
          notes: '',
        })),
      ],
    }));
  };

  const handleAddMoment = (momentItem) => {
    setFeedback(null);
    setEvent((prev) => ({
      ...prev,
      setlist: [...prev.setlist, momentItem],
    }));
  };

  const moveSetlistItem = (index, delta) => {
    const target = index + delta;
    setEvent((prev) => {
      if (target < 0 || target >= prev.setlist.length) return prev;
      const next = [...prev.setlist];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, setlist: next };
    });
  };

  const updateSetlistItem = (id, patch) => {
    setEvent((prev) => ({
      ...prev,
      setlist: prev.setlist.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    }));
  };

  const removeSetlistItem = (id) => {
    setEvent((prev) => ({
      ...prev,
      setlist: prev.setlist.filter((it) => it.id !== id),
    }));
  };

  const persistEvent = (targetStatus) => {
    setFeedback(null);
    startTransition(async () => {
      const payload = {
        ...event,
        status: targetStatus,
        templateId: event.templateId ? Number(event.templateId) : null,
        guideId: event.guideId ? Number(event.guideId) : null,
      };
      const res = await saveEventAction(payload);
      if (res?.id) {
        setEvent((prev) => ({ ...prev, id: res.id, status: targetStatus }));
        setFeedback(targetStatus === 'published' ? 'Evento publicado.' : 'Borrador guardado.');
        if (!event.id) {
          router.replace(`/events/${res.id}`);
        } else {
          router.refresh();
        }
      }
    });
  };

  const handleGenerateOrOpenGuide = () => {
    if (event.guideId) {
      router.push(`/guides/${event.guideId}`);
      return;
    }
    startTransition(async () => {
      const saved = await saveEventAction({
        ...event,
        status: event.status,
        templateId: event.templateId ? Number(event.templateId) : null,
        guideId: null,
      });
      const res = await createLinkedGuideForEventAction({
        eventId: saved.id,
        title: event.title || 'GUÍA DE DIRECCIÓN DE CULTO',
        serviceDate: event.eventDate || new Date().toISOString().slice(0, 10),
      });
      if (res?.guideId) {
        router.push(`/guides/${res.guideId}`);
      }
    });
  };

  const handleStartEvent = () => {
    if (event.guideId) {
      router.push(`/guides/${event.guideId}`);
      return;
    }
    const firstSong = event.setlist.find((s) => s.itemType !== 'moment' && s.songId);
    if (firstSong) {
      router.push(`/songs/${firstSong.songId}`);
      return;
    }
    persistEvent('published');
  };

  const handleDuplicateThisEvent = () => {
    if (!event.id) return;
    startTransition(async () => {
      const res = await duplicateEventAction(event.id);
      if (res?.id) router.push(`/events/${res.id}`);
    });
  };

  const handleDeleteThisEvent = () => {
    if (!event.id) {
      router.push('/events');
      return;
    }
    if (!window.confirm('¿Eliminar este evento de forma permanente?')) return;
    startTransition(async () => {
      await deleteEventAction(event.id);
      router.push('/events');
    });
  };

  const isPublished = event.status === 'published';
  const missingDateOrTime = !event.eventDate || !event.eventTime;

  const currentModalSelectedIds = useMemo(() => {
    if (!assignModal) return [];
    return event.assignments
      .filter(
        (a) =>
          a.groupName === assignModal.groupName &&
          a.positionName === assignModal.positionName &&
          a.memberId,
      )
      .map((a) => Number(a.memberId));
  }, [assignModal, event.assignments]);

  return (
    <div className="flex min-h-full flex-1 flex-col">
      {/* Sticky Top Action Bar */}
      <header className="sticky top-0 z-20 flex h-12 shrink-0 items-center justify-between gap-3 border-b border-black/[0.04] bg-[#F5F6F8]/95 px-5 backdrop-blur-sm dark:border-white/[0.06] dark:bg-[#18191C]/95">
        <div className="flex min-w-0 items-center gap-1.5 text-xs">
          <Link href="/events" className="font-medium text-muted-foreground hover:text-foreground">
            Eventos
          </Link>
          <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate font-semibold text-foreground">
            {event.title.trim() || 'Nuevo evento'}
          </span>
          {feedback ? (
            <span className="ml-2 hidden rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800 sm:inline-block dark:bg-emerald-900/40 dark:text-emerald-300">
              {feedback}
            </span>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="h-9 cursor-pointer rounded-xl px-3 text-xs font-medium text-muted-foreground hover:text-foreground select-none"
          >
            <Link href="/events">Cancelar</Link>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() => persistEvent(isPublished ? 'published' : 'draft')}
            className="h-9 cursor-pointer rounded-xl px-3.5 text-xs font-medium select-none"
          >
            {isPublished ? 'Guardar cambios' : 'Guardar borrador'}
          </Button>

          {isPublished ? (
            <Button
              type="button"
              size="sm"
              disabled={pending}
              onClick={handleStartEvent}
              className="h-9 cursor-pointer gap-1.5 rounded-xl bg-[#0B74DE] px-4 text-xs font-semibold text-white hover:bg-[#0964C2] select-none"
            >
              <Play className="size-3.5 fill-current" />
              Iniciar evento
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              disabled={pending}
              onClick={() => setPublishModalOpen(true)}
              className="h-9 cursor-pointer rounded-xl bg-[#0B74DE] px-4 text-xs font-semibold text-white hover:bg-[#0964C2] select-none"
            >
              Publicar evento
            </Button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <div className="mx-auto w-full max-w-[1280px] flex-1 space-y-5 p-5 sm:p-6">
        {/* ═══ 1. HERO CARD ═══ */}
        <section className="overflow-hidden rounded-2xl border border-border/80 bg-white shadow-2xs dark:bg-card">
          {event.coverImage ? (
            <div className="relative h-44 w-full bg-[#F4F4F6] dark:bg-background">
              <img src={event.coverImage} alt="Portada del evento" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => setCoverModalOpen(true)}
                className="absolute top-3 right-3 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl bg-black/60 px-3 text-xs font-medium text-white backdrop-blur-xs transition-colors hover:bg-black/75 select-none"
              >
                <ImagePlus className="size-3.5" />
                Cambiar portada
              </button>
            </div>
          ) : null}

          <div className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold',
                    isPublished
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
                  )}
                >
                  <span className={cn('size-2 rounded-full', isPublished ? 'bg-emerald-600' : 'bg-amber-600')} />
                  {isPublished ? 'Publicado' : 'Borrador'}
                </span>

                <select
                  aria-label="Plantilla del evento"
                  value={event.templateId}
                  onChange={(e) => setField('templateId', e.target.value)}
                  className="h-7 cursor-pointer rounded-full border border-border bg-[#F4F4F6] px-2.5 text-[11px] font-medium text-muted-foreground outline-none hover:text-foreground dark:bg-background"
                >
                  <option value="">Sin plantilla</option>
                  {templates.map((t) => (
                    <option key={t.id} value={t.id} className="bg-card text-foreground">
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              {!event.coverImage ? (
                <button
                  type="button"
                  onClick={() => setCoverModalOpen(true)}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-[#F4F4F6]/80 px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-[#0B74DE]/40 hover:text-foreground select-none dark:bg-background"
                >
                  <ImagePlus className="size-3.5" />
                  Añadir una foto de portada
                </button>
              ) : null}
            </div>

            {/* Inline Editable Title */}
            <input
              type="text"
              value={event.title}
              onChange={(e) => setField('title', e.target.value)}
              placeholder="Evento sin título"
              className="mt-4 w-full bg-transparent text-2xl font-semibold tracking-tight text-foreground outline-none placeholder:text-muted-foreground/50 sm:text-3xl"
            />

            {/* 3 Custom Popover Pills */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <DatePickerPopover
                value={event.eventDate}
                onChange={(val) => setField('eventDate', val)}
                placeholder="Elige una fecha"
              />
              <TimePickerPopover
                value={event.eventTime}
                onChange={(val) => setField('eventTime', val)}
                placeholder="Elige una hora"
              />
              <LocationPickerPopover
                value={event.location}
                onChange={(val) => setField('location', val)}
              />
            </div>
          </div>
        </section>

        {/* ═══ 2. SETLIST SECTION (INDIVIDUAL WHITE CARDS + "VER SETLIST →") ═══ */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ListMusic className="size-4 text-[#0B74DE]" />
              <h2 className="text-sm font-semibold text-foreground">Setlist</h2>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground shadow-2xs ring-1 ring-border tabular-nums dark:bg-card">
                {event.setlist.length}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSongsModalOpen(true)}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B74DE] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#0964C2] select-none"
              >
                <Plus className="size-3.5" />
                Añadir canciones
              </button>

              <button
                type="button"
                onClick={() => setMomentModalOpen(true)}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-white px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent select-none dark:bg-card"
              >
                <Sparkles className="size-3.5 text-muted-foreground" />
                Añadir momento
              </button>

              <button
                type="button"
                disabled={pending}
                onClick={handleGenerateOrOpenGuide}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border border-amber-300/70 bg-amber-50/80 px-3 text-xs font-medium text-amber-900 transition-colors hover:bg-amber-100/80 select-none dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-amber-200"
              >
                <ScrollText className="size-3.5" />
                {event.guideId ? 'Abrir Guía de Culto' : 'Generar Guía de Culto'}
              </button>
            </div>
          </div>

          {event.setlist.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-white px-5 py-8 text-center shadow-2xs dark:bg-card">
              <p className="text-xs font-medium text-muted-foreground">
                Aún no hay canciones ni momentos en el Setlist. Usa{' '}
                <span className="font-semibold text-foreground">+ Añadir canciones</span> o{' '}
                <span className="font-semibold text-foreground">Añadir momento</span> para armar el orden del servicio.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {event.setlist.map((item) => {
                const isMoment = item.itemType === 'moment' || !item.songId;
                return (
                  <div
                    key={item.id}
                    className="group flex items-center justify-between gap-3 rounded-2xl border border-border/80 bg-white px-4 py-3 shadow-2xs transition-colors hover:border-[#0B74DE]/35 dark:bg-card"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="shrink-0 rounded-full bg-[#F4F4F6] px-2.5 py-1 text-[11px] font-medium text-muted-foreground tabular-nums dark:bg-background">
                        {event.eventTime || '—'}
                      </span>

                      <div className="min-w-0 flex-1">
                        {isMoment ? (
                          <p className="flex items-center gap-1.5 truncate text-xs font-semibold text-foreground">
                            <Sparkles className="size-3.5 shrink-0 text-amber-600" />
                            <span className="truncate">{item.momentTitle || 'Momento'}</span>
                          </p>
                        ) : (
                          <Link
                            href={`/songs/${item.songId}`}
                            className="block truncate text-xs font-semibold text-foreground hover:text-[#0B74DE] hover:underline"
                          >
                            {item.songTitle || 'Canción'}
                          </Link>
                        )}
                        <p className="mt-0.5 truncate text-[11px] font-normal text-muted-foreground">
                          {isMoment ? item.notes || 'Momento del culto' : item.songArtist || 'Sin artista'}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {!isMoment && item.songKey ? (
                        <span className="inline-flex min-w-7 items-center justify-center rounded-full border border-border bg-[#F4F4F6]/80 px-2.5 py-0.5 text-[11px] font-semibold text-foreground dark:bg-background">
                          {item.songKey}
                        </span>
                      ) : null}

                      {!isMoment && item.songBpm ? (
                        <span className="rounded-full bg-[#F4F4F6] px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums dark:bg-background">
                          {item.songBpm} BPM
                        </span>
                      ) : null}

                      <button
                        type="button"
                        onClick={() => removeSetlistItem(item.id)}
                        title="Quitar del setlist"
                        className="grid size-7 cursor-pointer place-items-center rounded-lg text-muted-foreground opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Centered "Ver setlist →" Button */}
              <div className="flex justify-center pt-1.5">
                <button
                  type="button"
                  onClick={() => setSetlistModalOpen(true)}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-white px-4 text-xs font-semibold text-foreground shadow-2xs transition-colors hover:border-[#0B74DE]/40 hover:text-[#0B74DE] select-none dark:bg-card"
                >
                  Ver setlist
                  <ArrowRight className="size-3.5" />
                </button>
              </div>
            </div>
          )}
        </section>

        {/* ═══ 3. TWO-COLUMN BODY: LEFT PARTICIPANTS / RIGHT REHEARSALS, REMINDERS & EVENT ═══ */}
        <div className="grid gap-5 lg:grid-cols-12">
          {/* LEFT COLUMN (8 cols): Participants */}
          <div className="space-y-4 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="size-4 text-[#0B74DE]" />
                <h2 className="text-sm font-semibold text-foreground">Participantes por categoría de rol</h2>
              </div>

              {addingGroup ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddGroup()}
                    placeholder="Nombre del grupo…"
                    autoFocus
                    className="h-8 w-44 rounded-lg border border-input bg-white px-2.5 text-xs outline-none dark:bg-card"
                  />
                  <Button type="button" size="sm" onClick={handleAddGroup} className="h-8 cursor-pointer rounded-lg text-xs">
                    Añadir
                  </Button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingGroup(false);
                      setNewGroupName('');
                    }}
                    className="grid size-8 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-accent"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingGroup(true)}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border border-border bg-white px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground select-none dark:bg-card"
                >
                  <Plus className="size-3.5" />
                  Añadir categoría
                </button>
              )}
            </div>

            {missingDateOrTime ? (
              <div className="flex items-center gap-2.5 rounded-xl border border-sky-200/80 bg-sky-50/80 px-3.5 py-2.5 text-xs text-sky-900 dark:border-sky-900/50 dark:bg-sky-950/40 dark:text-sky-200">
                <Info className="size-4 shrink-0 text-[#0B74DE]" />
                <span>Elige una fecha y hora para asignar participantes.</span>
              </div>
            ) : null}

            <div className="grid gap-3.5 sm:grid-cols-2">
              {groupedRoles.map(({ groupName, positions }) => {
                const assignedEntries = positions.flatMap((p) => p.entries).filter((e) => Boolean(e.memberId));
                const confirmedEntries = assignedEntries.filter((e) => (e.responseStatus || 'confirmed') === 'confirmed');
                const totalSlots = Math.max(positions.length, assignedEntries.length);

                return (
                  <div
                    key={groupName}
                    className="flex flex-col rounded-2xl border border-border/80 bg-white p-4 shadow-2xs dark:bg-card"
                  >
                    <div className="mb-3 flex items-start justify-between gap-2 border-b border-border/70 pb-2.5">
                      <div>
                        <h3 className="text-sm font-semibold text-foreground">{groupName}</h3>
                        <p className="mt-0.5 text-[11px] font-normal text-muted-foreground tabular-nums">
                          {confirmedEntries.length}/{totalSlots} confirmados
                        </p>
                      </div>
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums',
                          confirmedEntries.length >= positions.length && positions.length > 0
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                            : 'bg-[#F4F4F6] text-muted-foreground dark:bg-background',
                        )}
                      >
                        {confirmedEntries.length}/{totalSlots}
                      </span>
                    </div>

                    <div className="flex-1 space-y-2.5">
                      {positions.map(({ positionName, entries }) => {
                        const assigned = entries.filter((e) => Boolean(e.memberId));
                        return (
                          <div key={positionName} className="group space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex min-w-0 items-center gap-1">
                                <span className="truncate text-xs font-medium text-foreground">{positionName}</span>
                                <button
                                  type="button"
                                  onClick={() => removePosition(groupName, positionName)}
                                  title="Quitar posición"
                                  className="grid size-5 shrink-0 cursor-pointer place-items-center rounded text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
                                >
                                  <X className="size-3" />
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => setAssignModal({ groupName, positionName })}
                                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-dashed border-border bg-white px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-[#0B74DE]/60 hover:text-[#0B74DE] select-none dark:bg-card"
                              >
                                <UserPlus className="size-3" />
                                {assigned.length > 0 ? 'Editar' : 'Asignar a alguien'}
                              </button>
                            </div>

                            {assigned.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5 pl-0.5">
                                {assigned.map((asg) => {
                                  const m = membersById.get(Number(asg.memberId));
                                  const status = asg.responseStatus || 'confirmed';
                                  return (
                                    <button
                                      key={asg.id}
                                      type="button"
                                      onClick={() => toggleAssignmentStatus(asg.id)}
                                      title="Clic para alternar estado (Confirmado / Pendiente / Rechazado)"
                                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-[#F4F4F6]/80 py-0.5 pr-2 pl-0.5 text-[11px] font-medium text-foreground transition-colors hover:border-[#0B74DE]/50 select-none dark:bg-background"
                                    >
                                      <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[#12222A] text-[9px] font-semibold text-white dark:bg-primary/25 dark:text-primary">
                                        {initialsOf(m?.name || '?')}
                                      </span>
                                      <span className="max-w-[110px] truncate">{m?.name || 'Miembro'}</span>
                                      {status === 'confirmed' ? (
                                        <CheckCircle2 className="size-3.5 shrink-0 text-emerald-600" />
                                      ) : status === 'pending' ? (
                                        <Clock className="size-3.5 shrink-0 text-amber-500" />
                                      ) : (
                                        <XCircle className="size-3.5 shrink-0 text-rose-500" />
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>

                    {/* Add Position inline */}
                    <div className="mt-3 border-t border-border/60 pt-2.5">
                      {addingPosForGroup === groupName ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={newPosName}
                            onChange={(e) => setNewPosName(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleAddPosition(groupName)}
                            placeholder="Ej. Teclado, Batería…"
                            autoFocus
                            className="h-7 flex-1 rounded-lg border border-input bg-background px-2 text-xs outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddPosition(groupName)}
                            className="h-7 cursor-pointer rounded-lg bg-[#0B74DE] px-2.5 text-[11px] font-medium text-white"
                          >
                            OK
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAddingPosForGroup(null);
                              setNewPosName('');
                            }}
                            className="grid size-7 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-accent"
                          >
                            <X className="size-3" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setAddingPosForGroup(groupName);
                            setNewPosName('');
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-[#0B74DE] select-none"
                        >
                          <Plus className="size-3" />
                          Añadir posición
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT COLUMN (4 cols): Rehearsals, Reminders, Event Actions */}
          <div className="space-y-4 lg:col-span-4">
            {/* Ensayos Card */}
            <div className="rounded-2xl border border-border/80 bg-white p-4 shadow-2xs dark:bg-card">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CalendarClock className="size-4 text-[#0B74DE]" />
                  <h3 className="text-sm font-semibold text-foreground">Ensayos</h3>
                </div>
                <span className="rounded-full bg-[#F4F4F6] px-2 py-0.5 text-[10px] font-semibold text-muted-foreground tabular-nums dark:bg-background">
                  {event.rehearsals.length}
                </span>
              </div>

              {event.rehearsals.length === 0 ? (
                <p className="mb-3 text-xs font-normal text-muted-foreground">
                  Todavía no hay ensayos programados para este evento.
                </p>
              ) : (
                <div className="mb-3 space-y-2">
                  {event.rehearsals.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-start justify-between gap-2 rounded-xl border border-border/70 bg-[#F4F4F6]/60 p-2.5 text-xs dark:bg-background/60"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-semibold text-foreground">{r.name || 'Ensayo'}</p>
                        <p className="text-[11px] font-medium text-muted-foreground tabular-nums">
                          {r.rehearsalDate ? formatShortWeekdayDate(r.rehearsalDate) : 'Sin fecha'}
                          {r.rehearsalTime ? ` · ${r.rehearsalTime}` : ''}
                        </p>
                        {r.location ? (
                          <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                            <MapPin className="size-3 shrink-0" />
                            <span className="truncate">{r.location}</span>
                          </p>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setEvent((prev) => ({
                            ...prev,
                            rehearsals: prev.rehearsals.filter((x) => x.id !== r.id),
                          }))
                        }
                        className="grid size-6 shrink-0 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => setRehearsalModalOpen(true)}
                className="flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-border text-xs font-medium text-muted-foreground transition-colors hover:border-[#0B74DE]/50 hover:text-[#0B74DE] select-none"
              >
                <Plus className="size-3.5" />
                Añadir ensayo
              </button>
            </div>

            {/* Recordatorios Card */}
            <div className="rounded-2xl border border-border/80 bg-white p-4 shadow-2xs dark:bg-card">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Bell className="size-4 text-[#0B74DE]" />
                  <h3 className="text-sm font-semibold text-foreground">Recordatorios</h3>
                </div>
                <span className="rounded-full bg-[#F4F4F6] px-2 py-0.5 text-[10px] font-semibold text-muted-foreground tabular-nums dark:bg-background">
                  {event.reminders.length}
                </span>
              </div>

              {event.reminders.length === 0 ? (
                <p className="mb-3 text-xs font-normal text-muted-foreground">
                  Añade recordatorios previos para notificar al equipo.
                </p>
              ) : (
                <div className="mb-3 space-y-2">
                  {event.reminders.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-start justify-between gap-2 rounded-xl border border-border/70 bg-[#F4F4F6]/60 p-2.5 text-xs dark:bg-background/60"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-semibold text-foreground">{r.title || 'Equipo de alabanza'}</p>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-amber-100 px-2 py-0.2 text-[10px] font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                            {r.timingLabel}
                          </span>
                          <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                            {r.reminderTime || '08:00'}
                          </span>
                          {r.saveAsTemplate ? (
                            <span className="rounded-full bg-[#0B74DE]/10 px-2 py-0.2 text-[10px] font-medium text-[#0B74DE]">
                              Plantilla
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setEvent((prev) => ({
                            ...prev,
                            reminders: prev.reminders.filter((x) => x.id !== r.id),
                          }))
                        }
                        className="grid size-6 shrink-0 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => setReminderModalOpen(true)}
                className="flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-border text-xs font-medium text-muted-foreground transition-colors hover:border-[#0B74DE]/50 hover:text-[#0B74DE] select-none"
              >
                <Plus className="size-3.5" />
                Añadir recordatorio
              </button>
            </div>

            {/* Bottom-Right "Evento" Quick Actions Card */}
            <div className="rounded-2xl border border-border/80 bg-white p-4 shadow-2xs dark:bg-card">
              <h3 className="mb-3 text-sm font-semibold text-foreground">Evento</h3>
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={!event.id || pending}
                  onClick={handleDuplicateThisEvent}
                  className="flex h-9 w-full cursor-pointer items-center gap-2 rounded-xl border border-border bg-[#F4F4F6]/60 px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-45 select-none dark:bg-background/60"
                >
                  <Copy className="size-3.5 text-muted-foreground" />
                  Duplicar evento
                </button>

                <button
                  type="button"
                  disabled={pending}
                  onClick={handleDeleteThisEvent}
                  className="flex h-9 w-full cursor-pointer items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-3 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100/80 select-none dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300"
                >
                  <Trash2 className="size-3.5" />
                  Eliminar evento
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ═══ MODALS ═══ */}
      <CoverImageModal
        open={coverModalOpen}
        currentCover={event.coverImage}
        onClose={() => setCoverModalOpen(false)}
        onSave={(img) => setField('coverImage', img)}
      />

      <AssignMembersModal
        open={Boolean(assignModal)}
        groupName={assignModal?.groupName}
        positionName={assignModal?.positionName}
        members={members}
        initialSelectedIds={currentModalSelectedIds}
        onClose={() => setAssignModal(null)}
        onSave={(ids) => {
          if (assignModal) {
            handleSaveRoleMembers(assignModal.groupName, assignModal.positionName, ids);
          }
        }}
      />

      <AddRehearsalModal
        open={rehearsalModalOpen}
        defaultDate={event.eventDate}
        onClose={() => setRehearsalModalOpen(false)}
        onSave={(item) => {
          setFeedback(null);
          setEvent((prev) => ({ ...prev, rehearsals: [...prev.rehearsals, item] }));
        }}
      />

      <AddReminderModal
        open={reminderModalOpen}
        onClose={() => setReminderModalOpen(false)}
        onSave={(item) => {
          setFeedback(null);
          setEvent((prev) => ({ ...prev, reminders: [...prev.reminders, item] }));
        }}
      />

      <PublishConfirmModal
        open={publishModalOpen}
        assignedCount={totalAssignedMembers}
        onClose={() => setPublishModalOpen(false)}
        onConfirm={() => persistEvent('published')}
      />

      <AddSongsModal
        open={songsModalOpen}
        songs={songs}
        folders={folders}
        onClose={() => setSongsModalOpen(false)}
        onAdd={handleAddSongs}
      />

      <AddMomentModal
        open={momentModalOpen}
        onClose={() => setMomentModalOpen(false)}
        onAdd={handleAddMoment}
      />

      <SetlistManagerModal
        open={setlistModalOpen}
        eventTitle={event.title}
        eventTime={event.eventTime}
        setlist={event.setlist}
        onClose={() => setSetlistModalOpen(false)}
        onMove={moveSetlistItem}
        onUpdateItem={updateSetlistItem}
        onRemove={removeSetlistItem}
        onOpenAddSongs={() => {
          setSetlistModalOpen(false);
          setSongsModalOpen(true);
        }}
        onOpenAddMoment={() => {
          setSetlistModalOpen(false);
          setMomentModalOpen(true);
        }}
      />
    </div>
  );
}
