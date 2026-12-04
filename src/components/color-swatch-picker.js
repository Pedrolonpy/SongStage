'use client';

import { cn } from '@/lib/utils';

export function ColorSwatchPicker({ label, value, presets = [], onChange }) {
  return (
    <div className="space-y-1.5">
      {label ? (
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            {label}
          </span>
          <span className="font-sans tabular-nums text-[10px] text-muted-foreground uppercase">{value}</span>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-1.5">
        {presets.map((preset) => {
          const active = value?.toLowerCase() === preset.color.toLowerCase();
          return (
            <button
              key={preset.color}
              type="button"
              title={`${preset.label} (${preset.color})`}
              aria-label={`${preset.label} (${preset.color})`}
              onClick={() => onChange(preset.color)}
              className={cn(
                'size-6 rounded-full border transition-transform hover:scale-110',
                active ? 'ring-2 ring-primary ring-offset-2 ring-offset-card' : 'border-border',
              )}
              style={{ backgroundColor: preset.color }}
            />
          );
        })}

        <label
          title="Elegir color personalizado"
          className="relative inline-flex h-6 cursor-pointer items-center gap-1 rounded-full border border-input bg-background px-2 text-[10px] font-medium text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground"
        >
          <span
            className="size-3 rounded-full border border-border"
            style={{ backgroundColor: value }}
          />
          <span>Personalizado</span>
          <input
            type="color"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className="sr-only"
          />
        </label>
      </div>
    </div>
  );
}
