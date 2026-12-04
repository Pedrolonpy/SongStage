'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CalendarDays,
  Check,
  Copy,
  Home,
  ListMusic,
  MessageCircle,
  Music,
  ScrollText,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import { useI18n } from '@/components/i18n-provider';
import { LANGUAGES } from '@/lib/i18n';
import { completeOnboardingAction, createTeamInviteAction } from '@/app/workspace-actions';
import { cn } from '@/lib/utils';

const TUTORIAL_SLIDES = [
  {
    id: 'songs',
    icon: ListMusic,
    badge: 'Cancionero y Acordes',
    title: 'Todas tus canciones y cifrados en un solo lugar',
    description:
      'Guarda tus canciones, transpón tonalidades en un clic, organiza carpetas y exporta cifrados nítidos a PDF.',
    accent: 'bg-[#EBF3FF] text-[#0066FF] dark:bg-[#1f3245] dark:text-[#4db0ff]',
  },
  {
    id: 'guides',
    icon: ScrollText,
    badge: 'Guía de Dirección de Culto',
    title: 'Arma el orden del culto y genera el PDF A4',
    description:
      'Combina apertura, versículos, reflexiones con texto enriquecido, alabanzas y avisos en un PDF listo para imprimir o leer.',
    accent: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  },
  {
    id: 'events',
    icon: CalendarDays,
    badge: 'Eventos y Equipo',
    title: 'Programa cultos, roles, ensayos y recordatorios',
    description:
      'Crea eventos con setlist, asigna músicos, voces y multimedia por categoría, coordina ensayos y mantén al equipo alineado.',
    accent: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  },
  {
    id: 'stats',
    icon: BarChart3,
    badge: 'Estadísticas',
    title: 'Controla qué canciones se cantan cada mes',
    description:
      'Visualiza la frecuencia de cada canción, evita repetir repertorio y revisa la participación del equipo con exportación CSV.',
    accent: 'bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300',
  },
];

const INITIAL_ROLES = ['Dirección', 'Banda', 'Voces', 'Multimedia'];

