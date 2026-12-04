'use client';

import { useEffect, useRef, useState } from 'react';
import { Bold, Eraser, Highlighter, Italic, List, ListOrdered, Palette } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  REFLECTION_HIGHLIGHT_COLORS,
  REFLECTION_TEXT_COLORS,
  sanitizeReflectionHtml,
} from '@/lib/guides/rich-text';
import { cn } from '@/lib/utils';

export function ReflectionEditor({
  value = '',
  onChange,
  placeholder = 'Breve reflexión o palabras de bienvenida…',
}) {
  const editorRef = useRef(null);
  const lastEmittedRef = useRef(null);
  const [colorOpen, setColorOpen] = useState(false);
  const [highlightOpen, setHighlightOpen] = useState(false);

  // Sync external value into contentEditable only when it diverges from our own emissions
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (value === lastEmittedRef.current) return;
    const sanitized = sanitizeReflectionHtml(value || '');
    if (el.innerHTML !== sanitized) {
      el.innerHTML = sanitized;
    }
    lastEmittedRef.current = value;
  }, [value]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    const raw = el.innerHTML;
    const plain = (el.textContent || '').trim();
    const next = plain ? sanitizeReflectionHtml(raw) : '';
    lastEmittedRef.current = next;
    onChange?.(next);
  };

  const runCommand = (cmd, arg = null) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    try {
      document.execCommand('styleWithCSS', false, true);
    } catch {
      // Ignore in browsers that don't support styleWithCSS
    }
    try {
      document.execCommand(cmd, false, arg);
    } catch {
      // Ignore unsupported command
    }
    emitChange();
  };

  const applyHighlight = (hex) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    try {
      document.execCommand('styleWithCSS', false, true);
    } catch {
      // ignore
    }
    const target = hex || 'transparent';
    const ok = document.execCommand('hiliteColor', false, target);
    if (!ok) {
      try {
        document.execCommand('backColor', false, target);
      } catch {
        // ignore
      }
    }
    setHighlightOpen(false);
    emitChange();
  };

  const applyTextColor = (hex) => {
    runCommand('foreColor', hex);
    setColorOpen(false);
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const text = e.clipboardData?.getData('text/plain') || '';
    if (!text) return;
    document.execCommand('insertText', false, text);
    emitChange();
  };

  const toolbarBtnClass =
    'grid size-7 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer select-none';

  return (
    <div className="overflow-hidden rounded-xl border border-input bg-background focus-within:ring-2 focus-within:ring-ring">
      {/* Compact Formatting Toolbar */}
      <div className="flex flex-wrap items-center gap-0.5 border-b border-border bg-[#F4F4F6]/80 px-1.5 py-1 dark:bg-card/80">
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            runCommand('bold');
          }}
          title="Negrita"
          aria-label="Negrita"
          className={toolbarBtnClass}
        >
          <Bold className="size-3.5" />
        </button>

        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            runCommand('italic');
          }}
          title="Cursiva"
          aria-label="Cursiva"
          className={toolbarBtnClass}
        >
          <Italic className="size-3.5" />
        </button>

        <span className="mx-1 h-4 w-px bg-border" />

        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            runCommand('insertUnorderedList');
          }}
          title="Lista con viñetas"
          aria-label="Lista con viñetas"
          className={toolbarBtnClass}
        >
          <List className="size-3.5" />
        </button>

        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            runCommand('insertOrderedList');
          }}
          title="Lista numerada"
          aria-label="Lista numerada"
          className={toolbarBtnClass}
        >
          <ListOrdered className="size-3.5" />
        </button>

        <span className="mx-1 h-4 w-px bg-border" />

        {/* Text Color */}
        <Popover open={colorOpen} onOpenChange={setColorOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              title="Color de texto"
              aria-label="Color de texto"
              className={toolbarBtnClass}
            >
              <Palette className="size-3.5" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" sideOffset={6} className="w-auto rounded-xl p-2">
            <p className="mb-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
              Color de texto
            </p>
            <div className="flex items-center gap-1.5">
              {REFLECTION_TEXT_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.label}
                  aria-label={c.label}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    applyTextColor(c.hex);
                  }}
                  style={{ backgroundColor: c.hex }}
                  className="size-6 cursor-pointer rounded-full border border-black/15 transition-transform hover:scale-110"
                />
              ))}
            </div>
          </PopoverContent>
        </Popover>

        {/* Soft Highlighter */}
        <Popover open={highlightOpen} onOpenChange={setHighlightOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              title="Resaltador suave"
              aria-label="Resaltador suave"
              className={toolbarBtnClass}
            >
              <Highlighter className="size-3.5" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" sideOffset={6} className="w-auto rounded-xl p-2">
            <p className="mb-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
              Resaltador
            </p>
            <div className="flex items-center gap-1.5">
              {REFLECTION_HIGHLIGHT_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.label}
                  aria-label={c.label}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    applyHighlight(c.hex);
                  }}
                  style={{ backgroundColor: c.hex }}
                  className="size-6 cursor-pointer rounded-full border border-black/15 transition-transform hover:scale-110"
                />
              ))}
              <button
                type="button"
                title="Quitar resaltado"
                aria-label="Quitar resaltado"
                onMouseDown={(e) => {
                  e.preventDefault();
                  applyHighlight(null);
                }}
                className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-full border border-border bg-white px-2 text-[10px] font-medium text-muted-foreground hover:text-foreground dark:bg-card"
              >
                <Eraser className="size-3" />
                Quitar
              </button>
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {/* Editable Content Area */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label="Reflexión"
        data-placeholder={placeholder}
        onInput={emitChange}
        onBlur={emitChange}
        onPaste={handlePaste}
        className={cn(
          'min-h-[84px] max-h-56 overflow-y-auto px-3 py-2 text-xs leading-relaxed text-foreground outline-none',
          '[&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-0.5 [&_mark]:rounded-xs [&_mark]:px-0.5',
          'empty:before:pointer-events-none empty:before:text-muted-foreground empty:before:content-[attr(data-placeholder)]',
        )}
      />
    </div>
  );
}
