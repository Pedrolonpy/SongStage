import { Guitar, Lightbulb, Lock, Metronome, MoveVertical, Music2 } from 'lucide-react';
import { LandingDemo } from '@/components/landing-demo';
import { Page } from '@/components/page';
import { SiteFooter } from '@/components/site-footer';
import { SignInDialog } from '@/components/signin-dialog';
import { siteConfig } from '@/components/config';

const FEATURES = [
  { icon: Music2, title: 'Transpón en un toque', body: 'Todos los acordes cambian al instante y cada canción recuerda su tonalidad.' },
  { icon: Guitar, title: 'Cada acorde dibujado', body: 'Toca un acorde para ver sus posiciones, fija la que prefieras o dibuja la tuya.' },
  { icon: MoveVertical, title: 'Desplazamiento sin manos', body: 'La pantalla avanza a tu ritmo mientras tienes ambas manos en la guitarra.' },
  { icon: Metronome, title: 'Metrónomo con estilo', body: 'Un toque para arrancar. Desde un pulso simple hasta bossa nova o swing.' },
  { icon: Lightbulb, title: 'Pantalla siempre activa', body: 'Practica un pasaje sin que el teléfono o la tablet se apaguen.' },
  { icon: Lock, title: 'Tuyo, en tu servidor', body: 'Todo guardado en local. Inicia sesión con un código, sin contraseñas.' },
];

/**
 * What a signed-out visitor sees at `/`: what SongStage is, a sign-in button that opens the form
 * over the page, and a sheet you can transpose. Public — nothing here reads the database.
 */
export function Landing({ linkFailed = false }) {
  return (
    // At least a screen tall, so the footer sits at the bottom of the window however little
    // there is above it; on a tall screen the gap goes above the footer, not below it.
    <div className="flex flex-1 flex-col">
    <Page className="flex-1 space-y-14 pt-8 sm:space-y-20 sm:pt-14">
      {/* One column at every width: the pitch and the way in first, then the sheet to try. */}
      <section className="space-y-10">
        <div className="space-y-6">
          <h1 className="text-[2.5rem] leading-[1.05] font-bold tracking-tight text-balance sm:text-5xl">
            Tus acordes, listos para tocar.
          </h1>

          <p className="max-w-prose text-lg text-pretty text-muted-foreground">
            {siteConfig.name} reúne tus canciones en un solo lugar: transpón cualquier cifrado, consulta cómo se toca
            cada acorde y deja que la página avance mientras tocas.
          </p>

          <SignInDialog linkFailed={linkFailed} />
        </div>

        <LandingDemo />
      </section>

      <section className="space-y-6">
        <h2 className="text-xl font-semibold tracking-tight">Pensado para el atril</h2>
        <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-brand">
                <Icon className="size-5" />
              </span>
              <span>
                <span className="block font-semibold">{title}</span>
                <span className="block text-sm text-pretty text-muted-foreground">{body}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

    </Page>

    <SiteFooter />
    </div>
  );
}
