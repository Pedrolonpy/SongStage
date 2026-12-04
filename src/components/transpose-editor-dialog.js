'use client';

import { useState } from 'react';
import { ArrowRight, Minus, Plus } from 'lucide-react';
import { ResponsiveDialog } from '@/components/ui/responsive-dialog';
import { Button } from '@/components/ui/button';
import { transposeName } from '@/lib/chords/parse';
import { KEY_ROOTS, semitonesBetweenKeys } from '@/lib/sheet/blocks';
import { cn } from '@/lib/utils';

export function TransposeEditorDialog({ open, onOpenChange, currentKey, onApply }) {
  const [semitones, setSemitones] = useState(0);

  const isMinor = /m$/i.test((currentKey ?? '').trim());
  const baseKey = (currentKey ?? '').trim();
  const nextKey = baseKey ? transposeName(baseKey, semitones) : '';

  const close = () => {
    setSemitones(0);
    onOpenChange(false);
  };

  const apply = () => {
    if (semitones === 0) return;
    onApply(semitones, nextKey);
    close();
  };

  const pickTargetRoot = (root) => {
    const target = isMinor ? `${root}m` : root;
    const diff = semitonesBetweenKeys(baseKey || 'C', target);
    setSemitones(diff);
  };

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => (next ? onOpenChange(true) : close())}
      title="Transponer canción"
      description="Transpone todos los acordes [Acorde] de todos los bloques y actualiza la tonalidad."
      className="sm:max-w-md"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button type="button" variant="outline" className="h-10 rounded-xl px-4" onClick={close}>
            Cancelar
          </Button>
          <Button type="button" className="h-10 rounded-xl px-4" disabled={semitones === 0} onClick={apply}>
            Aplicar transposición
          </Button>
        </div>
      }
    >
      <div className="space-y-5 pt-2">
        {/* Semitone stepper */}
        <div className="flex items-center justify-center gap-4">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-11 rounded-xl"
            aria-label="Bajar un semitono"
            disabled={semitones <= -6}
            onClick={() => setSemitones((s) => Math.max(-6, s - 1))}
          >
            <Minus className="size-4" />
          </Button>

          <div className="min-w-32 text-center">
            {baseKey ? (
              <div className="flex items-center justify-center gap-2 font-sans tabular-nums text-xl font-bold">
                <span className="text-muted-foreground">{baseKey}</span>
                <ArrowRight className="size-4 text-muted-foreground" />
                <span className="text-chord">{nextKey}</span>
              </div>
            ) : null}
            <p className="mt-0.5 text-xs text-muted-foreground">
              {semitones === 0
                ? 'Sin cambios (0 semitonos)'
                : `${semitones > 0 ? `+${semitones}` : semitones} semitono${Math.abs(semitones) === 1 ? '' : 's'}`}
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-11 rounded-xl"
            aria-label="Subir un semitono"
            disabled={semitones >= 6}
            onClick={() => setSemitones((s) => Math.min(6, s + 1))}
          >
            <Plus className="size-4" />
          </Button>
        </div>

        {/* Target key selector */}
        {baseKey ? (
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">O elige la nueva tonalidad destino:</p>
            <div className="grid grid-cols-6 gap-1.5">
              {KEY_ROOTS.map((root) => {
                const candidate = isMinor ? `${root}m` : root;
                const active = nextKey === candidate;
                return (
                  <button
                    key={root}
                    type="button"
                    onClick={() => pickTargetRoot(root)}
                    className={cn(
                      'h-9 rounded-lg border font-sans tabular-nums text-xs font-semibold transition-colors',
                      active
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-input bg-card hover:bg-accent',
                    )}
                  >
                    {candidate}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    </ResponsiveDialog>
  );
}
