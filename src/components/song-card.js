import { Columns2, Gauge, ListOrdered, Music, Rows3, User } from 'lucide-react';
import { BackLink } from '@/components/back-link';
import { SongActions } from '@/components/song-actions';
import { TagPills } from '@/components/tag-pills';
import { Button } from '@/components/ui/button';
import { artistOf } from '@/lib/display';
import { transposeName } from '@/lib/chords/parse';
import { cn } from '@/lib/utils';

/**
 * Song header card (SongStage style):
 * Top bar with back link, 1/2 column toggle, and "Editar estructura".
 * Card header with bold title, compact icon metadata row (BPM, Compás, Artista, Capo, Etiquetas),
 * quick actions, and play settings (Tonalidad, Metrónomo, Acordes, Tamaño).
 */
export function SongCard({
  song,
  transpose,
  tempo,
  timeSignature,
  columns,
  onColumns,
  onOpenStructure,
  transposeControl,
  metronomeControl,
  chordsControl,
  sizeControl,
}) {
  const settings = [
    { label: song.songKey ? 'Tonalidad' : 'Transponer', control: transposeControl },
    { label: 'Metrónomo', control: metronomeControl },
    { label: 'Acordes', control: chordsControl },
    { label: 'Tamaño', control: sizeControl },
  ];

  return (
    <header className="space-y-2.5">
      <div className="no-print flex flex-wrap items-center gap-2">
        <BackLink href="/" label="Canciones" className="mr-auto" />

        <div
          role="radiogroup"
          aria-label="Columnas de visualización"
          className="hidden h-10 items-center overflow-hidden rounded-xl border border-input bg-card md:inline-flex"
        >
          <button
            type="button"
            role="radio"
            aria-checked={columns === '1'}
            title="Vista en 1 columna"
            onClick={() => onColumns('1')}
            className={cn(
              'inline-flex h-full items-center gap-1.5 px-3 text-xs font-medium transition-colors',
              columns === '1' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent hover:text-foreground',
            )}
          >
            <Rows3 className="size-3.5" />
            1 col
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={columns === '2'}
            title="Vista en 2 columnas"
            onClick={() => onColumns('2')}
            className={cn(
              'inline-flex h-full items-center gap-1.5 border-l border-input px-3 text-xs font-medium transition-colors',
              columns === '2' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent hover:text-foreground',
            )}
          >
            <Columns2 className="size-3.5" />
            2 col
          </button>
        </div>

        <Button
          type="button"
          variant="outline"
          className="h-10 gap-1.5 rounded-xl px-3 text-xs font-medium sm:text-sm"
          onClick={onOpenStructure}
        >
          <ListOrdered className="size-4" />
          Editar estructura
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card print:border-0">
        <div className="px-4 pt-5 pb-4 sm:px-6 print:p-0">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-2">
              <h1 className="text-2xl leading-tight font-bold tracking-tight text-balance sm:text-[1.75rem]">
                {song.title}
              </h1>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Gauge className="size-4 shrink-0 text-muted-foreground/80" aria-hidden />
                  <b className="font-semibold text-foreground">{tempo}</b> BPM
                </span>

                {timeSignature ? (
                  <span className="inline-flex items-center gap-1.5 font-sans tabular-nums">
                    <Music className="size-4 shrink-0 text-muted-foreground/80" aria-hidden />
                    <b className="font-semibold text-foreground">{timeSignature}</b>
                  </span>
                ) : null}

                <span className="inline-flex items-center gap-1.5">
                  <User className="size-4 shrink-0 text-muted-foreground/80" aria-hidden />
                  <span className="truncate">{artistOf(song)}</span>
                </span>

                {song.capo ? (
                  <span>
                    Capo <b className="font-semibold text-foreground">{song.capo}</b>
                  </span>
                ) : null}

                {song.songKey ? (
                  <span className="hidden print:inline">
                    Tonalidad <b className="font-semibold">{transposeName(song.songKey, transpose)}</b>
                  </span>
                ) : null}

                {song.tags?.length > 0 ? <TagPills tags={song.tags} /> : null}
              </div>
            </div>

            <SongActions
              songId={song.id}
              title={song.title}
              favourite={song.favourite}
              mediaUrl={song.mediaUrl}
              className="flex-wrap sm:justify-end"
            />
          </div>
        </div>

        <dl className="no-print grid grid-cols-2 gap-px border-t border-border bg-border sm:grid-cols-4">
          {settings.map(({ label, control }) => (
            <div key={label} className="flex flex-col items-center justify-center gap-2 bg-secondary/40 px-3 py-3">
              <dt className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">{label}</dt>
              <dd className="flex items-center">{control}</dd>
            </div>
          ))}
        </dl>
      </div>
    </header>
  );
}
