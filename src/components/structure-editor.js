'use client';

import { useState } from 'react';
import { ArrowDown, ArrowUp, CopyPlus, GripVertical, Plus, Repeat2, RotateCcw, Trash2, X } from 'lucide-react';
import { ResponsiveDialog } from '@/components/ui/responsive-dialog';
import { Button } from '@/components/ui/button';
import { blockStyleFor } from '@/lib/sheet/blocks';
import { cn } from '@/lib/utils';

export function BlockBadge({ section, compact = false }) {
  const style = blockStyleFor(section.type);
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full font-semibold tracking-tight shadow-xs select-none',
        compact ? 'py-0.5 pr-2.5 pl-1 text-xs' : 'py-1 pr-3 pl-1 text-xs',
        style.pillBg,
      )}
    >
      <span
        className={cn(
          'grid size-6 shrink-0 place-items-center rounded-full font-sans text-[11px] font-extrabold',
          style.circleClass ?? 'bg-white text-[#111827]',
        )}
      >
        {section.code}
      </span>
      <span className="truncate">{section.label}</span>
    </span>
  );
}

/**
 * Compact red repeat cue pill mounted on the bottom-right border of a section card
 * (e.g. `IN Repite Intro`, `C1 Repite Coro 1`).
 */
export function RepeatCueBadge({ cue, compact = false, onClick, title }) {
  if (!cue?.label) return null;
  const Tag = onClick ? 'button' : 'span';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      title={title}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full bg-[#F0341A] font-semibold tracking-tight text-white shadow-sm select-none',
        compact ? 'py-0.5 pr-2.5 pl-1 text-[11px]' : 'py-0.5 pr-3 pl-1 text-xs',
        onClick && 'transition-transform hover:scale-[1.02] hover:bg-[#dc2c14]',
      )}
    >
      {cue.code ? (
        <span className="grid size-5 shrink-0 place-items-center rounded-full bg-white font-sans text-[10px] font-extrabold text-[#F0341A]">
          {cue.code}
        </span>
      ) : null}
      <span className="truncate">{cue.label}</span>
    </Tag>
  );
}

/**
 * Dialog for attaching, editing, or removing a compact "Repetir sección" cue on a block.
 */
