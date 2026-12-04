'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, Check, ChevronLeft, ChevronRight, Clock, ImagePlus, MapPin, Upload, X } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

const MONTHS_LOWER = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

const MONTHS_SHORT_LOWER = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const WEEKDAYS_SHORT_LOWER = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const WEEKDAYS_HEADER = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES_5 = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function formatShortWeekdayDate(iso) {
  if (!iso || typeof iso !== 'string') return '';
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return iso;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (Number.isNaN(d.getTime())) return iso;
  return `${WEEKDAYS_SHORT_LOWER[d.getDay()]}, ${d.getDate()} ${MONTHS_SHORT_LOWER[d.getMonth()]}`;
}

export function DatePickerPopover({
  value = '',
  onChange,
  placeholder = 'Elige una fecha',
  variant = 'pill', // 'pill' | 'input'
}) {
  const today = useMemo(() => new Date(), []);
  const todayIso = `${today.getFullYear()}-${pad2(today.getMonth() + 1)}-${pad2(today.getDate())}`;

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(() => {
    const m = String(value || '').match(/^(\d{4})-(\d{2})/);
    return m ? Number(m[1]) : today.getFullYear();
  });
  const [viewMonth, setViewMonth] = useState(() => {
    const m = String(value || '').match(/^(\d{4})-(\d{2})/);
    return m ? Number(m[2]) - 1 : today.getMonth();
  });

  const handleOpenChange = (next) => {
    if (next && value) {
      const m = String(value).match(/^(\d{4})-(\d{2})/);
      if (m) {
        setViewYear(Number(m[1]));
        setViewMonth(Number(m[2]) - 1);
      }
    }
    setOpen(next);
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const cells = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    // Monday-first offset: Sun(0) -> 6, Mon(1) -> 0, ...
    const startOffset = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const arr = [];
    for (let i = 0; i < startOffset; i += 1) arr.push(null);
    for (let day = 1; day <= daysInMonth; day += 1) {
      arr.push({
        day,
        iso: `${viewYear}-${pad2(viewMonth + 1)}-${pad2(day)}`,
      });
    }
    return arr;
  }, [viewYear, viewMonth]);

  const label = value ? formatShortWeekdayDate(value) : placeholder;

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        {variant === 'input' ? (
          <button
            type="button"
            className="flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-input bg-background px-3 text-left text-xs transition-colors hover:border-primary/50 select-none"
          >
            <span className={cn(value ? 'font-medium text-foreground' : 'text-muted-foreground')}>{label}</span>
            <Calendar className="size-3.5 shrink-0 text-muted-foreground" />
          </button>
        ) : (
          <button
            type="button"
            className={cn(
              'inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-xs font-medium transition-colors select-none',
              value
                ? 'border-[#0B74DE]/35 bg-[#0B74DE]/8 text-foreground'
                : 'border-border bg-[#F4F4F6]/90 text-muted-foreground hover:text-foreground dark:bg-background',
            )}
          >
            <Calendar className="size-3.5 text-[#0B74DE]" />
            <span>{label}</span>
          </button>
        )}
      </PopoverTrigger>

      <PopoverContent
        align="start"
        sideOffset={8}
        className="w-[296px] rounded-2xl border border-border bg-white p-3.5 shadow-xl dark:bg-card"
      >
        {/* Month Header */}
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={prevMonth}
            aria-label="Mes anterior"
            className="grid size-7 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <ChevronLeft className="size-4" />
          </button>
          <span className="text-xs font-semibold text-foreground capitalize">
            {MONTHS_LOWER[viewMonth]} de {viewYear}
          </span>
          <button
            type="button"
            onClick={nextMonth}
            aria-label="Mes siguiente"
            className="grid size-7 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>

        {/* Weekday Headers */}
        <div className="mb-1.5 grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS_HEADER.map((w) => (
            <span key={w} className="text-[10px] font-semibold tracking-wider text-muted-foreground">
              {w}
            </span>
          ))}
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 gap-1">
          {cells.map((cell, idx) => {
            if (!cell) return <span key={`empty-${idx}`} className="size-8" />;
            const isSelected = cell.iso === value;
            const isToday = cell.iso === todayIso;
            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => {
                  onChange?.(cell.iso);
                  setOpen(false);
                }}
                className={cn(
                  'mx-auto grid size-8 cursor-pointer place-items-center rounded-full text-xs font-medium tabular-nums transition-colors select-none',
                  isSelected
                    ? 'bg-[#0B74DE] font-semibold text-white shadow-xs'
                    : isToday
                      ? 'text-foreground ring-1 ring-foreground/35 hover:bg-accent'
                      : 'text-foreground hover:bg-accent',
                )}
              >
                {cell.day}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function TimePickerPopover({
  value = '',
  onChange,
  placeholder = 'Elige una hora',
  variant = 'pill', // 'pill' | 'input'
}) {
  const [open, setOpen] = useState(false);

  const [selectedHour, selectedMin] = useMemo(() => {
    const m = String(value || '').match(/^(\d{2}):(\d{2})/);
    if (!m) return ['19', '00'];
    // Snap minute display to nearest 5 if needed
    const snapped = pad2(Math.floor(Number(m[2]) / 5) * 5);
    return [m[1], snapped];
  }, [value]);

  const pickHour = (h) => {
    onChange?.(`${h}:${value ? selectedMin : '00'}`);
  };

  const pickMinute = (m) => {
    onChange?.(`${value ? selectedHour : '19'}:${m}`);
    setOpen(false);
  };

  const label = value ? `${value}` : placeholder;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {variant === 'input' ? (
          <button
            type="button"
            className="flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-input bg-background px-3 text-left text-xs transition-colors hover:border-primary/50 select-none"
          >
            <span className={cn('tabular-nums', value ? 'font-medium text-foreground' : 'text-muted-foreground')}>
              {label}
            </span>
            <Clock className="size-3.5 shrink-0 text-muted-foreground" />
          </button>
        ) : (
          <button
            type="button"
            className={cn(
              'inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-xs font-medium tabular-nums transition-colors select-none',
              value
                ? 'border-[#0B74DE]/35 bg-[#0B74DE]/8 text-foreground'
                : 'border-border bg-[#F4F4F6]/90 text-muted-foreground hover:text-foreground dark:bg-background',
            )}
          >
            <Clock className="size-3.5 text-[#0B74DE]" />
            <span>{label}</span>
          </button>
        )}
      </PopoverTrigger>

      <PopoverContent
        align="start"
        sideOffset={8}
        className="w-[184px] rounded-2xl border border-border bg-white p-2.5 shadow-xl dark:bg-card"
      >
        <div className="mb-1.5 grid grid-cols-2 gap-2 px-1 text-center text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
          <span>Hora</span>
          <span>Min</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {/* Hours Column */}
          <div className="h-52 space-y-1 overflow-y-auto pr-1">
            {HOURS.map((h) => {
              const active = Boolean(value) && selectedHour === h;
              return (
                <button
                  key={h}
                  type="button"
                  onClick={() => pickHour(h)}
                  className={cn(
                    'flex h-8 w-full cursor-pointer items-center justify-center rounded-xl text-xs font-medium tabular-nums transition-colors select-none',
                    active
                      ? 'bg-[#0B74DE] font-semibold text-white'
                      : 'text-foreground hover:bg-[#F4F4F6] dark:hover:bg-background',
                  )}
                >
                  {h}
                </button>
              );
            })}
          </div>

          {/* Minutes Column (5-min steps) */}
          <div className="h-52 space-y-1 overflow-y-auto border-l border-border/70 pl-2">
            {MINUTES_5.map((m) => {
              const active = Boolean(value) && selectedMin === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => pickMinute(m)}
                  className={cn(
                    'flex h-8 w-full cursor-pointer items-center justify-center rounded-xl text-xs font-medium tabular-nums transition-colors select-none',
                    active
                      ? 'bg-[#0B74DE] font-semibold text-white'
                      : 'text-foreground hover:bg-[#F4F4F6] dark:hover:bg-background',
                  )}
                >
                  {m}
                </button>
              );
            })}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function LocationPickerPopover({ value = '', onChange }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);

  const handleOpenChange = (next) => {
    if (next) {
      setDraft(value || '');
    } else if (draft !== value) {
      onChange?.(draft.trim());
    }
    setOpen(next);
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            'inline-flex h-9 max-w-[240px] cursor-pointer items-center gap-2 rounded-full border px-3.5 text-xs font-medium transition-colors select-none',
            value
              ? 'border-[#0B74DE]/35 bg-[#0B74DE]/8 text-foreground'
              : 'border-border bg-[#F4F4F6]/90 text-muted-foreground hover:text-foreground dark:bg-background',
          )}
        >
          <MapPin className="size-3.5 shrink-0 text-[#0B74DE]" />
          <span className="truncate">{value || 'Añadir una ubicación'}</span>
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        sideOffset={8}
        className="w-72 rounded-2xl border border-border bg-white p-2.5 shadow-xl dark:bg-card"
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              onChange?.(draft.trim());
              setOpen(false);
            }
          }}
          placeholder="Introduce la ubicación"
          autoFocus
          className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-[#0B74DE]"
        />
      </PopoverContent>
    </Popover>
  );
}

