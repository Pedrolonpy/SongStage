'use client';

import { useRef, useState } from 'react';
import { ArrowRight, ClipboardPaste, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BackLink, PageBar } from '@/components/back-link';
import { Page } from '@/components/page';
import { SongEditor } from '@/components/song-editor';
import { detectFormat } from '@/lib/sheet/detect';
import { chordproToText, titleFromFilename } from '@/lib/sheet/chordpro-to-text';

// A run of tabs becomes spaces once, here, so the editor shows exactly what will be
// stored. Eight columns is the conventional tab stop for chord sheets.
function expandTabs(text) {
  return text
    .split('\n')
    .map((line) => {
      let out = '';
      for (const char of line) {
        if (char === '\t') out = out.padEnd(out.length + (8 - (out.length % 8)));
        else out += char;
      }
      return out;
    })
    .join('\n');
}

export function SongImport({ allTags, shapes }) {
  const fileInput = useRef(null);
  const [paste, setPaste] = useState('');
  const [imported, setImported] = useState(null);

  if (imported) {
    return <SongEditor initial={imported.initial} allTags={allTags} converted={imported.converted} shapes={shapes} />;
  }

  const openEditor = (rawText, filename = null) => {
    const source = rawText.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    const format = filename && /\.(chordpro|chopro|cho|crd|pro)$/i.test(filename) ? 'chordpro' : detectFormat(source);
    const expanded = expandTabs(source);

    const { body, meta } = format === 'chordpro' ? chordproToText(expanded) : { body: expanded, meta: {} };
    if (!meta.title && filename) meta.title = titleFromFilename(filename);

    setImported({
      converted: format === 'chordpro',
      initial: {
        ...meta,
        body,
        sourceText: source,
        sourceFormat: format,
        tags: [],
      },
    });
  };

  const handle = () => openEditor(paste);

  const handleFile = async (file) => {
    if (!file) return;
    openEditor(await file.text(), file.name);
  };

  const pasteFromClipboard = async () => {
    try {
      setPaste(await navigator.clipboard.readText());
    } catch {
      // Refused or unsupported; the box still takes a long-press paste.
    }
  };

  return (
    <>
      <Page className="space-y-4 pt-0">
        <input
          ref={fileInput}
          type="file"
          accept=".cho,.chordpro,.chopro,.crd,.pro,.txt"
          className="sr-only"
          onChange={(event) => {
            handleFile(event.target.files?.[0]);
            event.target.value = '';
          }}
        />

        <PageBar>
          <BackLink href="/" label="Canciones" className="mr-auto" />
          <Button
            type="button"
            variant="outline"
            className="h-10 gap-2 rounded-xl px-3.5"
            onClick={() => fileInput.current?.click()}
          >
            <Upload className="size-4" />
            Subir archivo
          </Button>
          <Button type="button" className="h-10 rounded-xl px-5" onClick={handle} disabled={paste.trim() === ''}>
            Continuar
            <ArrowRight className="size-4" />
          </Button>
        </PageBar>

        <div className="space-y-1">
          <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight">Agregar canción</h1>
          <p className="text-muted-foreground">
            Pega un cifrado o sube un archivo <code className="font-sans tabular-nums text-xs">.chordpro</code> / <code className="font-sans tabular-nums text-xs">.cho</code>. Podrás revisar y editar el resultado antes de guardar.
          </p>
        </div>

        <div className="relative">
          <textarea
            value={paste}
            onChange={(event) => setPaste(event.target.value)}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            wrap="off"
            aria-label="Cifrado pegado"
            placeholder={'[Estrofa 1]\nG                  D\nAcordes sobre la letra...'}
            className="block h-[65dvh] min-h-96 w-full resize-y rounded-xl border border-input bg-card p-4 font-sans tabular-nums text-base whitespace-pre placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:text-[0.9375rem]"
          />
          {paste === '' ? (
            <Button
              type="button"
              variant="outline"
              className="absolute right-3 bottom-3 h-11 rounded-xl"
              onClick={pasteFromClipboard}
            >
              <ClipboardPaste className="size-4" />
              Pegar
            </Button>
          ) : null}
        </div>
      </Page>
    </>
  );
}