export function RepeatCueDialog({ open, onOpenChange, targetSection, allSections = [], onSave }) {
  const initialCue = targetSection?.repeatCue ?? null;
  const [code, setCode] = useState(initialCue?.code ?? '');
  const [label, setLabel] = useState(initialCue?.label ?? '');

  const handleOpenChange = (next) => {
    if (next) {
      setCode(targetSection?.repeatCue?.code ?? '');
      setLabel(targetSection?.repeatCue?.label ?? '');
    }
    onOpenChange(next);
  };

  const pickSection = (sec) => {
    setCode(sec.code);
    setLabel(`Repite ${sec.label}`);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const cleanLabel = label.trim();
    if (!cleanLabel) {
      onSave(null);
    } else {
      onSave({ code: code.trim().slice(0, 4).toUpperCase(), label: cleanLabel });
    }
    onOpenChange(false);
  };

  const handleRemove = () => {
    onSave(null);
    onOpenChange(false);
  };

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={handleOpenChange}
      title={`Aviso de repetición${targetSection ? ` · ${targetSection.label}` : ''}`}
      description="Agrega una pastilla roja compacta al final de la tarjeta para evitar duplicar bloques completos."
      className="sm:max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 pt-2">
        {allSections.length > 0 ? (
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              Vincular a una sección existente
            </p>
            <div className="flex flex-wrap gap-1.5">
              {allSections.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => pickSection(sec)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
                    label === `Repite ${sec.label}` && code === sec.code
                      ? 'border-[#F0341A] bg-[#F0341A]/15 text-foreground'
                      : 'border-border bg-secondary/60 text-muted-foreground hover:border-primary/50 hover:text-foreground',
                  )}
                >
                  <span className="font-sans tabular-nums text-[10px] font-bold">{sec.code}</span>
                  <span>Repite {sec.label}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="grid grid-cols-[5.5rem_1fr] gap-2.5">
          <label className="space-y-1">
            <span className="block text-xs font-medium text-muted-foreground">Código</span>
            <input
              type="text"
              maxLength={4}
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              placeholder="IN"
              className="h-10 w-full rounded-xl border border-input bg-background px-3 text-center font-sans tabular-nums text-sm font-bold uppercase outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>

          <label className="space-y-1">
            <span className="block text-xs font-medium text-muted-foreground">Texto del aviso</span>
            <input
              type="text"
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              placeholder="Ej. Repite Intro, Repite Coro x2…"
              className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
        </div>

        {label.trim() ? (
          <div className="flex items-center justify-between rounded-xl border border-border bg-card/70 px-3 py-2.5">
            <span className="text-xs text-muted-foreground">Vista previa:</span>
            <RepeatCueBadge cue={{ code: code.trim(), label: label.trim() }} />
          </div>
        ) : null}

        <div className="flex items-center justify-between gap-2 pt-1">
          {targetSection?.repeatCue ? (
            <Button
              type="button"
              variant="ghost"
              className="h-10 gap-1.5 rounded-xl text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={handleRemove}
            >
              <Trash2 className="size-4" />
              Quitar aviso
            </Button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" className="h-10 rounded-xl" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="h-10 rounded-xl font-semibold">
              Guardar aviso
            </Button>
          </div>
        </div>
      </form>
    </ResponsiveDialog>
  );
}

export function StructureEditor({ open, onOpenChange, sections, arrangement, onChange, onUpdateRepeatCue }) {
  const [dragIndex, setDragIndex] = useState(null);
  const [overIndex, setOverIndex] = useState(null);
  const [cueSection, setCueSection] = useState(null);

  const byId = new Map(sections.map((section) => [section.id, section]));

  const move = (from, to) => {
    if (to < 0 || to >= arrangement.length || from === to) return;
    const next = [...arrangement];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  const duplicateAt = (index) => {
    const next = [...arrangement];
    next.splice(index + 1, 0, arrangement[index]);
    onChange(next);
  };

  const removeAt = (index) => {
    const next = arrangement.filter((_, i) => i !== index);
    onChange(next);
  };

  const appendSection = (id) => {
    onChange([...arrangement, id]);
  };

  const resetOrder = () => {
    onChange(sections.map((section) => section.id));
  };

  return (
    <>
      <ResponsiveDialog
        open={open}
        onOpenChange={onOpenChange}
        persistent
        title="Editar estructura"
        description="Arrastra o usa las flechas para reordenar. También puedes adjuntar un aviso rojo compacto de repetición al final de cualquier bloque."
        className="sm:max-w-lg"
        footer={
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" className="h-11 gap-1.5 rounded-xl" onClick={resetOrder}>
              <RotateCcw className="size-4" />
              Restablecer
            </Button>
            <Button type="button" className="h-11 flex-1 rounded-xl" onClick={() => onOpenChange(false)}>
              Listo
            </Button>
          </div>
        }
      >
        <div className="space-y-5 pt-1 pb-2">
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                Secuencia actual ({arrangement.length})
              </h3>
            </div>

            {arrangement.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border py-6 text-center text-sm text-muted-foreground">
                No hay bloques en la secuencia. Agrega alguno desde abajo.
              </p>
            ) : (
              <ul data-vaul-no-drag className="space-y-1.5">
                {arrangement.map((id, index) => {
                  const section = byId.get(id);
                  if (!section) return null;

                  return (
                    <li
                      key={`${id}-${index}`}
                      draggable
                      onDragStart={(event) => {
                        setDragIndex(index);
                        event.dataTransfer.effectAllowed = 'move';
                        event.dataTransfer.setData('text/plain', String(index));
                      }}
                      onDragOver={(event) => {
                        event.preventDefault();
                        if (overIndex !== index) setOverIndex(index);
                      }}
                      onDrop={(event) => {
                        event.preventDefault();
                        if (dragIndex !== null && dragIndex !== index) move(dragIndex, index);
                        setDragIndex(null);
                        setOverIndex(null);
                      }}
                      onDragEnd={() => {
                        setDragIndex(null);
                        setOverIndex(null);
                      }}
                      className={cn(
                        'flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card px-2.5 py-2 transition-colors',
                        dragIndex === index && 'opacity-50',
                        overIndex === index && dragIndex !== index && 'border-primary bg-primary/10',
                      )}
                    >
                      <span
                        className="cursor-grab text-muted-foreground active:cursor-grabbing"
                        title="Arrastrar para reordenar"
                        aria-hidden
                      >
                        <GripVertical className="size-4" />
                      </span>

                      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                        <BlockBadge section={section} compact />
                        {section.repeatCue ? (
                          <RepeatCueBadge
                            cue={section.repeatCue}
                            compact
                            onClick={onUpdateRepeatCue ? () => setCueSection(section) : undefined}
                            title="Editar aviso de repetición"
                          />
                        ) : null}
                      </div>

                      <div className="flex shrink-0 items-center gap-0.5">
                        {onUpdateRepeatCue ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className={cn(
                              'size-8 rounded-lg',
                              section.repeatCue ? 'text-[#F0341A]' : 'text-muted-foreground hover:text-foreground',
                            )}
                            title="Aviso compacto de repetición"
                            aria-label={`Aviso de repetición para ${section.label}`}
                            onClick={() => setCueSection(section)}
                          >
                            <Repeat2 className="size-3.5" />
                          </Button>
                        ) : null}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-8 rounded-lg"
                          aria-label={`Subir ${section.label}`}
                          disabled={index === 0}
                          onClick={() => move(index, index - 1)}
                        >
                          <ArrowUp className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-8 rounded-lg"
                          aria-label={`Bajar ${section.label}`}
                          disabled={index === arrangement.length - 1}
                          onClick={() => move(index, index + 1)}
                        >
                          <ArrowDown className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-8 rounded-lg"
                          title={`Repetir ${section.label}`}
                          aria-label={`Repetir ${section.label}`}
                          onClick={() => duplicateAt(index)}
                        >
                          <CopyPlus className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-8 rounded-lg text-muted-foreground hover:text-destructive"
                          title="Quitar de la secuencia"
                          aria-label={`Quitar ${section.label} de la secuencia`}
                          disabled={arrangement.length <= 1}
                          onClick={() => removeAt(index)}
                        >
                          <X className="size-3.5" />
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="space-y-2">
            <h3 className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Agregar / repetir bloque
            </h3>
            <div className="flex flex-wrap gap-2">
              {sections.map((section) => (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => appendSection(section.id)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/60 py-1 pr-3 pl-1.5 text-xs font-medium transition-colors hover:border-primary/60 hover:bg-accent"
                >
                  <Plus className="size-3.5 text-muted-foreground" />
                  <BlockBadge section={section} compact />
                </button>
              ))}
            </div>
          </section>
        </div>
      </ResponsiveDialog>

      {onUpdateRepeatCue ? (
        <RepeatCueDialog
          open={Boolean(cueSection)}
          onOpenChange={(next) => {
            if (!next) setCueSection(null);
          }}
          targetSection={cueSection}
          allSections={sections}
          onSave={(cue) => {
            if (cueSection) onUpdateRepeatCue(cueSection.id, cue);
          }}
        />
      ) : null}
    </>
  );
}
