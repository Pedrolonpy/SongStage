'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import { ResponsiveDialog } from '@/components/ui/responsive-dialog';
import { Button } from '@/components/ui/button';
import { BlockBadge } from '@/components/structure-editor';
import { BLOCK_TYPES, nextSectionPreview } from '@/lib/sheet/blocks';
import { cn } from '@/lib/utils';

export function AddSectionsDialog({ open, onOpenChange, existingSections, onAdd }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState([]);

  const items = useMemo(
    () => BLOCK_TYPES.map((type) => nextSectionPreview(existingSections, type)),
    [existingSections],
  );

  const filtered = useMemo(() => {
    const q = query
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    if (!q) return items;
    return items.filter((item) => {
      const label = item.label.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const code = item.code.toLowerCase();
      return label.includes(q) || code.includes(q);
    });
  }, [items, query]);

  const toggle = (type) => {
    setSelected((current) =>
      current.includes(type) ? current.filter((t) => t !== type) : [...current, type],
    );
  };

  const close = () => {
    setQuery('');
    setSelected([]);
    onOpenChange(false);
  };

  const confirm = () => {
    if (selected.length === 0) return;
    onAdd(selected);
    close();
  };

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Enter' && selected.length > 0) {
        event.preventDefault();
        confirm();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => (next ? onOpenChange(true) : close())}
      title="Añadir nuevas secciones"
      description="Selecciona una o varias secciones para agregarlas a la canción."
      className="sm:max-w-md"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button type="button" variant="outline" className="h-10 gap-1.5 rounded-xl px-4" onClick={close}>
            Cancelar
            <kbd className="hidden rounded bg-secondary px-1.5 py-0.5 font-sans tabular-nums text-[10px] text-muted-foreground sm:inline">
              Esc
            </kbd>
          </Button>
          <Button
            type="button"
            className="h-10 gap-1.5 rounded-xl px-4"
            disabled={selected.length === 0}
            onClick={confirm}
          >
            Añadir {selected.length > 0 ? `(${selected.length})` : ''}
            <kbd className="hidden rounded bg-primary-foreground/15 px-1.5 py-0.5 font-sans tabular-nums text-[10px] sm:inline">
              Enter
            </kbd>
          </Button>
        </div>
      }
    >
      <div className="space-y-3 pt-1">
        <label className="flex h-10 items-center gap-2 rounded-xl border border-input bg-card px-3 focus-within:ring-2 focus-within:ring-ring">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar una nueva sección"
            aria-label="Buscar una nueva sección"
            autoFocus
            className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </label>

        {filtered.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border py-8 text-center text-sm text-muted-foreground">
            No se encontró ninguna sección para “{query}”.
          </p>
        ) : (
          <ul className="max-h-80 space-y-1 overflow-y-auto pr-1">
            {filtered.map((item) => {
              const checked = selected.includes(item.type);
              return (
                <li key={item.type}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => toggle(item.type)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors',
                      checked
                        ? 'border-primary/70 bg-primary/10'
                        : 'border-transparent hover:border-border hover:bg-accent/50',
                    )}
                  >
                    <span
                      className={cn(
                        'grid size-5 shrink-0 place-items-center rounded-md border transition-colors',
                        checked
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-input bg-card',
                      )}
                    >
                      {checked ? <Check className="size-3.5" /> : null}
                    </span>
                    <BlockBadge section={item} compact />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </ResponsiveDialog>
  );
}
