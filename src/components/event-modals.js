'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  Bookmark,
  CalendarClock,
  Check,
  ExternalLink,
  Folder,
  ListMusic,
  Music,
  Plus,
  Search,
  Send,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { DatePickerPopover, TimePickerPopover } from '@/components/event-pickers';
import { KEY_ROOTS } from '@/lib/sheet/blocks';
import { cn } from '@/lib/utils';

const ALL_KEYS = KEY_ROOTS.flatMap((k) => [k, `${k}m`]);

function initialsOf(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function ModalShell({ open, title, subtitle, icon: Icon, onClose, onConfirm, confirmLabel, confirmDisabled = false, leftFooter = null, children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'Enter' && !confirmDisabled) {
        const tag = (e.target?.tagName || '').toLowerCase();
        if (tag === 'textarea') return;
        e.preventDefault();
        onConfirm();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, confirmDisabled, onClose, onConfirm]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[88vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-2xl dark:bg-card">
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-2 border-b border-border px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            {Icon ? (
              <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-[#0B74DE]/10 text-[#0B74DE]">
                <Icon className="size-4" />
              </span>
            ) : null}
            <div>
              <h3 className="text-sm font-semibold text-foreground">{title}</h3>
              {subtitle ? <p className="text-[11px] font-normal text-muted-foreground">{subtitle}</p> : null}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">{children}</div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border bg-[#F4F4F6]/60 px-5 py-3 dark:bg-background/50">
          <div className="text-xs font-medium text-muted-foreground">{leftFooter}</div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-white px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent select-none dark:bg-card"
            >
              Cancelar
              <kbd className="rounded bg-[#F4F4F6] px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground dark:bg-background">
                Esc
              </kbd>
            </button>
            <button
              type="button"
              disabled={confirmDisabled}
              onClick={onConfirm}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B74DE] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0964C2] disabled:cursor-not-allowed disabled:opacity-45 select-none"
            >
              {confirmLabel}
              <kbd className="rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-medium text-white">↵</kbd>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── 1. ASSIGN MEMBERS MODAL ─── */
export function AssignMembersModal({
  open,
  groupName,
  positionName,
  members = [],
  initialSelectedIds = [],
  onClose,
  onSave,
}) {
  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState(() => new Set(initialSelectedIds));

  useEffect(() => {
    if (open) {
      setSelectedIds(new Set(initialSelectedIds.map(Number)));
      setQuery('');
    }
  }, [open, initialSelectedIds]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) => m.name.toLowerCase().includes(q) || (m.role || '').toLowerCase().includes(q),
    );
  }, [members, query]);

  const toggle = (id) => {
    const num = Number(id);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(num)) next.delete(num);
      else next.add(num);
      return next;
    });
  };

  return (
    <ModalShell
      open={open}
      title={positionName || 'Asignar miembros'}
      subtitle={groupName}
      icon={Users}
      onClose={onClose}
      onConfirm={() => {
        onSave([...selectedIds]);
        onClose();
      }}
      confirmLabel="Añadir miembros"
      leftFooter={
        <span className="tabular-nums">
          {selectedIds.size} {selectedIds.size === 1 ? 'seleccionado' : 'seleccionados'}
        </span>
      }
    >
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar miembros"
            autoFocus
            className="h-9 w-full rounded-xl border border-input bg-background pr-3 pl-9 text-xs outline-none focus-visible:ring-2 focus-visible:ring-[#0B74DE]"
          />
        </div>

        <div className="max-h-64 space-y-1 overflow-y-auto pr-0.5">
          {filtered.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">No se encontraron miembros.</p>
          ) : (
            filtered.map((m) => {
              const checked = selectedIds.has(Number(m.id));
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggle(m.id)}
                  className={cn(
                    'flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition-colors',
                    checked ? 'bg-[#0B74DE]/8' : 'hover:bg-[#F4F4F6] dark:hover:bg-background',
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#12222A] text-[11px] font-semibold text-white dark:bg-primary/25 dark:text-primary">
                      {initialsOf(m.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-foreground">{m.name}</p>
                      <p className="truncate text-[11px] font-normal text-muted-foreground">{m.role || 'Miembro'}</p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      'grid size-5 shrink-0 place-items-center rounded-md border transition-colors',
                      checked
                        ? 'border-[#0B74DE] bg-[#0B74DE] text-white'
                        : 'border-border bg-white dark:bg-card',
                    )}
                  >
                    {checked ? <Check className="size-3.5" /> : null}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </ModalShell>
  );
}

/* ─── 2. ADD REHEARSAL MODAL ─── */
export function AddRehearsalModal({ open, defaultDate = '', onClose, onSave }) {
  const [name, setName] = useState('Ensayo');
  const [rehearsalDate, setRehearsalDate] = useState(defaultDate);
  const [rehearsalTime, setRehearsalTime] = useState('19:30');
  const [location, setLocation] = useState('');

  useEffect(() => {
    if (open) {
      setName('Ensayo');
      setRehearsalDate(defaultDate || '');
      setRehearsalTime('19:30');
      setLocation('');
    }
  }, [open, defaultDate]);

  return (
    <ModalShell
      open={open}
      title="Añadir ensayo"
      icon={CalendarClock}
      onClose={onClose}
      confirmDisabled={!name.trim()}
      onConfirm={() => {
        onSave({
          id: `reh-${Date.now()}`,
          name: name.trim() || 'Ensayo',
          rehearsalDate,
          rehearsalTime,
          location: location.trim(),
          notes: '',
        });
        onClose();
      }}
      confirmLabel="Añadir ensayo"
    >
      <div className="space-y-3.5">
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-foreground">
            Nombre <span className="text-destructive">*</span>
          </span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ensayo"
            autoFocus
            className="h-10 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-[#0B74DE]"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-foreground">Fecha</span>
            <DatePickerPopover
              value={rehearsalDate}
              onChange={setRehearsalDate}
              placeholder="Elige una fecha"
              variant="input"
            />
          </div>
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-foreground">Hora</span>
            <TimePickerPopover
              value={rehearsalTime}
              onChange={setRehearsalTime}
              placeholder="Elige una hora"
              variant="input"
            />
          </div>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-foreground">Ubicación o nota (opcional)</span>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Ej. Templo principal · Prueba de sonido"
            className="h-10 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-[#0B74DE]"
          />
        </label>
      </div>
    </ModalShell>
  );
}

/* ─── 3. ADD REMINDER MODAL ─── */
const DAYS_BEFORE_OPTIONS = ['El mismo día', '1 día', '2 días', '1 semana'];

export function AddReminderModal({ open, onClose, onSave }) {
  const [title, setTitle] = useState('');
  const [timingLabel, setTimingLabel] = useState('1 día');
  const [reminderTime, setReminderTime] = useState('08:00');
  const [saveAsTemplate, setSaveAsTemplate] = useState(false);

  useEffect(() => {
    if (open) {
      setTitle('');
      setTimingLabel('1 día');
      setReminderTime('08:00');
      setSaveAsTemplate(false);
    }
  }, [open]);

  return (
    <ModalShell
      open={open}
      title="Añadir recordatorio"
      icon={Bell}
      onClose={onClose}
      onConfirm={() => {
        onSave({
          id: `rem-${Date.now()}`,
          title: title.trim() || 'Equipo de alabanza',
          timingLabel,
          reminderTime,
          message: '',
          saveAsTemplate,
        });
        onClose();
      }}
      confirmLabel="Añadir recordatorio"
    >
      <div className="space-y-3.5">
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-foreground">Título</span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Equipo de alabanza"
            autoFocus
            className="h-10 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-[#0B74DE]"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-foreground">Días antes</span>
            <select
              value={timingLabel}
              onChange={(e) => setTimingLabel(e.target.value)}
              className="h-10 w-full cursor-pointer rounded-xl border border-input bg-background px-3 text-xs font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-[#0B74DE]"
            >
              {DAYS_BEFORE_OPTIONS.map((opt) => (
                <option key={opt} value={opt} className="bg-card text-foreground">
                  {opt}
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-foreground">Hora</span>
            <TimePickerPopover
              value={reminderTime}
              onChange={setReminderTime}
              placeholder="08:00"
              variant="input"
            />
          </div>
        </div>

        {/* Save as Template Switch */}
        <div className="flex items-center justify-between rounded-xl border border-border bg-[#F4F4F6]/60 px-3.5 py-2.5 dark:bg-background/60">
          <div>
            <p className="text-xs font-medium text-foreground">Guardar como plantilla</p>
            <p className="text-[11px] font-normal text-muted-foreground">Reutilizar este recordatorio en futuros eventos</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={saveAsTemplate}
            onClick={() => setSaveAsTemplate((v) => !v)}
            className={cn(
              'relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors',
              saveAsTemplate ? 'bg-[#0B74DE]' : 'bg-zinc-300 dark:bg-zinc-700',
            )}
          >
            <span
              className={cn(
                'inline-block size-4 rounded-full bg-white shadow-xs transition-transform',
                saveAsTemplate ? 'translate-x-4.5' : 'translate-x-0.5',
              )}
            />
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

/* ─── 4. PUBLISH CONFIRMATION MODAL ─── */
export function PublishConfirmModal({ open, assignedCount = 0, onClose, onConfirm }) {
  const memberLabel =
    assignedCount === 1 ? '1 miembro' : `${assignedCount} miembros`;

  return (
    <ModalShell
      open={open}
      title={`¿Publicar evento y confirmar a ${memberLabel}?`}
      icon={Send}
      onClose={onClose}
      onConfirm={() => {
        onConfirm();
        onClose();
      }}
      confirmLabel="Publicar evento"
    >
      <div className="space-y-2 text-xs leading-relaxed text-muted-foreground">
        <p>
          El evento pasará a estado <strong className="font-semibold text-foreground">Publicado</strong> y sus
          participantes y canciones alimentarán automáticamente el módulo de{' '}
          <strong className="font-semibold text-foreground">Estadísticas</strong>.
        </p>
        <p className="rounded-xl bg-[#F4F4F6] px-3 py-2 text-[11.5px] text-foreground dark:bg-background">
          Quien crea y publica el evento queda confirmado automáticamente en su rol asignado.
        </p>
      </div>
    </ModalShell>
  );
}

/* ─── 5. ADD SONGS MODAL (2-COLUMN LIBRARY BROWSER + SELECTED PILLS FOOTER) ─── */
export function AddSongsModal({ open, songs = [], folders = [], onClose, onAdd }) {
  const [navFilter, setNavFilter] = useState('all'); // 'all' | 'saved' | `folder:${id}`
  const [query, setQuery] = useState('');
  const [keyFilter, setKeyFilter] = useState('');
  const [onlyUnsungMonth, setOnlyUnsungMonth] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState([]); // ordered song IDs

  useEffect(() => {
    if (open) {
      setNavFilter('all');
      setQuery('');
      setKeyFilter('');
      setOnlyUnsungMonth(false);
      setSelectedOrder([]);
    }
  }, [open]);

  const selectedSet = useMemo(() => new Set(selectedOrder), [selectedOrder]);
  const songsById = useMemo(() => new Map(songs.map((s) => [s.id, s])), [songs]);

  const savedCount = useMemo(() => songs.filter((s) => s.favourite).length, [songs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return songs.filter((s) => {
      if (navFilter === 'saved' && !s.favourite) return false;
      if (navFilter.startsWith('folder:')) {
        const fid = Number(navFilter.slice(7));
        if (!(s.folderIds || []).includes(fid)) return false;
      }
      if (keyFilter && s.songKey !== keyFilter) return false;
      if (onlyUnsungMonth && s.sungThisMonthCount > 0) return false;
      if (q) {
        const hay = `${s.title} ${s.artist || ''} ${s.bodyText || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [songs, navFilter, query, keyFilter, onlyUnsungMonth]);

  const toggleSong = (id) => {
    setSelectedOrder((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleConfirm = () => {
    const picked = selectedOrder.map((id) => songsById.get(id)).filter(Boolean);
    if (picked.length > 0) onAdd(picked);
    onClose();
  };

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'Enter' && selectedOrder.length > 0) {
        const activeTag = (document.activeElement?.tagName || '').toLowerCase();
        if (activeTag === 'input' && document.activeElement?.getAttribute('data-search') === 'true') {
          return;
        }
        e.preventDefault();
        handleConfirm();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!open) return null;

  const activeFiltersCount = (keyFilter ? 1 : 0) + (onlyUnsungMonth ? 1 : 0);
  const addLabel =
    selectedOrder.length === 1
      ? 'Añadir 1 canción'
      : selectedOrder.length > 1
        ? `Añadir ${selectedOrder.length} canciones`
        : 'Añadir canciones';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-[min(86vh,650px)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-2xl dark:bg-card">
        {/* Fixed Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Music className="size-4 text-[#0B74DE]" />
            <h3 className="text-sm font-semibold text-foreground">Añadir canciones</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="grid size-7 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* 2-Column Body */}
        <div className="flex min-h-0 flex-1 overflow-hidden">
          {/* Left Column: Library Navigation */}
          <aside className="hidden w-56 shrink-0 flex-col overflow-y-auto border-r border-border bg-[#F4F4F6]/65 p-3 dark:bg-background/60 sm:flex">
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => setNavFilter('all')}
                className={cn(
                  'flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium transition-colors select-none',
                  navFilter === 'all'
                    ? 'bg-white text-[#0B74DE] shadow-2xs dark:bg-card'
                    : 'text-foreground hover:bg-white/70 dark:hover:bg-card/60',
                )}
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <ListMusic className="size-3.5 shrink-0" />
                  <span className="truncate">Todas las canciones</span>
                </span>
                <span className="text-[11px] font-semibold text-muted-foreground tabular-nums">{songs.length}</span>
              </button>

              <button
                type="button"
                onClick={() => setNavFilter('saved')}
                className={cn(
                  'flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium transition-colors select-none',
                  navFilter === 'saved'
                    ? 'bg-white text-[#0B74DE] shadow-2xs dark:bg-card'
                    : 'text-foreground hover:bg-white/70 dark:hover:bg-card/60',
                )}
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <Bookmark className="size-3.5 shrink-0" />
                  <span className="truncate">Guardados</span>
                </span>
                <span className="text-[11px] font-semibold text-muted-foreground tabular-nums">{savedCount}</span>
              </button>
            </div>

            {folders.length > 0 ? (
              <div className="mt-4">
                <p className="mb-1.5 px-2.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                  CARPETAS
                </p>
                <div className="space-y-0.5">
                  {folders.map((f) => {
                    const key = `folder:${f.id}`;
                    const active = navFilter === key;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setNavFilter(key)}
                        className={cn(
                          'flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors select-none',
                          active
                            ? 'bg-white text-[#0B74DE] shadow-2xs dark:bg-card'
                            : 'text-foreground hover:bg-white/70 dark:hover:bg-card/60',
                        )}
                      >
                        <span className="inline-flex min-w-0 items-center gap-2">
                          <Folder className="size-3.5 shrink-0 text-muted-foreground" />
                          <span className="truncate">{f.name}</span>
                        </span>
                        <span className="shrink-0 text-[11px] font-semibold text-muted-foreground tabular-nums">
                          {f.songCount}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </aside>

          {/* Right Column: Search + Single-Scroll Song List */}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
            {/* Search & Filter Bar */}
            <div className="flex shrink-0 items-center gap-2 border-b border-border px-4 py-3">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  data-search="true"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar por título o letra"
                  autoFocus
                  className="h-9 w-full rounded-full border border-input bg-[#F4F4F6]/70 pr-3.5 pl-9 text-xs outline-none transition-colors focus:bg-white focus-visible:ring-2 focus-visible:ring-[#0B74DE] dark:bg-background"
                />
              </div>

              <Popover open={filterOpen} onOpenChange={setFilterOpen}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    title="Filtros"
                    className={cn(
                      'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors select-none',
                      activeFiltersCount > 0
                        ? 'border-[#0B74DE]/40 bg-[#0B74DE]/10 text-[#0B74DE]'
                        : 'border-border bg-white text-muted-foreground hover:text-foreground dark:bg-card',
                    )}
                  >
                    <SlidersHorizontal className="size-3.5" />
                    <span className="hidden sm:inline">Filtrar</span>
                    {activeFiltersCount > 0 ? (
                      <span className="rounded-full bg-[#0B74DE] px-1.5 py-0.2 text-[10px] font-semibold text-white">
                        {activeFiltersCount}
                      </span>
                    ) : null}
                  </button>
                </PopoverTrigger>
                <PopoverContent align="end" sideOffset={8} className="w-64 rounded-2xl p-3.5 shadow-xl">
                  <div className="space-y-3">
                    <label className="block space-y-1">
                      <span className="text-[11px] font-semibold text-muted-foreground">Tonalidad</span>
                      <select
                        value={keyFilter}
                        onChange={(e) => setKeyFilter(e.target.value)}
                        className="h-8 w-full cursor-pointer rounded-lg border border-input bg-background px-2 text-xs font-medium outline-none"
                      >
                        <option value="">Todas las tonalidades</option>
                        {ALL_KEYS.map((k) => (
                          <option key={k} value={k} className="bg-card text-foreground">
                            {k}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="flex cursor-pointer items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-foreground">Solo sin cantar este mes</span>
                      <input
                        type="checkbox"
                        checked={onlyUnsungMonth}
                        onChange={(e) => setOnlyUnsungMonth(e.target.checked)}
                        className="size-4 accent-[#0B74DE]"
                      />
                    </label>

                    {activeFiltersCount > 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setKeyFilter('');
                          setOnlyUnsungMonth(false);
                        }}
                        className="w-full cursor-pointer rounded-lg py-1 text-center text-[11px] font-medium text-[#0B74DE] hover:bg-[#0B74DE]/10"
                      >
                        Limpiar filtros
                      </button>
                    ) : null}
                  </div>
                </PopoverContent>
              </Popover>
            </div>

            {/* Single-Scroll Song Rows */}
            <div className="flex-1 overflow-y-auto divide-y divide-border/60">
              {filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <Music className="size-7 text-muted-foreground/40" />
                  <p className="mt-2 text-xs font-medium text-muted-foreground">
                    No se encontraron canciones con ese filtro.
                  </p>
                </div>
              ) : (
                filtered.map((s) => {
                  const checked = selectedSet.has(s.id);
                  const primaryFolder = s.folderNames?.[0] || null;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => toggleSong(s.id)}
                      className={cn(
                        'flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors',
                        checked ? 'bg-[#0B74DE]/[0.06]' : 'hover:bg-[#F4F4F6]/60 dark:hover:bg-background/50',
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-xs font-semibold text-foreground">{s.title}</span>
                          {s.sungThisMonthCount > 0 ? (
                            <span className="rounded-full bg-amber-100 px-2 py-0.2 text-[10px] font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                              {s.sungThisMonthCount === 1
                                ? 'Cantada este mes'
                                : `Cantada ${s.sungThisMonthCount}x este mes`}
                            </span>
                          ) : null}
                        </div>
                        <p className="truncate text-[11px] font-normal text-muted-foreground">
                          {s.artist || 'Sin artista'}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {primaryFolder ? (
                          <span className="hidden max-w-[130px] truncate rounded-full bg-[#F4F4F6] px-2.5 py-0.5 text-[10.5px] font-medium text-muted-foreground md:inline-block dark:bg-background">
                            {primaryFolder}
                          </span>
                        ) : null}

                        {s.songKey ? (
                          <span className="inline-flex min-w-7 items-center justify-center rounded-full border border-border bg-white px-2 py-0.5 text-[11px] font-semibold text-foreground dark:bg-card">
                            {s.songKey}
                          </span>
                        ) : null}

                        {s.bpm ? (
                          <span className="hidden rounded-full bg-[#F4F4F6] px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground tabular-nums sm:inline-block dark:bg-background">
                            {s.bpm} BPM
                          </span>
                        ) : null}

                        <span
                          className={cn(
                            'ml-1 grid size-5 shrink-0 place-items-center rounded-md border transition-colors',
                            checked
                              ? 'border-[#0B74DE] bg-[#0B74DE] text-white'
                              : 'border-border bg-white dark:bg-card',
                          )}
                        >
                          {checked ? <Check className="size-3.5" /> : null}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Fixed Footer with Selected Song Pills + Cancel / Add Buttons */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border bg-[#F4F4F6]/65 px-4 py-3 dark:bg-background/60">
          <div className="flex max-h-16 min-w-0 flex-1 flex-wrap items-center gap-1.5 overflow-y-auto">
            {selectedOrder.length === 0 ? (
              <span className="text-xs text-muted-foreground">Selecciona una o más canciones para añadir al setlist</span>
            ) : (
              selectedOrder.map((id) => {
                const s = songsById.get(id);
                if (!s) return null;
                return (
                  <span
                    key={id}
                    className="inline-flex max-w-[200px] items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-[#0B74DE] dark:border-sky-800/60 dark:bg-sky-950/50 dark:text-sky-300"
                  >
                    <span className="truncate">{s.title}</span>
                    <button
                      type="button"
                      onClick={() => toggleSong(id)}
                      aria-label={`Quitar ${s.title}`}
                      className="grid size-3.5 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-[#0B74DE]/15"
                    >
                      <X className="size-2.5" />
                    </button>
                  </span>
                );
              })
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-white px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent select-none dark:bg-card"
            >
              Cancelar
              <kbd className="rounded bg-[#F4F4F6] px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground dark:bg-background">
                Esc
              </kbd>
            </button>
            <button
              type="button"
              disabled={selectedOrder.length === 0}
              onClick={handleConfirm}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B74DE] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0964C2] disabled:cursor-not-allowed disabled:opacity-45 select-none"
            >
              {addLabel}
              <kbd className="rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-medium text-white">↵</kbd>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── 7. FULL SETLIST VIEW / REORDER MODAL ("Ver setlist →") ─── */
export function SetlistManagerModal({
  open,
  eventTitle,
  eventTime,
  setlist = [],
  onClose,
  onMove,
  onUpdateItem,
  onRemove,
  onOpenAddSongs,
  onOpenAddMoment,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-2xl dark:bg-card">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-3.5">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Setlist completo</h3>
            <p className="text-[11px] text-muted-foreground">
              {eventTitle || 'Evento'} {eventTime ? `· ${eventTime}` : ''} · {setlist.length}{' '}
              {setlist.length === 1 ? 'elemento' : 'elementos'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="grid size-7 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4">
          {setlist.length === 0 ? (
            <p className="py-10 text-center text-xs text-muted-foreground">
              El setlist todavía está vacío. Agrega canciones o momentos para organizar el culto.
            </p>
          ) : (
            <div className="space-y-2">
              {setlist.map((item, idx) => {
                const isMoment = item.itemType === 'moment' || !item.songId;
                return (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/80 bg-[#F4F4F6]/50 px-3.5 py-2.5 text-xs dark:bg-background/50"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <span className="w-5 shrink-0 text-center text-[11px] font-semibold text-muted-foreground tabular-nums">
                        {idx + 1}
                      </span>
                      {isMoment ? (
                        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                          <Sparkles className="size-3.5" />
                        </span>
                      ) : (
                        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#0B74DE]/10 text-[#0B74DE]">
                          <Music className="size-3.5" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        {isMoment ? (
                          <p className="truncate font-semibold text-foreground">{item.momentTitle || 'Momento'}</p>
                        ) : (
                          <Link
                            href={`/songs/${item.songId}`}
                            className="inline-flex max-w-full items-center gap-1 truncate font-semibold text-foreground hover:text-[#0B74DE] hover:underline"
                          >
                            <span className="truncate">{item.songTitle || 'Canción'}</span>
                            <ExternalLink className="size-3 shrink-0 opacity-60" />
                          </Link>
                        )}
                        <p className="truncate text-[11px] text-muted-foreground">
                          {isMoment ? item.notes || 'Momento del culto' : item.songArtist || 'Cancionero'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {!isMoment ? (
                        <select
                          aria-label="Tonalidad"
                          value={item.songKey || ''}
                          onChange={(e) => onUpdateItem(item.id, { songKey: e.target.value })}
                          className="h-7 cursor-pointer rounded-lg border border-border bg-white px-2 text-[11px] font-semibold text-foreground outline-none dark:bg-card"
                        >
                          <option value="">Tono</option>
                          {ALL_KEYS.map((k) => (
                            <option key={k} value={k} className="bg-card text-foreground">
                              {k}
                            </option>
                          ))}
                        </select>
                      ) : null}

                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => onMove(idx, -1)}
                        title="Subir"
                        className="grid size-7 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-white disabled:opacity-30 dark:hover:bg-card"
                      >
                        <ArrowUp className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === setlist.length - 1}
                        onClick={() => onMove(idx, 1)}
                        title="Bajar"
                        className="grid size-7 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-white disabled:opacity-30 dark:hover:bg-card"
                      >
                        <ArrowDown className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemove(item.id)}
                        title="Quitar"
                        className="grid size-7 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border bg-[#F4F4F6]/65 px-5 py-3 dark:bg-background/60">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenAddSongs}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl bg-[#0B74DE] px-3 text-xs font-semibold text-white hover:bg-[#0964C2] select-none"
            >
              <Plus className="size-3.5" />
              Añadir canciones
            </button>
            <button
              type="button"
              onClick={onOpenAddMoment}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border border-border bg-white px-3 text-xs font-medium text-foreground hover:bg-accent select-none dark:bg-card"
            >
              <Sparkles className="size-3.5 text-muted-foreground" />
              Añadir momento
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-white px-3 text-xs font-medium text-foreground hover:bg-accent select-none dark:bg-card"
          >
            Listo
            <kbd className="rounded bg-[#F4F4F6] px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground dark:bg-background">
              Esc
            </kbd>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── 6. ADD MOMENT MODAL ─── */
const MOMENT_PRESETS = ['Bienvenida', 'Lectura', 'Oración', 'Ofrenda', 'Sermón'];

export function AddMomentModal({ open, onClose, onAdd }) {
  const [title, setTitle] = useState('Bienvenida');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (open) {
      setTitle('Bienvenida');
      setNotes('');
    }
  }, [open]);

  return (
    <ModalShell
      open={open}
      title="Añadir momento"
      subtitle="Intercala momentos del culto en el Setlist"
      icon={Sparkles}
      onClose={onClose}
      confirmDisabled={!title.trim()}
      onConfirm={() => {
        onAdd({
          id: `mom-${Date.now()}`,
          itemType: 'moment',
          songId: null,
          momentTitle: title.trim(),
          notes: notes.trim(),
        });
        onClose();
      }}
      confirmLabel="Añadir momento"
    >
      <div className="space-y-3.5">
        <div className="flex flex-wrap gap-1.5">
          {MOMENT_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setTitle(preset)}
              className={cn(
                'cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors select-none',
                title === preset
                  ? 'bg-[#12222A] text-white dark:bg-primary dark:text-primary-foreground'
                  : 'bg-[#F4F4F6] text-foreground hover:bg-primary/15 dark:bg-background',
              )}
            >
              {preset}
            </button>
          ))}
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-foreground">Título del momento</span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ej. Bienvenida, Lectura bíblica…"
            autoFocus
            className="h-10 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-[#0B74DE]"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-foreground">Nota o pasaje (opcional)</span>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ej. Salmos 100 · Dirige Pastor"
            className="h-10 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-[#0B74DE]"
          />
        </label>
      </div>
    </ModalShell>
  );
}
