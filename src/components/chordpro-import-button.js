'use client';

import { useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, FileMusic, Loader2, PencilLine, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ResponsiveDialog } from '@/components/ui/responsive-dialog';
import { importChordProFiles } from '@/app/songs/actions';
import { cn } from '@/lib/utils';

const MODE_CONFIG = {
  chordpro: {
    title: 'Importar archivos ChordPro',
    description: 'Sube uno o varios archivos .cho, .chordpro o .chopro.',
    accept: '.cho,.chordpro,.chopro,.crd,.pro,.txt',
  },
  onsong: {
    title: 'Importar desde OnSong',
    description: 'Sube uno o varios archivos .onsong o .txt con formato compatible.',
    accept: '.onsong,.txt,.cho,.chordpro',
  },
  pdf: {
    title: 'Importar desde texto / PDF',
    description: 'Sube un archivo de texto exportado de PDF o pega el contenido desde Agregar canción.',
    accept: '.txt,.cho,.chordpro,.onsong',
  },
};

export function ImportFilesDialog({ open, onOpenChange, mode = 'chordpro', folderId = null }) {
  const router = useRouter();
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [result, setResult] = useState(null);
  const [pending, startTransition] = useTransition();

  const cfg = MODE_CONFIG[mode] ?? MODE_CONFIG.chordpro;

  const reset = () => {
    setResult(null);
    setDragging(false);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleOpenChange = (next) => {
    onOpenChange(next);
    if (!next) reset();
  };

  const processFiles = (fileList) => {
    const selected = Array.from(fileList ?? []);
    if (selected.length === 0) return;

    startTransition(async () => {
      const payload = await Promise.all(
        selected.map(async (file) => ({
          filename: file.name,
          content: await file.text(),
        })),
      );

      const response = await importChordProFiles(payload, { folderId, importMode: mode });

      if (selected.length === 1 && response.imported.length === 1 && response.errors.length === 0) {
        onOpenChange(false);
        reset();
        router.push(`/songs/${response.imported[0].id}/edit`);
        return;
      }

      setResult(response);
      if (response.imported.length > 0) router.refresh();
    });
  };

  const onDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    if (pending) return;
    processFiles(event.dataTransfer?.files);
  };

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={handleOpenChange}
      title={cfg.title}
      description={cfg.description}
      className="sm:max-w-lg"
    >
      <div className="space-y-4 pt-1">
        <input
          ref={inputRef}
          type="file"
          accept={cfg.accept}
          multiple
          className="sr-only"
          onChange={(event) => {
            processFiles(event.target.files);
            event.target.value = '';
          }}
        />

        {result ? (
          <div className="space-y-4">
            {result.imported.length > 0 ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-border bg-secondary/60 p-3.5 text-sm">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-brand" />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="font-semibold">
                    {result.imported.length === 1
                      ? '1 canción importada correctamente'
                      : `${result.imported.length} canciones importadas correctamente`}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Ya están guardadas en tu biblioteca. Puedes abrir o editar cualquiera ahora.
                  </p>
                </div>
              </div>
            ) : null}

            {result.imported.length > 0 ? (
              <ul className="max-h-60 divide-y divide-border overflow-y-auto rounded-xl border border-border bg-card">
                {result.imported.map((song) => (
                  <li key={song.id} className="flex items-center gap-2 px-3 py-2.5">
                    <FileMusic className="size-4 shrink-0 text-brand" />
                    <Link
                      href={`/songs/${song.id}`}
                      onClick={() => handleOpenChange(false)}
                      className="min-w-0 flex-1 hover:underline"
                    >
                      <span className="block truncate text-sm font-medium">{song.title}</span>
                      <span className="block truncate text-xs text-muted-foreground">{song.artist}</span>
                    </Link>
                    <Button asChild variant="ghost" size="sm" className="h-9 shrink-0 gap-1.5 rounded-lg px-2.5">
                      <Link href={`/songs/${song.id}/edit`} onClick={() => handleOpenChange(false)}>
                        <PencilLine className="size-3.5" />
                        Editar
                      </Link>
                    </Button>
                  </li>
                ))}
              </ul>
            ) : null}

            {result.errors.length > 0 ? (
              <div className="space-y-1.5 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
                <p className="flex items-center gap-1.5 font-medium">
                  <AlertCircle className="size-4 shrink-0" />
                  No se pudieron importar {result.errors.length} archivo{result.errors.length === 1 ? '' : 's'}:
                </p>
                <ul className="list-disc space-y-0.5 pl-5 text-xs">
                  {result.errors.map((err, index) => (
                    <li key={`${err.filename}-${index}`}>
                      <span className="font-medium">{err.filename}</span>: {err.error}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="flex gap-2">
              <Button type="button" variant="outline" className="h-11 flex-1 rounded-xl" onClick={reset}>
                Importar más
              </Button>
              <Button type="button" className="h-11 flex-1 rounded-xl" onClick={() => handleOpenChange(false)}>
                Listo
              </Button>
            </div>
          </div>
        ) : (
          <div
            onDragOver={(event) => {
              event.preventDefault();
              if (!dragging) setDragging(true);
            }}
            onDragLeave={(event) => {
              event.preventDefault();
              setDragging(false);
            }}
            onDrop={onDrop}
            onClick={() => !pending && inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(event) => {
              if ((event.key === 'Enter' || event.key === ' ') && !pending) {
                event.preventDefault();
                inputRef.current?.click();
              }
            }}
            className={cn(
              'flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors',
              dragging ? 'border-primary bg-primary/10' : 'border-border bg-card hover:border-primary/60 hover:bg-accent/40',
              pending && 'pointer-events-none opacity-70',
            )}
          >
            <span className="grid size-12 place-items-center rounded-xl bg-secondary text-brand">
              {pending ? <Loader2 className="size-6 animate-spin" /> : <Upload className="size-6" />}
            </span>
            <div className="space-y-1">
              <p className="font-medium">
                {pending ? 'Importando archivos…' : 'Arrastra tus archivos aquí o haz clic para elegir'}
              </p>
              <p className="text-xs text-muted-foreground">
                Si subes 1 archivo se abrirá directamente para editar; si subes varios, se agregarán todos a la lista.
              </p>
            </div>
          </div>
        )}
      </div>
    </ResponsiveDialog>
  );
}

export function ImportChordProButton({ className }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant="outline"
        className={cn('h-11 gap-2 rounded-xl px-3.5', className)}
        onClick={() => setOpen(true)}
      >
        <Upload className="size-4" />
        <span className="hidden sm:inline">Importar ChordPro</span>
        <span className="sm:hidden">Importar</span>
      </Button>
      <ImportFilesDialog open={open} onOpenChange={setOpen} mode="chordpro" />
    </>
  );
}