function makePresetSvg(c1, c2, c3) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 320"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="55%" stop-color="${c2}"/><stop offset="100%" stop-color="${c3}"/></linearGradient></defs><rect width="800" height="320" fill="url(#g)"/><circle cx="640" cy="60" r="190" fill="#ffffff" fill-opacity="0.16"/><circle cx="140" cy="280" r="220" fill="#ffffff" fill-opacity="0.12"/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const COVER_PRESETS = [
  { id: 'sky', label: 'Cielo sereno', src: makePresetSvg('#0F2942', '#1B5E9E', '#7BC1FA') },
  { id: 'gold', label: 'Amanecer dorado', src: makePresetSvg('#78350F', '#D97706', '#FDE68A') },
  { id: 'slate', label: 'Noche SongStage', src: makePresetSvg('#0B151B', '#12222A', '#334E5E') },
  { id: 'emerald', label: 'Olivo suave', src: makePresetSvg('#064E3B', '#0F766E', '#99F6E4') },
  { id: 'violet', label: 'Atardecer púrpura', src: makePresetSvg('#312E81', '#6366F1', '#C7D2FE') },
  { id: 'warm', label: 'Arena cálida', src: makePresetSvg('#44403C', '#A8A29E', '#F5F5F4') },
];

export function CoverImageModal({ open, currentCover, onClose, onSave }) {
  const fileInputRef = useRef(null);
  const [selected, setSelected] = useState(currentCover || null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (open) setSelected(currentCover || null);
  }, [open, currentCover]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        onSave(selected);
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, selected, onClose, onSave]);

  if (!open) return null;

  const readFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    if (file.size > 10 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setSelected(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-white shadow-2xl dark:bg-card">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <div className="flex items-center gap-2">
            <ImagePlus className="size-4 text-[#0B74DE]" />
            <h3 className="text-sm font-semibold text-foreground">Foto de portada</h3>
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
        <div className="space-y-4 p-5">
          {/* Drag & Drop Upload Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              readFile(e.dataTransfer.files?.[0]);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              'flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors',
              dragging
                ? 'border-[#0B74DE] bg-[#0B74DE]/8'
                : 'border-border bg-[#F4F4F6]/60 hover:border-[#0B74DE]/50 dark:bg-background/60',
            )}
          >
            <span className="grid size-10 place-items-center rounded-xl bg-white text-[#0B74DE] shadow-2xs dark:bg-card">
              <Upload className="size-5" />
            </span>
            <p className="mt-2.5 text-xs font-semibold text-foreground">
              Arrastra una imagen aquí o haz clic para subir
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">JPG o PNG de hasta 10 MB</p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                readFile(e.target.files?.[0]);
                e.target.value = '';
              }}
              className="hidden"
            />
          </div>

          {/* Preset Backgrounds */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">Predeterminado</span>
              {selected ? (
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="cursor-pointer text-[11px] font-medium text-muted-foreground hover:text-destructive"
                >
                  Quitar portada
                </button>
              ) : null}
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {COVER_PRESETS.map((p) => {
                const active = selected === p.src;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelected(p.src)}
                    title={p.label}
                    className={cn(
                      'group relative h-16 cursor-pointer overflow-hidden rounded-xl border-2 transition-all',
                      active ? 'border-[#0B74DE] ring-2 ring-[#0B74DE]/25' : 'border-transparent hover:border-border',
                    )}
                  >
                    <img src={p.src} alt={p.label} className="h-full w-full object-cover" />
                    {active ? (
                      <span className="absolute top-1.5 right-1.5 grid size-5 place-items-center rounded-full bg-[#0B74DE] text-white shadow-xs">
                        <Check className="size-3" />
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer with Esc / Enter Hints */}
        <div className="flex items-center justify-end gap-2 border-t border-border bg-[#F4F4F6]/60 px-5 py-3 dark:bg-background/50">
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
            onClick={() => {
              onSave(selected);
              onClose();
            }}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B74DE] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0964C2] select-none"
          >
            Guardar
            <kbd className="rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-medium text-white">↵</kbd>
          </button>
        </div>
      </div>
    </div>
  );
}