export function OnboardingWizard({ defaultTeamName = '' }) {
  const router = useRouter();
  const { language, setLanguage } = useI18n();

  // stage: 'tutorial' | 'setup' | 'next-steps'
  const [stage, setStage] = useState('tutorial');
  const [slideIdx, setSlideIdx] = useState(0);

  // Stage 2: Create Team / Church
  const [teamName, setTeamName] = useState(defaultTeamName || '');
  const [profileName, setProfileName] = useState('');
  const [selectedRoles, setSelectedRoles] = useState(() => new Set(INITIAL_ROLES));

  // Stage 3: Free Next Steps + optional invite link
  const [inviteToken, setInviteToken] = useState(null);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  const slide = TUTORIAL_SLIDES[slideIdx];
  const SlideIcon = slide.icon;

  const toggleRole = (role) => {
    setSelectedRoles((prev) => {
      const next = new Set(prev);
      if (next.has(role)) next.delete(role);
      else next.add(role);
      return next;
    });
  };

  const handleSaveTeam = () => {
    startTransition(async () => {
      await completeOnboardingAction({
        language,
        teamName: teamName.trim() || 'Equipo de Alabanza',
        churchName: teamName.trim() || 'Equipo de Alabanza',
        profileName: profileName.trim() || 'Director de Alabanza',
        initialRoles: [...selectedRoles],
      });
      const inv = await createTeamInviteAction({ role: 'member', expiresDays: 30 });
      if (inv?.token) setInviteToken(inv.token);
      setStage('next-steps');
    });
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const inviteUrl = inviteToken ? `${origin}/invite/${inviteToken}` : '';

  const handleCopy = async () => {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const whatsappUrl = inviteUrl
    ? `https://wa.me/?text=${encodeURIComponent(
        `¡Hola! Te invito a unirte a *${teamName || 'nuestro equipo'}* en SongStage:\n${inviteUrl}`,
      )}`
    : '#';

  const stageStepNum = stage === 'tutorial' ? 1 : stage === 'setup' ? 2 : 3;

  return (
    <div className="flex min-h-dvh items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#E6E8EC] bg-white shadow-xl dark:border-zinc-800 dark:bg-[#111214]">
        {/* Top Progress Header */}
        <div className="border-b border-[#E6E8EC] px-6 py-5 dark:border-zinc-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <img src="/logo-claro.svg" alt="SongStage" className="h-8 w-8 object-contain dark:hidden" />
              <img src="/logo-oscuro.svg" alt="SongStage" className="hidden h-8 w-8 object-contain dark:block" />
              <span className="text-base font-bold tracking-tight text-zinc-950 dark:text-white">SongStage</span>
            </div>
            <span className="rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums dark:bg-zinc-800">
              Paso {stageStepNum} de 3
            </span>
          </div>

          <div className="mt-4 flex gap-1.5">
            {[1, 2, 3].map((s) => (
              <span
                key={s}
                className={cn(
                  'h-1.5 flex-1 rounded-full transition-colors',
                  s <= stageStepNum ? 'bg-[#0066FF]' : 'bg-[#F0F1F4] dark:bg-zinc-800',
                )}
              />
            ))}
          </div>
        </div>

        <div className="p-6">
          {/* ═══ STAGE 1: INTERACTIVE 4-STEP TUTORIAL ═══ */}
          {stage === 'tutorial' ? (
            <div className="space-y-6">
              <div className="flex flex-col items-center py-3 text-center">
                <span className={cn('grid size-14 place-items-center rounded-2xl', slide.accent)}>
                  <SlideIcon className="size-7" />
                </span>
                <span className="mt-4 rounded-full bg-[#F3F4F6] px-3 py-1 text-[11px] font-semibold text-foreground dark:bg-zinc-800">
                  {slide.badge} · {slideIdx + 1}/{TUTORIAL_SLIDES.length}
                </span>
                <h1 className="mt-3 text-xl font-bold tracking-tight text-zinc-950 dark:text-white">
                  {slide.title}
                </h1>
                <p className="mt-2 max-w-md text-xs leading-relaxed text-muted-foreground">
                  {slide.description}
                </p>

                {/* Slide dots */}
                <div className="mt-5 flex items-center gap-1.5">
                  {TUTORIAL_SLIDES.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSlideIdx(idx)}
                      aria-label={s.badge}
                      className={cn(
                        'h-2 cursor-pointer rounded-full transition-all',
                        idx === slideIdx ? 'w-6 bg-[#0066FF]' : 'w-2 bg-zinc-300 dark:bg-zinc-700',
                      )}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStage('setup')}
                  className="h-9 cursor-pointer rounded-xl px-3 text-xs font-medium text-muted-foreground hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  Omitir tutorial
                </button>

                <div className="flex items-center gap-2">
                  {slideIdx > 0 ? (
                    <button
                      type="button"
                      onClick={() => setSlideIdx((i) => i - 1)}
                      className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-medium text-foreground hover:bg-[#EAECEF] dark:border-zinc-800 dark:bg-zinc-900"
                    >
                      <ArrowLeft className="size-3.5" />
                      Atrás
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => {
                      if (slideIdx < TUTORIAL_SLIDES.length - 1) setSlideIdx((i) => i + 1);
                      else setStage('setup');
                    }}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#0066FF] px-4 text-xs font-medium text-white transition-all hover:bg-[#0055D6] active:scale-[0.98] select-none"
                  >
                    {slideIdx < TUTORIAL_SLIDES.length - 1 ? 'Siguiente' : 'Configurar mi equipo'}
                    <ArrowRight className="size-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {/* ═══ STAGE 2: CREATE GROUP / CHURCH + LANGUAGE ═══ */}
          {stage === 'setup' ? (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-bold tracking-tight text-zinc-950 dark:text-white">
                  Crea tu grupo o iglesia
                </h1>
                <p className="mt-1 text-xs text-muted-foreground">
                  Personaliza tu espacio de trabajo y elige el idioma preferido.
                </p>
              </div>

              <div className="space-y-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-foreground">Nombre del equipo / iglesia</span>
                  <input
                    type="text"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    placeholder="Ej. Ministerio de Alabanza"
                    autoFocus
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-[#0066FF] dark:border-zinc-800 dark:bg-zinc-900"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-foreground">Tu nombre</span>
                  <input
                    type="text"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    placeholder="Ej. Tu nombre"
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-[#0066FF] dark:border-zinc-800 dark:bg-zinc-900"
                  />
                </label>

                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-foreground">Idioma preferido</span>
                  <div className="grid grid-cols-3 gap-2">
                    {LANGUAGES.map((l) => {
                      const active = language === l.code;
                      return (
                        <button
                          key={l.code}
                          type="button"
                          onClick={() => setLanguage(l.code, { persistServer: false })}
                          className={cn(
                            'flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-all select-none',
                            active
                              ? 'border-[#0066FF] bg-[#EBF3FF] text-[#0066FF] dark:bg-[#1f3245] dark:text-[#4db0ff]'
                              : 'border-[#E5E7EB] bg-white text-foreground hover:bg-[#F3F4F6] dark:border-zinc-800 dark:bg-zinc-900',
                          )}
                        >
                          <span>{l.flag}</span>
                          <span>{l.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-foreground">Categorías iniciales de roles</span>
                  <div className="flex flex-wrap gap-1.5">
                    {INITIAL_ROLES.map((r) => {
                      const active = selectedRoles.has(r);
                      return (
                        <button
                          key={r}
                          type="button"
                          onClick={() => toggleRole(r)}
                          className={cn(
                            'inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-colors select-none',
                            active
                              ? 'border-[#0066FF] bg-[#EBF3FF] text-[#0066FF] dark:bg-[#1f3245] dark:text-[#4db0ff]'
                              : 'border-[#E5E7EB] bg-white text-muted-foreground dark:border-zinc-800 dark:bg-zinc-900',
                          )}
                        >
                          {active ? <Check className="size-3" /> : null}
                          {r}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStage('tutorial')}
                  className="h-9 cursor-pointer rounded-xl px-3 text-xs font-medium text-muted-foreground hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  Ver tutorial
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={handleSaveTeam}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-[#0066FF] px-5 text-xs font-medium text-white transition-all hover:bg-[#0055D6] active:scale-[0.98] disabled:opacity-50 select-none"
                >
                  {pending ? 'Guardando…' : 'Continuar'}
                  <ArrowRight className="size-4" />
                </button>
              </div>
            </div>
          ) : null}

          {/* ═══ STAGE 3: FREE NEXT STEPS (USER CHOICE) ═══ */}
          {stage === 'next-steps' ? (
            <div className="space-y-5">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <Sparkles className="size-3.5" />
                  ¡Tu espacio está listo!
                </div>
                <h1 className="mt-2.5 text-xl font-bold tracking-tight text-zinc-950 dark:text-white">
                  ¿Por dónde quieres empezar?
                </h1>
                <p className="mt-1 text-xs text-muted-foreground">
                  Elige cualquier opción o entra directamente al panel principal.
                </p>
              </div>

              {/* 3 Optional Action Cards */}
              <div className="grid gap-2.5 sm:grid-cols-3">
                <Link
                  href="/settings?tab=team"
                  className="group flex flex-col rounded-2xl border border-[#E6E8EC] bg-[#F5F6F8]/60 p-4 transition-all hover:border-[#0066FF]/50 hover:bg-[#EBF3FF]/40 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <span className="grid size-9 place-items-center rounded-xl bg-white text-[#0066FF] shadow-2xs dark:bg-zinc-800">
                    <UserPlus className="size-4" />
                  </span>
                  <p className="mt-3 text-xs font-semibold text-foreground">Agregar / invitar personas</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">Suma músicos y líderes</p>
                </Link>

                <Link
                  href="/songs/new"
                  className="group flex flex-col rounded-2xl border border-[#E6E8EC] bg-[#F5F6F8]/60 p-4 transition-all hover:border-[#0066FF]/50 hover:bg-[#EBF3FF]/40 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <span className="grid size-9 place-items-center rounded-xl bg-white text-[#0066FF] shadow-2xs dark:bg-zinc-800">
                    <Music className="size-4" />
                  </span>
                  <p className="mt-3 text-xs font-semibold text-foreground">Agregar canciones</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">Crea o importa cifrados</p>
                </Link>

                <button
                  type="button"
                  onClick={() => router.push('/inicio')}
                  className="group flex cursor-pointer flex-col rounded-2xl border border-[#0066FF]/35 bg-[#EBF3FF]/50 p-4 text-left transition-all hover:bg-[#EBF3FF] dark:border-[#0066FF]/40 dark:bg-[#1f3245]/60"
                >
                  <span className="grid size-9 place-items-center rounded-xl bg-[#0066FF] text-white">
                    <Home className="size-4" />
                  </span>
                  <p className="mt-3 text-xs font-semibold text-foreground">Ir al Inicio</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">Entrar directo al panel</p>
                </button>
              </div>

              {/* Instant Invite Link */}
              {inviteUrl ? (
                <div className="space-y-2 rounded-2xl border border-[#E6E8EC] bg-[#F5F6F8]/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                    <Users className="size-3.5 text-[#0066FF]" />
                    <span>Enlace rápido de invitación para tu equipo</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={inviteUrl}
                      className="h-8 min-w-0 flex-1 rounded-xl border border-[#E5E7EB] bg-white px-2.5 font-mono text-[11px] text-foreground outline-none dark:border-zinc-800 dark:bg-zinc-950"
                    />
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl bg-[#0066FF] px-3 text-[11px] font-medium text-white hover:bg-[#0055D6] select-none"
                    >
                      {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
                      {copied ? 'Copiado' : 'Copiar'}
                    </button>
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
                    >
                      <MessageCircle className="size-3" />
                      WhatsApp
                    </a>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
