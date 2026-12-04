'use client';

import { forwardRef, useMemo } from 'react';
import { cn } from '@/lib/utils';

const CHORD_TOKEN = /(\[[^\]]*\])/g;

function highlightChordPro(text) {
  if (!text) return null;
  const parts = text.split(CHORD_TOKEN);
  return parts.map((part, index) => {
    if (part.startsWith('[') && part.endsWith(']')) {
      return (
        <span key={index} className="font-semibold text-blue-600 dark:text-sky-400">
          {part}
        </span>
      );
    }
    return part;
  });
}

const SHARED_TEXT_CLASSES =
  'min-h-[5.5rem] w-full font-mono text-[0.9375rem] leading-relaxed whitespace-pre-wrap break-words px-0 py-0.5';

/**
 * Inline ChordPro editor with live blue syntax highlighting for `[Chord]` tokens.
 * Uses a CSS grid stack (backdrop + transparent textarea) so height auto-grows and never drifts.
 */
export const ChordProBlockInput = forwardRef(function ChordProBlockInput(
  { value, onChange, onFocus, placeholder = 'A [G]Dios sea la [D]gloria...', ariaLabel, className },
  ref,
) {
  const highlighted = useMemo(() => highlightChordPro(value), [value]);

  return (
    <div className={cn('grid [&>*]:col-start-1 [&>*]:row-start-1', className)}>
      <div
        aria-hidden
        className={cn(SHARED_TEXT_CLASSES, 'pointer-events-none select-none text-foreground')}
      >
        {value ? (
          <>
            {highlighted}
            {value.endsWith('\n') ? '\u200b' : null}
          </>
        ) : (
          <span className="text-muted-foreground/60">{placeholder}</span>
        )}
      </div>

      <textarea
        ref={ref}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={onFocus}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        aria-label={ariaLabel}
        rows={3}
        className={cn(
          SHARED_TEXT_CLASSES,
          'resize-none overflow-hidden bg-transparent text-transparent caret-foreground outline-none selection:bg-primary/30',
        )}
      />
    </div>
  );
});
