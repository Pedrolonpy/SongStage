'use client';

import { useMemo, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Droplets,
  FileDown,
  GripVertical,
  HeartHandshake,
  ListChecks,
  Megaphone,
  Music,
  Plus,
  Save,
  Search,
  Settings2,
  Sparkles,
  Table2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { GuidePreview } from '@/components/guide-preview';
import { ReflectionEditor } from '@/components/reflection-editor';
import { saveWorshipGuideAction } from '@/app/guides/actions';
import { exportWorshipGuidePdf } from '@/lib/pdf/export-guide-pdf';
import { formatGuideDate } from '@/lib/guides/layout';
import { KEY_ROOTS } from '@/lib/sheet/blocks';
import { cn } from '@/lib/utils';

const BLOCK_CATALOG = [
  {
    type: 'order_table',
    label: 'Tabla: Orden del Culto',
    hint: 'Genera automáticamente la tabla de 3 columnas',
    icon: Table2,
  },
  {
    type: 'opening',
    label: 'Apertura, Bienvenida y Oración',
    hint: 'Responsable + versículo y reflexión opcionales',
    icon: Sparkles,
  },
  {
    type: 'song',
    label: 'Alabanza (del cancionero)',
    hint: 'Vincula una canción con tonalidad y versículo opcional',
    icon: Music,
  },
  {
    type: 'moment',
    label: 'Momento de Culto',
    hint: 'Lectura, Ofrenda, Predicación, Cena del Señor, etc.',
    icon: BookOpen,
  },
  {
    type: 'prayer',
    label: 'Oración',
    hint: 'Oración simple o intermedia (franja compacta al pie)',
    icon: HeartHandshake,
  },
  {
    type: 'prayer_announcements',
    label: 'Oración y Avisos',
    hint: 'Dos listas: peticiones de oración y avisos',
    icon: Megaphone,
  },
];

const PRAYER_PRESETS = ['Oración', 'Oración intermedia', 'Oración de ofrenda', 'Oración final'];

const MOMENT_PRESETS = [
  'Tiempo de Lectura',
  'Oración',
  'Ofrenda',
  'Estudio de la Palabra',
  'Cena del Señor',
  'Oración Final',
];

const ALL_KEYS = [...KEY_ROOTS, ...KEY_ROOTS.map((k) => `${k}m`)];

function makeNewBlock(type) {
  const uid = `blk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const defaults = {
    id: uid,
    type,
    momentLabel:
      type === 'order_table'
        ? 'Orden del Culto'
        : type === 'opening'
          ? 'Apertura, Bienvenida y Oración'
          : type === 'prayer'
            ? 'Oración'
            : type === 'prayer_announcements'
              ? 'Oración y Avisos'
              : type === 'moment'
                ? 'Momento de Culto'
                : 'Alabanza',
    responsible: type === 'song' ? 'Alabanza' : '',
    detail: '',
    notes: '',
    verseText: '',
    verseRef: '',
    reflectionText: '',
    prayerItems: type === 'prayer_announcements' ? [''] : [],
    announcementItems: type === 'prayer_announcements' ? [''] : [],
    songId: null,
    songKey: '',
    lyricsOverride: '',
  };
  return defaults;
}

function AddBlockMenu({ onAdd, compact = false }) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {compact ? (
          <button
            type="button"
            className="mx-auto flex h-6 items-center gap-1 rounded-full border border-dashed border-transparent px-2.5 text-[11px] font-medium text-muted-foreground/60 transition-all hover:border-primary/50 hover:bg-primary/5 hover:text-primary"
          >
            <Plus className="size-3" />
            Insertar bloque aquí
          </button>
        ) : (
          <Button type="button" variant="outline" className="h-10 w-full gap-2 rounded-xl border-dashed text-xs font-semibold">
            <Plus className="size-4 text-primary" />
            Agregar bloque
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent align="center" sideOffset={6} className="w-80 rounded-2xl p-2">
        <p className="px-2.5 py-1.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
          Elegir tipo de bloque
        </p>
        <div className="space-y-0.5">
          {BLOCK_CATALOG.map(({ type, label, hint, icon: Icon }) => (
            <button
              key={type}
              type="button"
              onClick={() => {
                onAdd(type);
                setOpen(false);
              }}
              className="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-accent"
            >
              <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                <Icon className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-semibold text-foreground">{label}</span>
                <span className="block text-[11px] text-muted-foreground">{hint}</span>
              </span>
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function SongPickerField({ songs, selectedSongId, onSelect }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selected = songs.find((s) => Number(s.id) === Number(selectedSongId)) ?? null;
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return songs.slice(0, 40);
    return songs
      .filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          (s.artist ?? '').toLowerCase().includes(q),
      )
      .slice(0, 40);
  }, [songs, query]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex h-9 w-full items-center justify-between gap-2 rounded-xl border border-input bg-background px-3 text-left text-xs transition-colors hover:border-primary/60"
        >
          <span className={cn('truncate', selected ? 'font-semibold text-foreground' : 'text-muted-foreground')}>
            {selected ? `${selected.title}${selected.artist ? ` — ${selected.artist}` : ''}` : 'Buscar canción en el cancionero…'}
          </span>
          <Search className="size-3.5 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={6} className="w-80 rounded-2xl p-2">
        <div className="relative mb-2">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrar por título o artista…"
            autoFocus
            className="h-8 w-full rounded-lg border border-input bg-background pr-2.5 pl-8 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
        <div className="max-h-56 space-y-0.5 overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">No se encontraron canciones.</p>
          ) : (
            filtered.map((s) => {
              const active = Number(s.id) === Number(selectedSongId);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    onSelect(s);
                    setOpen(false);
                    setQuery('');
                  }}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors',
                    active ? 'bg-primary/12 font-semibold text-primary' : 'hover:bg-accent',
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{s.title}</span>
                    {s.artist ? <span className="block truncate text-[10px] text-muted-foreground">{s.artist}</span> : null}
                  </span>
                  {s.songKey ? (
                    <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold text-chord">
                      {s.songKey}
                    </span>
                  ) : null}
                </button>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function GuideEditor({ initialGuide, songs = [] }) {
  const router = useRouter();
  const [guide, setGuide] = useState(() => ({
    id: initialGuide.id ?? null,
    title: initialGuide.title || 'GUÍA DE DIRECCIÓN DE CULTO',
    churchName: initialGuide.churchName || 'Iglesia Cristiana Evangélica',
    serviceDate: initialGuide.serviceDate || new Date().toISOString().slice(0, 10),
    includeChords: Boolean(initialGuide.includeChords),
    watermarkEnabled: initialGuide.watermarkEnabled ?? true,
    watermarkLogo: initialGuide.watermarkLogo ?? null,
    orientation: initialGuide.orientation === 'landscape' ? 'landscape' : 'portrait',
    watermarkSize: Number.isFinite(Number(initialGuide.watermarkSize)) ? Number(initialGuide.watermarkSize) : 75,
    footerLogo: initialGuide.footerLogo ?? null,
    footerLogoSize: Number.isFinite(Number(initialGuide.footerLogoSize)) ? Number(initialGuide.footerLogoSize) : 100,
    items: (initialGuide.items ?? []).map((item, idx) => ({
      ...item,
      id: item.id ?? `init-${idx}`,
      prayerItems: Array.isArray(item.prayerItems) ? item.prayerItems : [],
      announcementItems: Array.isArray(item.announcementItems) ? item.announcementItems : [],
    })),
  }));

  const [headerOpen, setHeaderOpen] = useState(false);
  const [collapsedIds, setCollapsedIds] = useState(() => new Set());
  const [dragIdx, setDragIdx] = useState(null);
  const [overIdx, setOverIdx] = useState(null);
  const [savedFlag, setSavedFlag] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [pending, startTransition] = useTransition();
  const logoInputRef = useRef(null);
  const footerLogoInputRef = useRef(null);

  const songsById = useMemo(() => new Map(songs.map((s) => [Number(s.id), s])), [songs]);

  const setField = (key, value) => {
    setSavedFlag(false);
    setGuide((g) => ({ ...g, [key]: value }));
  };

  const updateItem = (id, patch) => {
    setSavedFlag(false);
    setGuide((g) => ({
      ...g,
      items: g.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const insertBlock = (type, atIndex = null) => {
    setSavedFlag(false);
    const created = makeNewBlock(type);
    setGuide((g) => {
      const next = [...g.items];
      if (atIndex === null || atIndex >= next.length) next.push(created);
      else next.splice(atIndex, 0, created);
      return { ...g, items: next };
    });
  };

  const removeBlock = (id) => {
    setSavedFlag(false);
    setGuide((g) => ({ ...g, items: g.items.filter((i) => i.id !== id) }));
  };

  const moveBlock = (from, to) => {
    if (from === to || to < 0 || to >= guide.items.length) return;
    setSavedFlag(false);
    setGuide((g) => {
      const next = [...g.items];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return { ...g, items: next };
    });
  };

  const toggleCollapse = (id) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleUploadLogo = (field) => (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setField(field, reader.result);
      }
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const handleSave = () => {
    startTransition(async () => {
      const res = await saveWorshipGuideAction(guide);
      if (res?.ok && res.id) {
        setSavedFlag(true);
        if (!guide.id) {
          setGuide((g) => ({ ...g, id: res.id }));
          router.replace(`/guides/${res.id}`);
        } else {
          router.refresh();
        }
      }
    });
  };

  const handleExportPdf = async () => {
    setExporting(true);
    try {
      await exportWorshipGuidePdf(guide, songs);
    } finally {
      setExporting(false);
    }
  };

  // Precompute song numbering for labels in the left builder
  const songNumberById = useMemo(() => {
    const map = new Map();
    let count = 0;
    for (const item of guide.items) {
      if (item.type === 'song') {
        count += 1;
        map.set(item.id, count);
      }
    }
    return map;
  }, [guide.items]);

  return (
    <div className="mx-auto flex w-full max-w-[1520px] flex-1 flex-col px-4 pb-5">
      {/* Compact Top Bar */}
      <div className="sticky top-0 z-20 flex flex-wrap items-center gap-2 border-b border-black/[0.04] bg-[#F5F6F8]/95 py-3 backdrop-blur dark:border-white/[0.06] dark:bg-[#18191C]/95">
        <Button asChild variant="outline" size="sm" className="h-9 gap-1.5 rounded-full bg-white px-3.5 text-xs shadow-2xs dark:bg-card">
          <Link href="/guides">
            <ArrowLeft className="size-3.5" />
            Historial
          </Link>
        </Button>

        <div className="mr-auto min-w-0 px-1">
          <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {guide.title} · <span className="font-medium text-primary tabular-nums">{formatGuideDate(guide.serviceDate)}</span>
          </p>
          <p className="truncate text-xs font-normal text-zinc-500">{guide.churchName}</p>
        </div>

        {/* Mode Toggle: Solo letra / Con acordes */}
        <div className="inline-flex items-center rounded-full border border-black/[0.08] bg-white p-0.5 shadow-2xs dark:border-border dark:bg-card">
          <button
            type="button"
            onClick={() => setField('includeChords', false)}
            className={cn(
              'h-8 rounded-full px-3 text-xs font-medium transition-colors',
              !guide.includeChords ? 'bg-[#12222A] text-white' : 'text-zinc-500 hover:text-foreground',
            )}
          >
            Solo letra
          </button>
          <button
            type="button"
            onClick={() => setField('includeChords', true)}
            className={cn(
              'h-8 rounded-full px-3 text-xs font-medium transition-colors',
              guide.includeChords ? 'bg-primary text-primary-foreground' : 'text-zinc-500 hover:text-foreground',
            )}
          >
            Con acordes
          </button>
        </div>

        {/* Orientation Toggle: Vertical / Horizontal */}
        <div className="inline-flex items-center rounded-full border border-black/[0.08] bg-white p-0.5 shadow-2xs dark:border-border dark:bg-card">
          <button
            type="button"
            onClick={() => setField('orientation', 'portrait')}
            className={cn(
              'h-8 rounded-full px-2.5 text-xs font-medium transition-colors',
              guide.orientation !== 'landscape'
                ? 'bg-[#F4F4F6] text-zinc-900 dark:bg-accent dark:text-zinc-100'
                : 'text-zinc-500 hover:text-foreground',
            )}
          >
            Vertical
          </button>
          <button
            type="button"
            onClick={() => setField('orientation', 'landscape')}
            className={cn(
              'h-8 rounded-full px-2.5 text-xs font-medium transition-colors',
              guide.orientation === 'landscape'
                ? 'bg-[#F4F4F6] text-zinc-900 dark:bg-accent dark:text-zinc-100'
                : 'text-zinc-500 hover:text-foreground',
            )}
          >
            Horizontal
          </button>
        </div>

        {/* Watermark Switch */}
        <button
          type="button"
          role="switch"
          aria-checked={guide.watermarkEnabled}
          onClick={() => setField('watermarkEnabled', !guide.watermarkEnabled)}
          className={cn(
            'inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium shadow-2xs transition-colors',
            guide.watermarkEnabled
              ? 'border-primary/40 bg-primary/10 text-primary'
              : 'border-black/[0.08] bg-white text-zinc-500 dark:border-border dark:bg-card',
          )}
        >
          <Droplets className="size-3.5" />
          Marca de agua
        </button>

        {/* Save */}
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={handleSave}
          className="h-9 gap-1.5 rounded-full border-black/[0.08] bg-white px-4 text-xs font-medium shadow-2xs dark:border-border dark:bg-card"
        >
          {savedFlag ? <Check className="size-3.5 text-emerald-500" /> : <Save className="size-3.5" />}
          {pending ? 'Guardando…' : savedFlag ? 'Guardado' : 'Guardar'}
        </Button>

        {/* Export PDF */}
        <Button
          type="button"
          disabled={exporting}
          onClick={handleExportPdf}
          className="h-9 gap-1.5 rounded-full px-4 text-xs font-medium shadow-xs"
        >
          <FileDown className="size-3.5" />
          {exporting ? 'Generando PDF…' : 'Exportar PDF'}
        </Button>
      </div>

      {/* Split-Screen: Modular Builder (Left) + Real A4 Preview (Right) */}
      <div className="grid flex-1 gap-5 pt-1 lg:grid-cols-2 lg:overflow-hidden">
        {/* LEFT PANEL: Modular Builder */}
        <div className="flex flex-col rounded-2xl border border-black/[0.04] bg-white p-4 shadow-xs dark:border-border dark:bg-card sm:p-5 lg:max-h-[calc(100dvh-9.5rem)] lg:overflow-y-auto">
          {/* Collapsible Header Config */}
          <div className="mb-4 rounded-xl border border-border bg-[#F4F4F6]/70 dark:bg-background/60">
            <button
              type="button"
              onClick={() => setHeaderOpen((v) => !v)}
              className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left"
            >
              <span className="flex items-center gap-2 text-xs font-bold text-foreground">
                <Settings2 className="size-4 text-primary" />
                Configuración del encabezado y marca de agua
              </span>
              {headerOpen ? (
                <ChevronDown className="size-4 text-muted-foreground" />
              ) : (
                <ChevronRight className="size-4 text-muted-foreground" />
              )}
            </button>

            {headerOpen ? (
              <div className="space-y-3 border-t border-border px-3.5 py-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block space-y-1">
                    <span className="block text-[11px] font-semibold text-muted-foreground">Nombre de la iglesia</span>
                    <input
                      type="text"
                      value={guide.churchName}
                      onChange={(e) => setField('churchName', e.target.value)}
                      placeholder="Ej. Iglesia Cristiana Evangélica"
                      className="h-9 w-full rounded-xl border border-input bg-white px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-card"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="block text-[11px] font-semibold text-muted-foreground">Fecha del culto</span>
                    <input
                      type="date"
                      value={guide.serviceDate}
                      onChange={(e) => setField('serviceDate', e.target.value)}
                      className="h-9 w-full rounded-xl border border-input bg-white px-3 text-xs tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-card"
                    />
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className="block text-[11px] font-semibold text-muted-foreground">Título de la guía</span>
                  <input
                    type="text"
                    value={guide.title}
                    onChange={(e) => setField('title', e.target.value)}
                    placeholder="GUÍA DE DIRECCIÓN DE CULTO"
                    className="h-9 w-full rounded-xl border border-input bg-white px-3 text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-card"
                  />
                </label>

                {/* Watermark Logo & Size Slider */}
                <div className="space-y-2 rounded-xl border border-border bg-white p-3 dark:bg-card">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      Marca de agua: <span className="font-normal text-zinc-500">{guide.watermarkLogo ? 'Personalizada' : 'Logo SongStage'}</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/svg+xml,image/webp"
                        className="sr-only"
                        onChange={handleUploadLogo('watermarkLogo')}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 gap-1.5 rounded-lg text-xs font-medium"
                        onClick={() => logoInputRef.current?.click()}
                      >
                        <Upload className="size-3" />
                        Subir logo
                      </Button>
                      {guide.watermarkLogo ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 rounded-lg text-xs font-medium text-zinc-500"
                          onClick={() => setField('watermarkLogo', null)}
                        >
                          Restaurar
                        </Button>
                      ) : null}
                    </div>
                  </div>
                  <label className="flex items-center gap-3">
                    <span className="w-28 text-[11px] font-normal text-zinc-500">Tamaño marca</span>
                    <input
                      type="range"
                      min={30}
                      max={120}
                      step={5}
                      value={guide.watermarkSize}
                      onChange={(e) => setField('watermarkSize', Number(e.target.value))}
                      className="h-1.5 flex-1 accent-primary"
                    />
                    <span className="w-10 text-right text-xs font-medium tabular-nums text-zinc-700 dark:text-zinc-300">
                      {guide.watermarkSize}%
                    </span>
                  </label>
                </div>

                {/* Footer Logo & Size Slider */}
                <div className="space-y-2 rounded-xl border border-border bg-white p-3 dark:bg-card">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      Logo pie de página: <span className="font-normal text-zinc-500">{guide.footerLogo ? 'Personalizado' : 'Logo Pdf (original)'}</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <input
                        ref={footerLogoInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/svg+xml,image/webp"
                        className="sr-only"
                        onChange={handleUploadLogo('footerLogo')}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 gap-1.5 rounded-lg text-xs font-medium"
                        onClick={() => footerLogoInputRef.current?.click()}
                      >
                        <Upload className="size-3" />
                        Cambiar logo
                      </Button>
                      {guide.footerLogo ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 rounded-lg text-xs font-medium text-zinc-500"
                          onClick={() => setField('footerLogo', null)}
                        >
                          Restaurar
                        </Button>
                      ) : null}
                    </div>
                  </div>
                  <label className="flex items-center gap-3">
                    <span className="w-28 text-[11px] font-normal text-zinc-500">Tamaño pie</span>
                    <input
                      type="range"
                      min={50}
                      max={150}
                      step={5}
                      value={guide.footerLogoSize}
                      onChange={(e) => setField('footerLogoSize', Number(e.target.value))}
                      className="h-1.5 flex-1 accent-primary"
                    />
                    <span className="w-10 text-right text-xs font-medium tabular-nums text-zinc-700 dark:text-zinc-300">
                      {guide.footerLogoSize}%
                    </span>
                  </label>
                </div>
              </div>
            ) : null}
          </div>

          {/* Dynamic Block List */}
          <div className="space-y-2 pb-6">
            {guide.items.map((item, idx) => {
              const collapsed = collapsedIds.has(item.id);
              const songNum = songNumberById.get(item.id);
              const linkedSong = item.songId ? songsById.get(Number(item.songId)) : null;

              const blockTitle =
                item.type === 'order_table'
                  ? 'Tabla: Orden del Culto (Automática)'
                  : item.type === 'opening'
                    ? item.momentLabel || 'Apertura, Bienvenida y Oración'
                    : item.type === 'song'
                      ? `Alabanza ${songNum}${linkedSong ? ` · ${linkedSong.title}` : ''}`
                      : item.type === 'prayer'
                        ? `${item.momentLabel || 'Oración'}${item.responsible ? ` · ${item.responsible}` : ''}`
                        : item.type === 'prayer_announcements'
                          ? item.momentLabel || 'Oración y Avisos'
                          : item.momentLabel || 'Momento de Culto';

              const badgeColor =
                item.type === 'song'
                  ? 'bg-[#DEAF00] text-[#12222A]'
                  : item.type === 'order_table'
                    ? 'bg-[#12222A] text-white'
                    : item.type === 'prayer'
                      ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-300'
                      : item.type === 'prayer_announcements'
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300'
                        : 'bg-sky-100 text-sky-900 dark:bg-sky-500/20 dark:text-sky-300';

              const hasVerse = Boolean(item.verseText || item.verseRef || item._showVerse);
              const hasReflection = Boolean(item.reflectionText || item._showReflection);
              const hasNotes = Boolean(item.notes || item._showNotes);
              const hasOverride = Boolean(item.lyricsOverride || item._showOverride);

              return (
                <div key={item.id} className="space-y-1">
                  {idx > 0 ? <AddBlockMenu compact onAdd={(t) => insertBlock(t, idx)} /> : null}

                  <div
                    draggable
                    onDragStart={(e) => {
                      setDragIdx(idx);
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dragIdx !== null && overIdx !== idx) setOverIdx(idx);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (dragIdx !== null && dragIdx !== idx) moveBlock(dragIdx, idx);
                      setDragIdx(null);
                      setOverIdx(null);
                    }}
                    onDragEnd={() => {
                      setDragIdx(null);
                      setOverIdx(null);
                    }}
                    className={cn(
                      'rounded-xl border border-border bg-white transition-all dark:bg-[#191b1c]',
                      dragIdx === idx && 'opacity-45',
                      overIdx === idx && dragIdx !== null && dragIdx !== idx && 'border-primary ring-2 ring-primary/40',
                    )}
                  >
                    {/* Block Header */}
                    <div className="flex items-center gap-1.5 px-2.5 py-2">
                      <span className="cursor-grab text-muted-foreground active:cursor-grabbing" title="Arrastrar para reordenar">
                        <GripVertical className="size-4" />
                      </span>

                      <button
                        type="button"
                        onClick={() => toggleCollapse(item.id)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      >
                        <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold', badgeColor)}>
                          {item.type === 'song'
                            ? `A${songNum}`
                            : item.type === 'order_table'
                              ? 'TABLA'
                              : item.type === 'opening'
                                ? 'APERTURA'
                                : item.type === 'prayer'
                                  ? 'ORACIÓN'
                                  : item.type === 'prayer_announcements'
                                    ? 'AVISOS'
                                    : 'MOMENTO'}
                        </span>
                        <span className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">{blockTitle}</span>
                        {collapsed ? (
                          <ChevronRight className="ml-auto size-4 shrink-0 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="ml-auto size-4 shrink-0 text-muted-foreground" />
                        )}
                      </button>

                      <div className="flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveBlock(idx, idx - 1)}
                          aria-label="Subir bloque"
                          className="grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-30"
                        >
                          <ArrowUp className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === guide.items.length - 1}
                          onClick={() => moveBlock(idx, idx + 1)}
                          aria-label="Bajar bloque"
                          className="grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-30"
                        >
                          <ArrowDown className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeBlock(item.id)}
                          aria-label="Eliminar bloque"
                          className="grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Block Body */}
                    {!collapsed ? (
                      <div className="space-y-3 border-t border-border px-3.5 py-3">
                        {/* 1. ORDER TABLE */}
                        {item.type === 'order_table' ? (
                          <p className="text-xs text-muted-foreground">
                            Esta tabla de 3 columnas (<strong>MOMENTO</strong> | <strong>RESPONSABLE</strong> |{' '}
                            <strong>DETALLE / CÁNTICO / PASAJE</strong>) se genera y actualiza automáticamente con los
                            demás bloques que agregues a la guía.
                          </p>
                        ) : null}

                        {/* 2. OPENING */}
                        {item.type === 'opening' ? (
                          <>
                            <label className="block space-y-1">
                              <span className="block text-[11px] font-semibold text-muted-foreground">Responsable</span>
                              <input
                                type="text"
                                value={item.responsible}
                                onChange={(e) => updateItem(item.id, { responsible: e.target.value })}
                                placeholder="Ej. Hno. Pedro / Pastor"
                                className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              />
                            </label>

                            <div className="flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  updateItem(
                                    item.id,
                                    hasVerse
                                      ? { verseText: '', verseRef: '', _showVerse: false }
                                      : { _showVerse: true },
                                  )
                                }
                                className={cn(
                                  'inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors',
                                  hasVerse
                                    ? 'border-primary/40 bg-primary/10 text-primary'
                                    : 'border-dashed border-input text-muted-foreground hover:text-foreground',
                                )}
                              >
                                {hasVerse ? <X className="size-3" /> : <Plus className="size-3" />}
                                Versículo
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  updateItem(
                                    item.id,
                                    hasReflection
                                      ? { reflectionText: '', _showReflection: false }
                                      : { _showReflection: true },
                                  )
                                }
                                className={cn(
                                  'inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors',
                                  hasReflection
                                    ? 'border-primary/40 bg-primary/10 text-primary'
                                    : 'border-dashed border-input text-muted-foreground hover:text-foreground',
                                )}
                              >
                                {hasReflection ? <X className="size-3" /> : <Plus className="size-3" />}
                                Reflexión
                              </button>
                            </div>

                            {hasVerse ? (
                              <div className="space-y-2 rounded-xl border border-border bg-[#F4F4F6]/60 p-2.5 dark:bg-background/60">
                                <input
                                  type="text"
                                  value={item.verseRef}
                                  onChange={(e) => updateItem(item.id, { verseRef: e.target.value })}
                                  placeholder="Cita bíblica (ej. Salmos 100:1-5)"
                                  className="h-8 w-full rounded-lg border border-input bg-white px-2.5 text-xs font-semibold outline-none dark:bg-card"
                                />
                                <textarea
                                  rows={2}
                                  value={item.verseText}
                                  onChange={(e) => updateItem(item.id, { verseText: e.target.value })}
                                  placeholder="Texto del versículo…"
                                  className="w-full resize-y rounded-lg border border-input bg-white p-2 text-xs outline-none dark:bg-card"
                                />
                              </div>
                            ) : null}

                            {hasReflection ? (
                              <ReflectionEditor
                                value={item.reflectionText}
                                onChange={(html) => updateItem(item.id, { reflectionText: html })}
                                placeholder="Breve reflexión o palabras de bienvenida…"
                              />
                            ) : null}
                          </>
                        ) : null}

                        {/* 3. SONG */}
                        {item.type === 'song' ? (
                          <>
                            <div className="space-y-1">
                              <span className="block text-[11px] font-semibold text-muted-foreground">
                                Canción del cancionero
                              </span>
                              <SongPickerField
                                songs={songs}
                                selectedSongId={item.songId}
                                onSelect={(s) =>
                                  updateItem(item.id, {
                                    songId: s.id,
                                    detail: s.title,
                                    songKey: item.songKey || s.songKey || '',
                                  })
                                }
                              />
                            </div>

                            <div className="grid grid-cols-2 gap-2.5">
                              <label className="block space-y-1">
                                <span className="block text-[11px] font-semibold text-muted-foreground">Responsable</span>
                                <input
                                  type="text"
                                  value={item.responsible}
                                  onChange={(e) => updateItem(item.id, { responsible: e.target.value })}
                                  placeholder="Alabanza"
                                  className="h-8 w-full rounded-xl border border-input bg-background px-2.5 text-xs outline-none"
                                />
                              </label>

                              <label className="block space-y-1">
                                <span className="block text-[11px] font-semibold text-muted-foreground">
                                  Tonalidad (guía)
                                </span>
                                <select
                                  value={item.songKey || linkedSong?.songKey || ''}
                                  onChange={(e) => updateItem(item.id, { songKey: e.target.value })}
                                  className="h-8 w-full rounded-xl border border-input bg-background px-2.5 text-xs font-semibold text-chord outline-none"
                                >
                                  <option value="" className="bg-card text-foreground">
                                    Original ({linkedSong?.songKey || '—'})
                                  </option>
                                  {ALL_KEYS.map((k) => (
                                    <option key={k} value={k} className="bg-card text-foreground">
                                      {k}
                                    </option>
                                  ))}
                                </select>
                              </label>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  updateItem(
                                    item.id,
                                    hasVerse
                                      ? { verseText: '', verseRef: '', _showVerse: false }
                                      : { _showVerse: true },
                                  )
                                }
                                className={cn(
                                  'inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors',
                                  hasVerse
                                    ? 'border-primary/40 bg-primary/10 text-primary'
                                    : 'border-dashed border-input text-muted-foreground hover:text-foreground',
                                )}
                              >
                                {hasVerse ? <X className="size-3" /> : <Plus className="size-3" />}
                                Versículo relacionado
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  updateItem(
                                    item.id,
                                    hasOverride
                                      ? { lyricsOverride: '', _showOverride: false }
                                      : { lyricsOverride: linkedSong?.body ?? '', _showOverride: true },
                                  )
                                }
                                className={cn(
                                  'inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors',
                                  hasOverride
                                    ? 'border-primary/40 bg-primary/10 text-primary'
                                    : 'border-dashed border-input text-muted-foreground hover:text-foreground',
                                )}
                              >
                                {hasOverride ? <X className="size-3" /> : <Plus className="size-3" />}
                                Editar letra solo para esta guía
                              </button>
                            </div>

                            {hasVerse ? (
                              <div className="space-y-2 rounded-xl border border-border bg-[#F4F4F6]/60 p-2.5 dark:bg-background/60">
                                <input
                                  type="text"
                                  value={item.verseRef}
                                  onChange={(e) => updateItem(item.id, { verseRef: e.target.value })}
                                  placeholder="Cita bíblica (ej. Isaías 6:3)"
                                  className="h-8 w-full rounded-lg border border-input bg-white px-2.5 text-xs font-semibold outline-none dark:bg-card"
                                />
                                <textarea
                                  rows={2}
                                  value={item.verseText}
                                  onChange={(e) => updateItem(item.id, { verseText: e.target.value })}
                                  placeholder="Texto del versículo…"
                                  className="w-full resize-y rounded-lg border border-input bg-white p-2 text-xs outline-none dark:bg-card"
                                />
                              </div>
                            ) : null}

                            {hasOverride ? (
                              <textarea
                                rows={5}
                                value={item.lyricsOverride}
                                onChange={(e) => updateItem(item.id, { lyricsOverride: e.target.value })}
                                placeholder="Edita la letra o acordes solo para este culto (no modifica la canción original)…"
                                className="w-full resize-y rounded-xl border border-input bg-background p-2.5 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              />
                            ) : null}
                          </>
                        ) : null}

                        {/* 4. MOMENT */}
                        {item.type === 'moment' ? (
                          <>
                            <div className="flex flex-wrap gap-1">
                              {MOMENT_PRESETS.map((preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() => updateItem(item.id, { momentLabel: preset })}
                                  className={cn(
                                    'rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors',
                                    item.momentLabel === preset
                                      ? 'border-primary bg-primary/12 text-primary'
                                      : 'border-border bg-secondary/50 text-muted-foreground hover:text-foreground',
                                  )}
                                >
                                  {preset}
                                </button>
                              ))}
                            </div>

                            <div className="grid gap-2.5 sm:grid-cols-2">
                              <label className="block space-y-1">
                                <span className="block text-[11px] font-semibold text-muted-foreground">Nombre del momento</span>
                                <input
                                  type="text"
                                  value={item.momentLabel}
                                  onChange={(e) => updateItem(item.id, { momentLabel: e.target.value })}
                                  placeholder="Ej. Cena del Señor, Ofrenda…"
                                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs font-semibold outline-none"
                                />
                              </label>
                              <label className="block space-y-1">
                                <span className="block text-[11px] font-semibold text-muted-foreground">Responsable</span>
                                <input
                                  type="text"
                                  value={item.responsible}
                                  onChange={(e) => updateItem(item.id, { responsible: e.target.value })}
                                  placeholder="Ej. Pastor / Diáconos"
                                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none"
                                />
                              </label>
                            </div>

                            <label className="block space-y-1">
                              <span className="block text-[11px] font-semibold text-muted-foreground">Detalle principal</span>
                              <input
                                type="text"
                                value={item.detail}
                                onChange={(e) => updateItem(item.id, { detail: e.target.value })}
                                placeholder="Ej. Pasaje bíblico, título del sermón o indicación…"
                                className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none"
                              />
                            </label>

                            <button
                              type="button"
                              onClick={() =>
                                updateItem(
                                  item.id,
                                  hasNotes ? { notes: '', _showNotes: false } : { _showNotes: true },
                                )
                              }
                              className={cn(
                                'inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors',
                                hasNotes
                                  ? 'border-primary/40 bg-primary/10 text-primary'
                                  : 'border-dashed border-input text-muted-foreground hover:text-foreground',
                              )}
                            >
                              {hasNotes ? <X className="size-3" /> : <Plus className="size-3" />}
                              Sub-detalles / Notas
                            </button>

                            {hasNotes ? (
                              <textarea
                                rows={2}
                                value={item.notes}
                                onChange={(e) => updateItem(item.id, { notes: e.target.value })}
                                placeholder="Ej. Pan y Vino: Hnos. Carlos y Luis · Lectura: 1 Corintios 11:23-26"
                                className="w-full resize-y rounded-xl border border-input bg-background p-2.5 text-xs outline-none"
                              />
                            ) : null}
                          </>
                        ) : null}

                        {/* 4B. SIMPLE PRAYER ("Oración") */}
                        {item.type === 'prayer' ? (
                          <>
                            <div className="flex flex-wrap gap-1">
                              {PRAYER_PRESETS.map((preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() => updateItem(item.id, { momentLabel: preset })}
                                  className={cn(
                                    'rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors',
                                    item.momentLabel === preset
                                      ? 'border-primary bg-primary/10 text-primary'
                                      : 'border-border bg-secondary/50 text-zinc-500 hover:text-foreground',
                                  )}
                                >
                                  {preset}
                                </button>
                              ))}
                            </div>

                            <div className="grid gap-2.5 sm:grid-cols-2">
                              <label className="block space-y-1">
                                <span className="block text-xs font-medium text-zinc-500">Título</span>
                                <input
                                  type="text"
                                  value={item.momentLabel}
                                  onChange={(e) => updateItem(item.id, { momentLabel: e.target.value })}
                                  placeholder="Oración"
                                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                />
                              </label>
                              <label className="block space-y-1">
                                <span className="block text-xs font-medium text-zinc-500">Responsable / Quién ora</span>
                                <input
                                  type="text"
                                  value={item.responsible}
                                  onChange={(e) => updateItem(item.id, { responsible: e.target.value })}
                                  placeholder="Ej. Hno. Humberto Florentín"
                                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                />
                              </label>
                            </div>

                            <label className="block space-y-1">
                              <span className="block text-xs font-medium text-zinc-500">Motivo / Nota breve (opcional)</span>
                              <input
                                type="text"
                                value={item.detail}
                                onChange={(e) => updateItem(item.id, { detail: e.target.value })}
                                placeholder="Ej. Por la congregación, por las ofrendas…"
                                className="h-9 w-full rounded-xl border border-input bg-background px-3 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              />
                            </label>
                          </>
                        ) : null}

                        {/* 5. PRAYER & ANNOUNCEMENTS */}
                        {item.type === 'prayer_announcements' ? (
                          <>
                            <label className="block space-y-1">
                              <span className="block text-[11px] font-semibold text-muted-foreground">Responsable</span>
                              <input
                                type="text"
                                value={item.responsible}
                                onChange={(e) => updateItem(item.id, { responsible: e.target.value })}
                                placeholder="Ej. Hno. Marcos"
                                className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none"
                              />
                            </label>

                            <div className="grid gap-3 sm:grid-cols-2">
                              {/* Oración / Peticiones */}
                              <div className="space-y-1.5 rounded-xl border border-border bg-[#F4F4F6]/60 p-2.5 dark:bg-background/60">
                                <p className="flex items-center gap-1.5 text-[11px] font-bold text-foreground">
                                  <HeartHandshake className="size-3.5 text-primary" />
                                  Oración / Peticiones / Gratitud
                                </p>
                                {(item.prayerItems ?? []).map((p, pIdx) => (
                                  <div key={pIdx} className="flex items-center gap-1">
                                    <input
                                      type="text"
                                      value={p}
                                      onChange={(e) => {
                                        const next = [...item.prayerItems];
                                        next[pIdx] = e.target.value;
                                        updateItem(item.id, { prayerItems: next });
                                      }}
                                      placeholder="Ej. Salud de la familia…"
                                      className="h-8 flex-1 rounded-lg border border-input bg-white px-2 text-xs outline-none dark:bg-card"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateItem(item.id, {
                                          prayerItems: item.prayerItems.filter((_, i) => i !== pIdx),
                                        })
                                      }
                                      className="grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground hover:text-destructive"
                                    >
                                      <X className="size-3.5" />
                                    </button>
                                  </div>
                                ))}
                                <button
                                  type="button"
                                  onClick={() => updateItem(item.id, { prayerItems: [...(item.prayerItems ?? []), ''] })}
                                  className="inline-flex h-7 items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                                >
                                  <Plus className="size-3" />
                                  Agregar petición
                                </button>
                              </div>

                              {/* Avisos */}
                              <div className="space-y-1.5 rounded-xl border border-border bg-[#F4F4F6]/60 p-2.5 dark:bg-background/60">
                                <p className="flex items-center gap-1.5 text-[11px] font-bold text-foreground">
                                  <ListChecks className="size-3.5 text-amber-600" />
                                  Avisos
                                </p>
                                {(item.announcementItems ?? []).map((a, aIdx) => (
                                  <div key={aIdx} className="flex items-center gap-1">
                                    <input
                                      type="text"
                                      value={a}
                                      onChange={(e) => {
                                        const next = [...item.announcementItems];
                                        next[aIdx] = e.target.value;
                                        updateItem(item.id, { announcementItems: next });
                                      }}
                                      placeholder="Ej. Reunión de jóvenes sábado 18h…"
                                      className="h-8 flex-1 rounded-lg border border-input bg-white px-2 text-xs outline-none dark:bg-card"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateItem(item.id, {
                                          announcementItems: item.announcementItems.filter((_, i) => i !== aIdx),
                                        })
                                      }
                                      className="grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground hover:text-destructive"
                                    >
                                      <X className="size-3.5" />
                                    </button>
                                  </div>
                                ))}
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateItem(item.id, {
                                      announcementItems: [...(item.announcementItems ?? []), ''],
                                    })
                                  }
                                  className="inline-flex h-7 items-center gap-1 text-[11px] font-semibold text-amber-600 hover:underline"
                                >
                                  <Plus className="size-3" />
                                  Agregar aviso
                                </button>
                              </div>
                            </div>
                          </>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}

            <div className="pt-2">
              <AddBlockMenu onAdd={(t) => insertBlock(t)} />
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Real Live A4 Preview */}
        <div className="flex flex-col rounded-2xl border border-black/[0.04] bg-white p-4 shadow-xs dark:border-border dark:bg-card sm:p-5 lg:max-h-[calc(100dvh-9.5rem)]">
          <GuidePreview guide={guide} songs={songs} />
        </div>
      </div>
    </div>
  );
}
