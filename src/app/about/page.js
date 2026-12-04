import Link from 'next/link';
import { ArrowLeft, Code2, ExternalLink, HeartHandshake, Wrench } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const metadata = {
  title: 'Acerca de SongStage',
};

export default function AboutPage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-10 sm:px-6">
      <div className="mb-4">
        <Button asChild variant="ghost" size="sm" className="h-9 gap-1.5 rounded-xl text-xs text-muted-foreground">
          <Link href="/inicio">
            <ArrowLeft className="size-3.5" />
            Volver al inicio
          </Link>
        </Button>
      </div>

      <section className="space-y-6 rounded-2xl border border-black/[0.04] bg-white p-6 shadow-xs dark:border-border dark:bg-card sm:p-8">
        {/* Brand header */}
        <div className="flex items-center gap-4">
          <div className="shrink-0">
            <img src="/logo-claro.svg" alt="SongStage" className="h-10 w-10 object-contain dark:hidden" />
            <img src="/logo-oscuro.svg" alt="SongStage" className="hidden h-10 w-10 object-contain dark:block" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">SongStage</h1>
              <span className="rounded-full bg-primary/12 px-2.5 py-0.5 text-xs font-semibold text-primary tabular-nums">
                v1.0.0
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              Cancionero y planificación de alabanza de código abierto
            </p>
          </div>
        </div>

        <div className="h-px bg-border" />

        {/* Mission */}
        <div className="space-y-3 text-sm leading-relaxed text-foreground/90">
          <p className="flex items-start gap-2.5">
            <HeartHandshake className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>
              <strong>SongStage</strong> es un proyecto <strong>open source y completamente gratuito</strong> creado
              para que cualquier iglesia o ministerio de música pueda gestionar su cancionero, letras, acordes,
              transposición en vivo, exportación a PDF y planificación de alabanza sin suscripciones ni barreras.
            </span>
          </p>

          <p className="flex items-start gap-2.5 text-muted-foreground">
            <Wrench className="mt-0.5 size-4 shrink-0 text-amber-500" />
            <span>
              <strong>En desarrollo activo:</strong> este proyecto evoluciona constantemente y puede contener errores o
              detalles por pulir. Tus reportes, sugerencias y mejoras son siempre bienvenidos.
            </span>
          </p>
        </div>

        {/* GitHub CTA */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-black/[0.05] bg-[#F4F4F6] p-4 dark:border-border dark:bg-background/60">
          <div className="flex items-center gap-2.5">
            <Code2 className="size-4 text-primary" />
            <div className="text-xs">
              <p className="font-semibold text-foreground">Código fuente en GitHub (Licencia MIT)</p>
              <p className="text-muted-foreground">Reporta errores, propone ideas o contribuye al proyecto.</p>
            </div>
          </div>

          <Button asChild size="sm" className="h-9 gap-1.5 rounded-xl px-4 text-xs font-semibold">
            <a href="https://github.com/tu-usuario/songstage" target="_blank" rel="noopener noreferrer">
              Ver en GitHub
              <ExternalLink className="size-3.5" />
            </a>
          </Button>
        </div>
      </section>
    </div>
  );
}
