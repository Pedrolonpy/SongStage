'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, CheckCircle2, Users } from 'lucide-react';
import { acceptTeamInviteAction } from '@/app/workspace-actions';

const INSTRUMENT_SUGGESTIONS = [
  'Dirección de Culto',
  'Guitarra acústica',
  'Guitarra eléctrica',
  'Bajo',
  'Teclado / Piano',
  'Batería / Cajón',
  'Voz Masculina',
  'Voz Femenina',
  'Mezcla en vivo',
  'Letras / Multimedia',
];

export function InviteAcceptForm({ token, teamName }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [instrument, setInstrument] = useState('');
  const [error, setError] = useState(null);
  const [joined, setJoined] = useState(false);
  const [pending, startTransition] = useTransition();

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await acceptTeamInviteAction(token, { name, email, instrument });
      if (res?.error) {
        setError(res.error);
        return;
      }
      setJoined(true);
      setTimeout(() => {
        router.push('/inicio');
        router.refresh();
      }, 900);
    });
  };

  if (joined) {
    return (
      <div className="space-y-3 py-6 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="size-6" />
        </span>
        <h2 className="text-lg font-semibold text-foreground">¡Bienvenido a {teamName}!</h2>
        <p className="text-xs text-muted-foreground">Redirigiendo al panel de SongStage…</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="block space-y-1">
        <span className="text-xs font-medium text-foreground">
          Nombre completo <span className="text-destructive">*</span>
        </span>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ej. Lucas Fernández"
          autoFocus
          className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-[#0066FF] dark:border-zinc-800 dark:bg-zinc-900"
        />
      </label>

      <label className="block space-y-1">
        <span className="text-xs font-medium text-foreground">Correo electrónico (opcional)</span>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="ejemplo@iglesia.org"
          className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-[#0066FF] dark:border-zinc-800 dark:bg-zinc-900"
        />
      </label>

      <div className="space-y-1.5">
        <label className="block space-y-1">
          <span className="text-xs font-medium text-foreground">Instrumento o rol principal</span>
          <input
            type="text"
            value={instrument}
            onChange={(e) => setInstrument(e.target.value)}
            placeholder="Ej. Guitarra acústica, Voz, Multimedia…"
            className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-[#0066FF] dark:border-zinc-800 dark:bg-zinc-900"
          />
        </label>
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {INSTRUMENT_SUGGESTIONS.slice(0, 6).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setInstrument(item)}
              className="cursor-pointer rounded-full bg-[#F3F4F6] px-2.5 py-1 text-[10.5px] font-medium text-muted-foreground transition-colors hover:bg-[#EBF3FF] hover:text-[#0066FF] dark:bg-zinc-800"
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}

      <button
        type="submit"
        disabled={pending || !name.trim()}
        className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#0066FF] px-4 text-xs font-medium text-white transition-all hover:bg-[#0055D6] active:scale-[0.98] disabled:opacity-50 select-none"
      >
        <Users className="size-4" />
        {pending ? 'Uniéndote…' : `Unirme a ${teamName}`}
        <ArrowRight className="size-3.5" />
      </button>
    </form>
  );
}
