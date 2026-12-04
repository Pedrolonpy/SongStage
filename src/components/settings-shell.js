'use client';

import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import {
  BarChart3,
  Bell,
  CalendarCog,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Ellipsis,
  Globe,
  HardDrive,
  HelpCircle,
  Layers,
  Link2,
  Mic2,
  Moon,
  Palette,
  PanelLeft,
  PencilLine,
  Plus,
  QrCode,
  RotateCcw,
  Save,
  Sparkles,
  Tag,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useI18n } from '@/components/i18n-provider';
import { InviteMembersModal } from '@/components/invite-members-modal';
import { QrAccessModal } from '@/components/qr-access-modal';
import { LANGUAGES } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { ResponsiveDialog } from '@/components/ui/responsive-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  addGroupPositionAction,
  createEventTemplateAction,
  createGroupTemplateAction,
  createTeamMemberAction,
  deleteEventTemplateAction,
  deleteGroupPositionAction,
  deleteGroupTemplateAction,
  deleteTagAction,
  deleteTeamMemberAction,
  renameGroupTemplateAction,
  renameTagAction,
  updateEventTemplateAction,
  updateGlobalAppearanceAction,
  updateTeamMemberAction,
  updateTeamNameAction,
} from '@/app/settings/actions';
import { ColorSwatchPicker } from '@/components/color-swatch-picker';
import {
  DEFAULT_GLOBAL_APPEARANCE,
  FONT_FAMILIES,
  PDF_CHORD_PRESETS,
  PDF_LYRIC_PRESETS,
  SCREEN_CHORD_PRESETS,
  SCREEN_LYRIC_PRESETS,
  fontCssFor,
} from '@/lib/appearance';
import { cn } from '@/lib/utils';

const TABS = [
  { id: 'team', labelKey: 'settings.team', icon: Users },
  { id: 'language', labelKey: 'settings.language', icon: Globe },
  { id: 'appearance', labelKey: 'settings.appearance', icon: Palette },
  { id: 'groups', labelKey: 'settings.groups', icon: Layers },
  { id: 'event-templates', labelKey: 'settings.templates', icon: CalendarCog },
  { id: 'tags', labelKey: 'settings.tags', icon: Tag },
  { id: 'artists', labelKey: 'settings.artists', icon: Mic2 },
];

function initialsOf(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function SettingsShell({
  initialTab = 'team',
  team,
  members,
  groups,
  eventTemplates,
  tags,
  artists,
  storage,
  invites = [],
}) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const { language, setLanguage, t } = useI18n();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [mobileMenuMode, setMobileMenuMode] = useState(true);
  const [notificationsOn, setNotificationsOn] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  const [tab, setTab] = useState(TABS.some((t) => t.id === initialTab) ? initialTab : 'team');
  const [pending, startTransition] = useTransition();

  // Team details state
  const [teamName, setTeamName] = useState(team.name);
  const [teamSaved, setTeamSaved] = useState(false);

  // Global appearance state (Screen & PDF)
  const [appearance, setAppearance] = useState(() => ({
    ...DEFAULT_GLOBAL_APPEARANCE,
    ...(team.appearance ?? {}),
  }));
  const [appearanceSaved, setAppearanceSaved] = useState(false);

  // Member modal state
  const [memberDialog, setMemberDialog] = useState({ open: false, member: null });
  const [memberForm, setMemberForm] = useState({ name: '', email: '', role: 'Miembro' });

  // Group templates state
  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [renameGroupDialog, setRenameGroupDialog] = useState({ open: false, group: null, name: '' });
  const [inlinePosGroupId, setInlinePosGroupId] = useState(null);
  const [inlinePosName, setInlinePosName] = useState('');

  // Event templates state
  const [newTplOpen, setNewTplOpen] = useState(false);
  const [newTplName, setNewTplName] = useState('');
  const [editTpl, setEditTpl] = useState(null);
  const [newProgramItem, setNewProgramItem] = useState('');

  // Tags state
  const [editingTagId, setEditingTagId] = useState(null);
  const [editingTagName, setEditingTagName] = useState('');

  const saveTeamName = (event) => {
    event.preventDefault();
    setTeamSaved(false);
    startTransition(async () => {
      const res = await updateTeamNameAction(teamName);
      if (!res?.error) {
        setTeamSaved(true);
        router.refresh();
      }
    });
  };

  const saveGlobalAppearance = (nextValues = appearance) => {
    setAppearanceSaved(false);
    startTransition(async () => {
      const res = await updateGlobalAppearanceAction(nextValues);
      if (res?.ok) {
        setAppearance(res.appearance);
        setAppearanceSaved(true);
        router.refresh();
      }
    });
  };

  const openAddMember = () => {
    setMemberForm({ name: '', email: '', role: 'Miembro' });
    setMemberDialog({ open: true, member: null });
  };

  const openEditMember = (member) => {
    setMemberForm({ name: member.name, email: member.email ?? '', role: member.role });
    setMemberDialog({ open: true, member });
  };

  const submitMember = (event) => {
    event.preventDefault();
    startTransition(async () => {
      if (memberDialog.member) {
        await updateTeamMemberAction(memberDialog.member.id, memberForm);
      } else {
        await createTeamMemberAction(memberForm);
      }
      setMemberDialog({ open: false, member: null });
      router.refresh();
    });
  };

  const removeMember = (id) => {
    startTransition(async () => {
      await deleteTeamMemberAction(id);
      router.refresh();
    });
  };

  const submitNewGroup = (event) => {
    event.preventDefault();
    if (!newGroupName.trim()) return;
    startTransition(async () => {
      await createGroupTemplateAction(newGroupName);
      setNewGroupName('');
      setNewGroupOpen(false);
      router.refresh();
    });
  };

  const submitRenameGroup = (event) => {
    event.preventDefault();
    if (!renameGroupDialog.group || !renameGroupDialog.name.trim()) return;
    startTransition(async () => {
      await renameGroupTemplateAction(renameGroupDialog.group.id, renameGroupDialog.name);
      setRenameGroupDialog({ open: false, group: null, name: '' });
      router.refresh();
    });
  };

  const removeGroup = (id) => {
    startTransition(async () => {
      await deleteGroupTemplateAction(id);
      router.refresh();
    });
  };

  const submitInlinePosition = (groupId) => {
    const clean = inlinePosName.trim();
    if (!clean) return;
    setInlinePosName('');
    startTransition(async () => {
      await addGroupPositionAction(groupId, clean);
      router.refresh();
    });
  };

  const removePosition = (positionId) => {
    startTransition(async () => {
      await deleteGroupPositionAction(positionId);
      router.refresh();
    });
  };

  const submitNewTemplate = (event) => {
    event.preventDefault();
    if (!newTplName.trim()) return;
    startTransition(async () => {
      await createEventTemplateAction(newTplName);
      setNewTplName('');
      setNewTplOpen(false);
      router.refresh();
    });
  };

  const saveTemplateConfig = () => {
    if (!editTpl) return;
    startTransition(async () => {
      await updateEventTemplateAction(editTpl.id, { name: editTpl.name, config: editTpl.config });
      setEditTpl(null);
      router.refresh();
    });
  };

  const removeTemplate = (id) => {
    startTransition(async () => {
      await deleteEventTemplateAction(id);
      router.refresh();
    });
  };

  const saveTagRename = (id) => {
    if (!editingTagName.trim()) return;
    startTransition(async () => {
      await renameTagAction(id, editingTagName);
      setEditingTagId(null);
      router.refresh();
    });
  };

  const removeTag = (id) => {
    startTransition(async () => {
      await deleteTagAction(id);
      router.refresh();
    });
  };

  const activeTabObj = TABS.find((item) => item.id === tab) ?? TABS[0];
  const activeTabLabel = t(activeTabObj.labelKey);
  const ownerProfile = members?.[0] ?? { name: 'Director de Alabanza', role: 'Propietario' };
  const currentLangObj = LANGUAGES.find((l) => l.code === language) ?? LANGUAGES[0];
  const isDark = mounted ? resolvedTheme === 'dark' : false;

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden bg-[#F5F6F8] dark:bg-[#18191C] md:bg-white md:dark:bg-[#111214]">
      {/* Layer 1: Secondary Collapsible White Sidebar (224px, NO border-r, Desktop lg+) */}
      {sidebarOpen ? (
        <aside className="hidden w-[224px] shrink-0 flex-col overflow-y-auto bg-white p-3 dark:bg-[#111214] lg:flex">
          <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-[#E6E8EC] bg-white px-3 py-2.5 dark:border-zinc-800 dark:bg-[#18191C]">
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#0066FF] text-xs font-bold text-white">
              {initialsOf(team.name)}
            </span>
            <span className="min-w-0 flex-1 truncate text-sm font-semibold">{team.name}</span>
          </div>

          <div className="space-y-1">
            <p className="px-2.5 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              {t('settings.title')}
            </p>
            {TABS.map(({ id, labelKey, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={cn(
                    'flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors select-none',
                    active
                      ? 'bg-[#EBF3FF] text-[#0066FF] dark:bg-[#1f3245] dark:text-[#4db0ff]'
                      : 'text-muted-foreground hover:bg-zinc-100 hover:text-foreground dark:hover:bg-zinc-800/70',
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="truncate">{t(labelKey)}</span>
                </button>
              );
            })}
          </div>
        </aside>
      ) : null}

      {/* Layer 2: Rounded Gray Main Canvas */}
      <div
        className={cn(
          'flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#F5F6F8] dark:bg-[#18191C] md:m-2.5 md:rounded-[22px]',
          sidebarOpen && 'lg:ml-0',
        )}
      >
        {/* Desktop Breadcrumb Bar */}
        <div className="hidden h-12 shrink-0 items-center gap-2 border-b border-black/[0.04] px-5 dark:border-white/[0.06] md:flex">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            title={sidebarOpen ? 'Ocultar panel lateral' : 'Mostrar panel lateral'}
            aria-label={sidebarOpen ? 'Ocultar panel lateral' : 'Mostrar panel lateral'}
            className="hidden size-8 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-black/[0.05] hover:text-foreground lg:grid dark:hover:bg-white/[0.06]"
          >
            <PanelLeft className="size-4" />
          </button>
          <span className="text-xs text-muted-foreground">Configuración</span>
          <span className="text-xs text-muted-foreground/60">›</span>
          <span className="text-xs font-medium text-foreground">{activeTabLabel}</span>
        </div>

        {/* ═══ MOBILE iOS-STYLE AJUSTES MENU (< md) ═══ */}
        {mobileMenuMode ? (
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 pt-5 pb-24 md:hidden">
            <h1 className="text-3xl font-bold tracking-tight text-zinc-950 dark:text-white">Ajustes</h1>

            {/* Profile Card */}
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] ring-1 ring-black/[0.03] dark:bg-[#111214] dark:ring-zinc-800">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-13 shrink-0 place-items-center rounded-full bg-[#12222A] text-base font-bold text-white dark:bg-[#0066FF]">
                  {initialsOf(ownerProfile.name)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-base font-bold text-zinc-950 dark:text-white">{ownerProfile.name}</p>
                  <span className="mt-0.5 inline-block rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-[10.5px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                    {ownerProfile.role || 'Propietario'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTab('team');
                  setMobileMenuMode(false);
                }}
                className="shrink-0 cursor-pointer rounded-full border border-[#E5E7EB] bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-800 shadow-2xs dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
              >
                Editar perfil
              </button>
            </div>

            {/* Section: Equipos */}
            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Equipos</span>
                <button
                  type="button"
                  onClick={() => {
                    setTab('team');
                    setMobileMenuMode(false);
                  }}
                  className="inline-flex cursor-pointer items-center gap-0.5 text-xs font-medium text-[#0066FF]"
                >
                  Cambiar
                  <ChevronDown className="size-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTab('team');
                  setMobileMenuMode(false);
                }}
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl bg-white p-4 text-left shadow-[0_1px_2px_rgba(0,0,0,0.03)] ring-1 ring-black/[0.03] dark:bg-[#111214] dark:ring-zinc-800"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-zinc-950 dark:text-white">{team.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {members.length} {members.length === 1 ? 'miembro' : 'miembros'}
                  </p>
                </div>
                <div className="flex shrink-0 items-center -space-x-1.5">
                  {members.slice(0, 4).map((m) => (
                    <span
                      key={m.id}
                      className="grid size-7 place-items-center rounded-full border-2 border-white bg-[#EBF3FF] text-[10px] font-bold text-[#0066FF] dark:border-[#111214] dark:bg-[#1f3245] dark:text-[#4db0ff]"
                    >
                      {initialsOf(m.name)}
                    </span>
                  ))}
                </div>
              </button>
            </div>

            {/* Grouped Card: Personal */}
            <div className="space-y-2">
              <p className="px-1 text-xs font-semibold tracking-wider text-muted-foreground uppercase">Personal</p>
              <div className="divide-y divide-[#F0F1F4] overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] ring-1 ring-black/[0.03] dark:divide-zinc-800 dark:bg-[#111214] dark:ring-zinc-800">
                <button
                  type="button"
                  onClick={() => {
                    setTab('language');
                    setMobileMenuMode(false);
                  }}
                  className="flex w-full cursor-pointer items-center justify-between px-4 py-3.5 text-left"
                >
                  <span className="inline-flex items-center gap-3 text-sm font-medium text-foreground">
                    <Globe className="size-4 text-[#0066FF]" />
                    Idioma y región
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    {currentLangObj.label}
                    <ChevronRight className="size-4" />
                  </span>
                </button>

                <div className="flex items-center justify-between px-4 py-3.5">
                  <span className="inline-flex items-center gap-3 text-sm font-medium text-foreground">
                    <Moon className="size-4 text-zinc-500" />
                    Modo oscuro
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isDark}
                    onClick={() => setTheme(isDark ? 'light' : 'dark')}
                    className={cn(
                      'relative inline-flex h-6 w-11 cursor-pointer items-center rounded-full transition-colors',
                      isDark ? 'bg-[#0066FF]' : 'bg-zinc-300 dark:bg-zinc-700',
                    )}
                  >
                    <span
                      className={cn(
                        'inline-block size-5 rounded-full bg-white shadow-xs transition-transform',
                        isDark ? 'translate-x-5.5' : 'translate-x-0.5',
                      )}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between px-4 py-3.5">
                  <span className="inline-flex items-center gap-3 text-sm font-medium text-foreground">
                    <Bell className="size-4 text-zinc-500" />
                    Notificaciones
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={notificationsOn}
                    onClick={() => setNotificationsOn((v) => !v)}
                    className={cn(
                      'relative inline-flex h-6 w-11 cursor-pointer items-center rounded-full transition-colors',
                      notificationsOn ? 'bg-[#0066FF]' : 'bg-zinc-300 dark:bg-zinc-700',
                    )}
                  >
                    <span
                      className={cn(
                        'inline-block size-5 rounded-full bg-white shadow-xs transition-transform',
                        notificationsOn ? 'translate-x-5.5' : 'translate-x-0.5',
                      )}
                    />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setQrModalOpen(true)}
                  className="flex w-full cursor-pointer items-center justify-between px-4 py-3.5 text-left"
                >
                  <span className="inline-flex items-center gap-3 text-sm font-medium text-foreground">
                    <QrCode className="size-4 text-[#0066FF]" />
                    Abrir en otro dispositivo (QR)
                  </span>
                  <ChevronRight className="size-4 text-muted-foreground" />
                </button>
              </div>
            </div>

            {/* Grouped Card: General */}
            <div className="space-y-2">
              <p className="px-1 text-xs font-semibold tracking-wider text-muted-foreground uppercase">General</p>
              <div className="divide-y divide-[#F0F1F4] overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] ring-1 ring-black/[0.03] dark:divide-zinc-800 dark:bg-[#111214] dark:ring-zinc-800">
                <Link href="/stats" className="flex items-center justify-between px-4 py-3.5">
                  <span className="inline-flex items-center gap-3 text-sm font-medium text-foreground">
                    <BarChart3 className="size-4 text-[#0066FF]" />
                    Estadísticas
                  </span>
                  <ChevronRight className="size-4 text-muted-foreground" />
                </Link>

                <Link href="/onboarding" className="flex items-center justify-between px-4 py-3.5">
                  <span className="inline-flex items-center gap-3 text-sm font-medium text-foreground">
                    <Sparkles className="size-4 text-amber-500" />
                    Tutorial de bienvenida
                  </span>
                  <ChevronRight className="size-4 text-muted-foreground" />
                </Link>

                <Link href="/about" className="flex items-center justify-between px-4 py-3.5">
                  <span className="inline-flex items-center gap-3 text-sm font-medium text-foreground">
                    <HelpCircle className="size-4 text-zinc-500" />
                    Acerca de SongStage
                  </span>
                  <ChevronRight className="size-4 text-muted-foreground" />
                </Link>
              </div>
            </div>

            <p className="pt-1 text-center text-[11px] text-muted-foreground">SongStage v1.0.0</p>
          </div>
        ) : (
          <div className="flex h-12 shrink-0 items-center gap-2 border-b border-black/[0.04] px-4 dark:border-white/[0.06] md:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuMode(true)}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#0066FF]"
            >
              <ChevronLeft className="size-4" />
              Ajustes
            </button>
            <span className="text-xs text-muted-foreground">/</span>
            <span className="truncate text-xs font-medium text-foreground">{activeTabLabel}</span>
          </div>
        )}

        <div
          data-app-scroll
          className={cn(
            'min-h-0 min-w-0 flex-1 space-y-6 overflow-y-auto px-4 pt-5 pb-24 md:block md:px-6 md:pb-6',
            mobileMenuMode ? 'hidden' : 'block',
          )}
        >
        {/* TAB: IDIOMA Y REGIÓN */}
        {tab === 'language' ? (
          <div className="max-w-3xl space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">{t('settings.languageTitle')}</h1>
              <p className="text-xs text-muted-foreground">{t('settings.languageDesc')}</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {LANGUAGES.map((l) => {
                const active = language === l.code;
                return (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => setLanguage(l.code)}
                    className={cn(
                      'flex cursor-pointer flex-col items-start rounded-2xl border p-4 text-left transition-all select-none',
                      active
                        ? 'border-[#0066FF] bg-[#EBF3FF]/60 ring-2 ring-[#0066FF]/20 dark:bg-[#1f3245]/60'
                        : 'border-[#E6E8EC] bg-white hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#111214]',
                    )}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="text-2xl">{l.flag}</span>
                      {active ? (
                        <span className="grid size-5 place-items-center rounded-full bg-[#0066FF] text-white">
                          <Check className="size-3" />
                        </span>
                      ) : null}
                    </div>
                    <span className="mt-3 text-sm font-semibold text-foreground">{l.label}</span>
                    <span className="text-[11px] text-muted-foreground">
                      {l.region} · {l.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6E8EC] bg-white p-4 dark:border-zinc-800 dark:bg-[#111214]">
              <div className="flex items-center gap-3">
                <span className="grid size-9 place-items-center rounded-xl bg-[#EBF3FF] text-[#0066FF] dark:bg-[#1f3245] dark:text-[#4db0ff]">
                  <Sparkles className="size-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-foreground">Asistente de configuración inicial</p>
                  <p className="text-[11px] text-muted-foreground">
                    Vuelve a abrir el Onboarding para ajustar el idioma, nombre de equipo o compartir un enlace.
                  </p>
                </div>
              </div>
              <Link
                href="/onboarding"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-[#F3F4F6] px-3.5 text-xs font-medium text-[#1F2937] transition-colors hover:bg-[#EAECEF] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
              >
                {t('settings.onboardingCta')}
              </Link>
            </div>
          </div>
        ) : null}

        {/* TAB 1: DETALLES DEL EQUIPO */}
        {tab === 'team' ? (
          <div className="max-w-3xl space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">Detalles del equipo</h1>
              <p className="text-sm text-muted-foreground">
                Administra el nombre de tu ministerio o banda, sus miembros y el almacenamiento local.
              </p>
            </div>

            {/* Team name */}
            <form onSubmit={saveTeamName} className="space-y-3 rounded-2xl border border-border bg-card p-5">
              <label htmlFor="team-name-input" className="block text-sm font-semibold">
                Nombre del equipo
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id="team-name-input"
                  value={teamName}
                  onChange={(event) => {
                    setTeamName(event.target.value);
                    setTeamSaved(false);
                  }}
                  className="h-11 min-w-60 flex-1 rounded-xl border border-input bg-background px-3.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <Button type="submit" className="h-11 gap-2 rounded-xl px-4" disabled={pending || !teamName.trim()}>
                  <Save className="size-4" />
                  Guardar
                </Button>
              </div>
              {teamSaved ? <p className="text-xs text-brand">Nombre del equipo actualizado.</p> : null}
            </form>

            {/* Team members */}
            <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold">Miembros del equipo ({members.length})</h2>
                  <p className="text-xs text-muted-foreground">
                    Personas disponibles para asignar a posiciones en tus eventos.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    className="h-9 cursor-pointer gap-1.5 rounded-xl bg-[#0066FF] px-3.5 text-xs font-medium text-white hover:bg-[#0055D6] active:scale-[0.98] select-none"
                    onClick={() => setInviteModalOpen(true)}
                  >
                    <Link2 className="size-3.5" />
                    {t('settings.inviteMembers')}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 cursor-pointer gap-1.5 rounded-xl px-3.5 text-xs font-medium select-none"
                    onClick={openAddMember}
                  >
                    <UserPlus className="size-3.5" />
                    Añadir miembro
                  </Button>
                </div>
              </div>

              <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-background/50">
                {members.map((member) => (
                  <li key={member.id} className="flex items-center gap-3 px-3.5 py-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/20 font-sans tabular-nums text-xs font-bold text-primary">
                      {initialsOf(member.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{member.name}</p>
                      {member.email ? (
                        <p className="truncate text-xs text-muted-foreground">{member.email}</p>
                      ) : null}
                    </div>
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-xs font-medium',
                        member.role === 'Propietario'
                          ? 'bg-brand/20 text-brand'
                          : 'bg-secondary text-muted-foreground',
                      )}
                    >
                      {member.role}
                    </span>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8 rounded-lg"
                        aria-label={`Editar ${member.name}`}
                        onClick={() => openEditMember(member)}
                      >
                        <PencilLine className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8 rounded-lg text-muted-foreground hover:text-destructive"
                        aria-label={`Eliminar ${member.name}`}
                        disabled={members.length <= 1}
                        onClick={() => removeMember(member.id)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            {/* Real Local Storage */}
            <section className="space-y-3 rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-xl bg-secondary text-brand">
                  <HardDrive className="size-4" />
                </span>
                <div>
                  <h2 className="text-base font-semibold">Almacenamiento local</h2>
                  <p className="text-xs text-muted-foreground">
                    Uso real en disco de tu base de datos SQLite y respaldos locales.
                  </p>
                </div>
              </div>

              <div className="grid gap-3 pt-1 sm:grid-cols-3">
                <div className="rounded-xl border border-border bg-background/60 p-3">
                  <p className="text-xs text-muted-foreground">Espacio utilizado</p>
                  <p className="mt-1 font-sans tabular-nums text-lg font-bold text-foreground">
                    {formatBytes(storage.totalBytes)}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-background/60 p-3">
                  <p className="text-xs text-muted-foreground">Archivos locales</p>
                  <p className="mt-1 font-sans tabular-nums text-lg font-bold text-foreground">{storage.fileCount}</p>
                </div>
                <div className="rounded-xl border border-border bg-background/60 p-3">
                  <p className="text-xs text-muted-foreground">Canciones en SQLite</p>
                  <p className="mt-1 font-sans tabular-nums text-lg font-bold text-foreground">{storage.songCount}</p>
                </div>
              </div>
            </section>
          </div>
        ) : null}

        {/* TAB 2: PLANTILLAS DE GRUPO */}
        {tab === 'groups' ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold tracking-tight">Plantillas de grupo</h1>
                <p className="text-sm text-muted-foreground">
                  Define los grupos y posiciones de tu equipo (Voces, Banda, Multimedia, etc.).
                </p>
              </div>
              <Button type="button" className="h-10 gap-1.5 rounded-xl px-4" onClick={() => setNewGroupOpen(true)}>
                <Plus className="size-4" />
                Nuevo grupo
              </Button>
            </div>

            {groups.length === 0 ? (
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card/40 px-6 py-14 text-center">
                <span className="grid size-12 place-items-center rounded-xl bg-secondary text-brand">
                  <Layers className="size-6" />
                </span>
                <div className="space-y-1">
                  <p className="font-semibold">Aún no hay grupos configurados</p>
                  <p className="text-sm text-muted-foreground">
                    Crea grupos como Voces, Banda o Multimedia y añade sus posiciones.
                  </p>
                </div>
                <Button type="button" className="h-10 gap-1.5 rounded-xl px-4" onClick={() => setNewGroupOpen(true)}>
                  <Plus className="size-4" />
                  Nuevo grupo
                </Button>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {groups.map((group) => {
                  const addingHere = inlinePosGroupId === group.id;
                  return (
                    <div
                      key={group.id}
                      className="flex flex-col rounded-2xl border border-border bg-card p-4"
                    >
                      <div className="mb-3 flex items-center gap-2">
                        <h2 className="min-w-0 flex-1 truncate text-base font-semibold">{group.name}</h2>
                        <span className="rounded-full bg-secondary px-2 py-0.5 font-sans tabular-nums text-xs text-muted-foreground">
                          {group.positions.length}
                        </span>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              type="button"
                              aria-label={`Opciones de ${group.name}`}
                              className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground"
                            >
                              <Ellipsis className="size-4" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44 rounded-xl">
                            <DropdownMenuItem
                              className="min-h-9 gap-2"
                              onSelect={() => setRenameGroupDialog({ open: true, group, name: group.name })}
                            >
                              <PencilLine className="size-3.5" />
                              Renombrar
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              variant="destructive"
                              className="min-h-9 gap-2"
                              onSelect={() => removeGroup(group.id)}
                            >
                              <Trash2 className="size-3.5" />
                              Eliminar grupo
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      {group.positions.length === 0 ? (
                        <p className="py-3 text-xs text-muted-foreground italic">Sin posiciones aún.</p>
                      ) : (
                        <ul className="mb-3 space-y-1">
                          {group.positions.map((pos) => (
                            <li
                              key={pos.id}
                              className="group flex items-center justify-between rounded-lg bg-background/60 px-3 py-2 text-sm"
                            >
                              <span className="truncate">{pos.name}</span>
                              <button
                                type="button"
                                aria-label={`Eliminar posición ${pos.name}`}
                                onClick={() => removePosition(pos.id)}
                                className="grid size-6 place-items-center rounded text-muted-foreground opacity-0 transition-opacity hover:bg-destructive/15 hover:text-destructive group-hover:opacity-100"
                              >
                                <X className="size-3.5" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}

                      <div className="mt-auto pt-1">
                        {addingHere ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              value={inlinePosName}
                              onChange={(event) => setInlinePosName(event.target.value)}
                              onKeyDown={(event) => {
                                if (event.key === 'Enter') {
                                  event.preventDefault();
                                  submitInlinePosition(group.id);
                                } else if (event.key === 'Escape') {
                                  setInlinePosGroupId(null);
                                  setInlinePosName('');
                                }
                              }}
                              placeholder="Nombre de posición + Enter"
                              autoFocus
                              className="h-9 min-w-0 flex-1 rounded-lg border border-primary bg-background px-2.5 text-sm outline-none"
                            />
                            <Button
                              type="button"
                              size="icon"
                              className="size-9 shrink-0 rounded-lg"
                              onClick={() => submitInlinePosition(group.id)}
                            >
                              <Check className="size-4" />
                            </Button>
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="size-9 shrink-0 rounded-lg"
                              onClick={() => {
                                setInlinePosGroupId(null);
                                setInlinePosName('');
                              }}
                            >
                              <X className="size-4" />
                            </Button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setInlinePosGroupId(group.id);
                              setInlinePosName('');
                            }}
                            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-border text-xs font-medium text-muted-foreground transition-colors hover:border-primary/60 hover:bg-accent hover:text-foreground"
                          >
                            <Plus className="size-3.5" />
                            Añadir posición
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}

        {/* TAB 3: PLANTILLAS DE EVENTOS */}
        {tab === 'event-templates' ? (
          <div className="max-w-4xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold tracking-tight">Plantillas de eventos</h1>
                <p className="text-sm text-muted-foreground">
                  Guarda estructuras reutilizables (grupos requeridos y orden del programa) para crear cultos en un clic.
                </p>
              </div>
              <Button type="button" className="h-10 gap-1.5 rounded-xl px-4" onClick={() => setNewTplOpen(true)}>
                <Plus className="size-4" />
                Añadir plantilla
              </Button>
            </div>

            {eventTemplates.length === 0 ? (
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card/40 px-6 py-14 text-center">
                <span className="grid size-12 place-items-center rounded-xl bg-secondary text-brand">
                  <CalendarCog className="size-6" />
                </span>
                <div className="space-y-1">
                  <p className="font-semibold">Aún no hay plantillas de eventos</p>
                  <p className="text-sm text-muted-foreground">
                    Crea una plantilla como “Culto Dominical” o “Ensayo Semanal”.
                  </p>
                </div>
                <Button type="button" className="h-10 gap-1.5 rounded-xl px-4" onClick={() => setNewTplOpen(true)}>
                  <Plus className="size-4" />
                  Añadir plantilla
                </Button>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {eventTemplates.map((tpl) => {
                  const selectedGroups = groups.filter((g) => (tpl.config?.groupIds ?? []).includes(g.id));
                  return (
                    <div
                      key={tpl.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <h2 className="text-base font-semibold">{tpl.name}</h2>
                          <button
                            type="button"
                            aria-label={`Eliminar plantilla ${tpl.name}`}
                            onClick={() => removeTemplate(tpl.id)}
                            className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>

                        <div className="space-y-1 text-xs text-muted-foreground">
                          <p>
                            <b className="text-foreground">{selectedGroups.length}</b> grupos incluidos:{' '}
                            {selectedGroups.length > 0
                              ? selectedGroups.map((g) => g.name).join(', ')
                              : 'Ninguno seleccionado'}
                          </p>
                          <p>
                            <b className="text-foreground">{tpl.config?.program?.length ?? 0}</b> bloques de programa:{' '}
                            {(tpl.config?.program ?? []).join(' · ') || 'Sin bloques'}
                          </p>
                        </div>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        className="h-9 w-full rounded-xl text-xs"
                        onClick={() =>
                          setEditTpl({
                            id: tpl.id,
                            name: tpl.name,
                            config: {
                              groupIds: [...(tpl.config?.groupIds ?? [])],
                              program: [...(tpl.config?.program ?? [])],
                            },
                          })
                        }
                      >
                        <PencilLine className="size-3.5" />
                        Configurar plantilla
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}

        {/* TAB 4: TEMAS */}
        {tab === 'tags' ? (
          <div className="max-w-2xl space-y-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Temas</h1>
              <p className="text-sm text-muted-foreground">
                Etiquetas y temas usados en tus canciones ({tags.length}).
              </p>
            </div>

            {tags.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
                Todavía no hay temas o etiquetas en tu cancionero.
              </p>
            ) : (
              <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
                {tags.map((item) => (
                  <li key={item.id} className="flex items-center gap-3 px-4 py-3">
                    <Tag className="size-4 shrink-0 text-brand" />
                    {editingTagId === item.id ? (
                      <div className="flex flex-1 items-center gap-2">
                        <input
                          value={editingTagName}
                          onChange={(e) => setEditingTagName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') saveTagRename(item.id);
                            if (e.key === 'Escape') setEditingTagId(null);
                          }}
                          autoFocus
                          className="h-8 flex-1 rounded-lg border border-primary bg-background px-2 text-sm outline-none"
                        />
                        <Button type="button" size="icon" className="size-8 rounded-lg" onClick={() => saveTagRename(item.id)}>
                          <Check className="size-3.5" />
                        </Button>
                        <Button type="button" size="icon" variant="ghost" className="size-8 rounded-lg" onClick={() => setEditingTagId(null)}>
                          <X className="size-3.5" />
                        </Button>
                      </div>
                    ) : (
                      <>
                        <span className="min-w-0 flex-1 truncate text-sm font-medium">{item.name}</span>
                        <span className="rounded-full bg-secondary px-2 py-0.5 font-sans tabular-nums text-xs text-muted-foreground">
                          {item.songCount}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-8 rounded-lg"
                          aria-label={`Renombrar ${item.name}`}
                          onClick={() => {
                            setEditingTagId(item.id);
                            setEditingTagName(item.name);
                          }}
                        >
                          <PencilLine className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-8 rounded-lg text-muted-foreground hover:text-destructive"
                          aria-label={`Eliminar ${item.name}`}
                          onClick={() => removeTag(item.id)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}

        {/* TAB: TIPOGRAFÍA Y COLORES */}
        {tab === 'appearance' ? (
          <div className="max-w-3xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold tracking-tight">Tipografía y colores</h1>
                <p className="text-sm text-muted-foreground">
                  Configuración global por defecto para todas las canciones. Puedes anular estos valores en cada canción individual.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 gap-1.5 rounded-xl text-xs"
                  disabled={pending}
                  onClick={() => {
                    setAppearance({ ...DEFAULT_GLOBAL_APPEARANCE });
                    saveGlobalAppearance({ ...DEFAULT_GLOBAL_APPEARANCE });
                  }}
                >
                  <RotateCcw className="size-3.5" />
                  Restablecer
                </Button>
                <Button
                  type="button"
                  className="h-9 gap-1.5 rounded-xl text-xs font-semibold"
                  disabled={pending}
                  onClick={() => saveGlobalAppearance(appearance)}
                >
                  <Save className="size-3.5" />
                  Guardar cambios
                </Button>
              </div>
            </div>

            {appearanceSaved ? (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-medium text-emerald-400">
                <Check className="size-4" />
                Configuración global de tipografía y colores guardada.
              </div>
            ) : null}

            <div className="grid gap-5 md:grid-cols-2">
              {/* Screen (Dark Mode) */}
              <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
                <div>
                  <h2 className="text-sm font-semibold">Vista en pantalla (modo oscuro)</h2>
                  <p className="text-xs text-muted-foreground">Se aplica al abrir cualquier canción en el navegador.</p>
                </div>

                <label className="block space-y-1.5">
                  <span className="block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                    Familia tipográfica
                  </span>
                  <select
                    value={appearance.screenFont}
                    onChange={(event) => {
                      setAppearanceSaved(false);
                      setAppearance((c) => ({ ...c, screenFont: event.target.value }));
                    }}
                    className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {FONT_FAMILIES.map((f) => (
                      <option key={f.id} value={f.id} className="bg-card text-foreground">
                        {f.label}
                      </option>
                    ))}
                  </select>
                </label>

                <ColorSwatchPicker
                  label="Color de letras"
                  value={appearance.screenLyricColor}
                  presets={SCREEN_LYRIC_PRESETS}
                  onChange={(color) => {
                    setAppearanceSaved(false);
                    setAppearance((c) => ({ ...c, screenLyricColor: color }));
                  }}
                />

                <ColorSwatchPicker
                  label="Color de acordes"
                  value={appearance.screenChordColor}
                  presets={SCREEN_CHORD_PRESETS}
                  onChange={(color) => {
                    setAppearanceSaved(false);
                    setAppearance((c) => ({ ...c, screenChordColor: color }));
                  }}
                />

                {/* Mini Preview Dark */}
                <div
                  className="rounded-xl border border-white/10 bg-[#141515] p-3.5 text-sm leading-tight"
                  style={{ fontFamily: fontCssFor(appearance.screenFont), color: appearance.screenLyricColor }}
                >
                  <div className="flex flex-wrap items-end">
                    <span className="inline-flex flex-col">
                      <span className="pr-2 font-bold" style={{ color: appearance.screenChordColor }}>
                        G
                      </span>
                      <span>Hay liber</span>
                    </span>
                    <span className="inline-flex flex-col">
                      <span className="pr-2 font-bold" style={{ color: appearance.screenChordColor }}>
                        D/F#
                      </span>
                      <span>tad en la </span>
                    </span>
                    <span className="inline-flex flex-col">
                      <span className="pr-2 font-bold" style={{ color: appearance.screenChordColor }}>
                        Em7
                      </span>
                      <span>casa de Dios</span>
                    </span>
                  </div>
                </div>
              </section>

              {/* Light Mode & PDF Export (White Background) */}
              <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
                <div>
                  <h2 className="text-sm font-semibold">Modo claro y exportación PDF (fondo blanco)</h2>
                  <p className="text-xs text-muted-foreground">Se aplica en pantalla en modo claro y al imprimir o exportar en PDF.</p>
                </div>

                <label className="block space-y-1.5">
                  <span className="block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                    Familia tipográfica
                  </span>
                  <select
                    value={appearance.pdfFont}
                    onChange={(event) => {
                      setAppearanceSaved(false);
                      setAppearance((c) => ({ ...c, pdfFont: event.target.value }));
                    }}
                    className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {FONT_FAMILIES.map((f) => (
                      <option key={f.id} value={f.id} className="bg-card text-foreground">
                        {f.label}
                      </option>
                    ))}
                  </select>
                </label>

                <ColorSwatchPicker
                  label="Color de letras (PDF)"
                  value={appearance.pdfLyricColor}
                  presets={PDF_LYRIC_PRESETS}
                  onChange={(color) => {
                    setAppearanceSaved(false);
                    setAppearance((c) => ({ ...c, pdfLyricColor: color }));
                  }}
                />

                <ColorSwatchPicker
                  label="Color de acordes (PDF)"
                  value={appearance.pdfChordColor}
                  presets={PDF_CHORD_PRESETS}
                  onChange={(color) => {
                    setAppearanceSaved(false);
                    setAppearance((c) => ({ ...c, pdfChordColor: color }));
                  }}
                />

                {/* Mini Preview Light Paper */}
                <div
                  className="rounded-xl border border-slate-300 bg-white p-3.5 text-sm leading-tight"
                  style={{ fontFamily: fontCssFor(appearance.pdfFont), color: appearance.pdfLyricColor }}
                >
                  <div className="flex flex-wrap items-end">
                    <span className="inline-flex flex-col">
                      <span className="pr-2 font-bold" style={{ color: appearance.pdfChordColor }}>
                        G
                      </span>
                      <span>Hay liber</span>
                    </span>
                    <span className="inline-flex flex-col">
                      <span className="pr-2 font-bold" style={{ color: appearance.pdfChordColor }}>
                        D/F#
                      </span>
                      <span>tad en la </span>
                    </span>
                    <span className="inline-flex flex-col">
                      <span className="pr-2 font-bold" style={{ color: appearance.pdfChordColor }}>
                        Em7
                      </span>
                      <span>casa de Dios</span>
                    </span>
                  </div>
                </div>
              </section>
            </div>
          </div>
        ) : null}

        {/* TAB 5: ARTISTAS */}
        {tab === 'artists' ? (
          <div className="max-w-2xl space-y-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Artistas</h1>
              <p className="text-sm text-muted-foreground">
                Lista de artistas registrados en tu cancionero ({artists.length}).
              </p>
            </div>

            {artists.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
                Todavía no hay canciones con artista registrado.
              </p>
            ) : (
              <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
                {artists.map((artist) => (
                  <li key={artist.name} className="flex items-center gap-3 px-4 py-3">
                    <Mic2 className="size-4 shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{artist.name}</span>
                    <span className="rounded-full bg-secondary px-2.5 py-0.5 font-sans tabular-nums text-xs text-muted-foreground">
                      {artist.songCount} {artist.songCount === 1 ? 'canción' : 'canciones'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
        </div>
      </div>

      {/* Modal: Add/Edit Team Member */}
      <ResponsiveDialog
        open={memberDialog.open}
        onOpenChange={(open) => setMemberDialog((c) => ({ ...c, open }))}
        title={memberDialog.member ? 'Editar miembro' : 'Añadir miembro'}
        className="sm:max-w-sm"
      >
        <form onSubmit={submitMember} className="space-y-4 pt-2">
          <label className="block space-y-1 text-sm">
            <span className="font-medium">Nombre</span>
            <input
              value={memberForm.name}
              onChange={(e) => setMemberForm((c) => ({ ...c, name: e.target.value }))}
              placeholder="Ej. Juan Pérez"
              autoFocus
              required
              className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-medium">Correo (opcional)</span>
            <input
              type="email"
              value={memberForm.email}
              onChange={(e) => setMemberForm((c) => ({ ...c, email: e.target.value }))}
              placeholder="juan@correo.com"
              className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-medium">Rol</span>
            <select
              value={memberForm.role}
              onChange={(e) => setMemberForm((c) => ({ ...c, role: e.target.value }))}
              className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="Miembro">Miembro</option>
              <option value="Propietario">Propietario</option>
            </select>
          </label>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" className="h-10 rounded-xl" onClick={() => setMemberDialog({ open: false, member: null })}>
              Cancelar
            </Button>
            <Button type="submit" className="h-10 rounded-xl" disabled={pending || !memberForm.name.trim()}>
              {memberDialog.member ? 'Guardar' : 'Añadir'}
            </Button>
          </div>
        </form>
      </ResponsiveDialog>

      {/* Modal: Nuevo grupo */}
      <ResponsiveDialog
        open={newGroupOpen}
        onOpenChange={setNewGroupOpen}
        title="Nuevo grupo"
        className="sm:max-w-sm"
      >
        <form onSubmit={submitNewGroup} className="space-y-4 pt-2">
          <label className="block space-y-1 text-sm">
            <span className="font-medium">Nombre del grupo</span>
            <input
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              placeholder="Ej. Banda, Voces, Multimedia"
              autoFocus
              required
              className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" className="h-10 rounded-xl" onClick={() => setNewGroupOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="h-10 rounded-xl" disabled={pending || !newGroupName.trim()}>
              Crear
            </Button>
          </div>
        </form>
      </ResponsiveDialog>

      {/* Modal: Renombrar grupo */}
      <ResponsiveDialog
        open={renameGroupDialog.open}
        onOpenChange={(open) => setRenameGroupDialog((c) => ({ ...c, open }))}
        title="Renombrar grupo"
        className="sm:max-w-sm"
      >
        <form onSubmit={submitRenameGroup} className="space-y-4 pt-2">
          <input
            value={renameGroupDialog.name}
            onChange={(e) => setRenameGroupDialog((c) => ({ ...c, name: e.target.value }))}
            autoFocus
            required
            className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" className="h-10 rounded-xl" onClick={() => setRenameGroupDialog({ open: false, group: null, name: '' })}>
              Cancelar
            </Button>
            <Button type="submit" className="h-10 rounded-xl" disabled={pending || !renameGroupDialog.name.trim()}>
              Guardar
            </Button>
          </div>
        </form>
      </ResponsiveDialog>

      {/* Modal: Nueva plantilla de evento */}
      <ResponsiveDialog
        open={newTplOpen}
        onOpenChange={setNewTplOpen}
        title="Nueva plantilla"
        className="sm:max-w-sm"
      >
        <form onSubmit={submitNewTemplate} className="space-y-4 pt-2">
          <label className="block space-y-1 text-sm">
            <span className="font-medium">Nombre</span>
            <input
              value={newTplName}
              onChange={(e) => setNewTplName(e.target.value)}
              placeholder="Ej. Culto Dominical"
              autoFocus
              required
              className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" className="h-10 rounded-xl" onClick={() => setNewTplOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="h-10 rounded-xl" disabled={pending || !newTplName.trim()}>
              Crear
            </Button>
          </div>
        </form>
      </ResponsiveDialog>

      {/* Modal: Configurar plantilla de evento */}
      <ResponsiveDialog
        open={Boolean(editTpl)}
        onOpenChange={(open) => !open && setEditTpl(null)}
        title="Configurar plantilla de evento"
        className="sm:max-w-lg"
        footer={
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" className="h-10 rounded-xl" onClick={() => setEditTpl(null)}>
              Cancelar
            </Button>
            <Button type="button" className="h-10 rounded-xl" disabled={pending} onClick={saveTemplateConfig}>
              Guardar plantilla
            </Button>
          </div>
        }
      >
        {editTpl ? (
          <div className="space-y-5 pt-2">
            <label className="block space-y-1 text-sm">
              <span className="font-medium">Nombre</span>
              <input
                value={editTpl.name}
                onChange={(e) => setEditTpl((c) => ({ ...c, name: e.target.value }))}
                className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>

            <div className="space-y-2">
              <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Grupos requeridos en este evento
              </p>
              {groups.length === 0 ? (
                <p className="text-xs text-muted-foreground">Crea primero grupos en “Plantillas de grupo”.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {groups.map((g) => {
                    const checked = editTpl.config.groupIds.includes(g.id);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() =>
                          setEditTpl((c) => ({
                            ...c,
                            config: {
                              ...c.config,
                              groupIds: checked
                                ? c.config.groupIds.filter((id) => id !== g.id)
                                : [...c.config.groupIds, g.id],
                            },
                          }))
                        }
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                          checked
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-input bg-card text-muted-foreground hover:bg-accent',
                        )}
                      >
                        {checked ? <Check className="size-3.5" /> : null}
                        {g.name} ({g.positions.length})
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Orden base del programa
              </p>
              <ul className="space-y-1.5">
                {editTpl.config.program.map((step, idx) => (
                  <li key={`${step}-${idx}`} className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2 text-sm">
                    <span>
                      <span className="mr-2 font-sans tabular-nums text-xs text-muted-foreground">{idx + 1}.</span>
                      {step}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setEditTpl((c) => ({
                          ...c,
                          config: {
                            ...c.config,
                            program: c.config.program.filter((_, i) => i !== idx),
                          },
                        }))
                      }
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <X className="size-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
              <div className="flex gap-2 pt-1">
                <input
                  value={newProgramItem}
                  onChange={(e) => setNewProgramItem(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newProgramItem.trim()) {
                      e.preventDefault();
                      setEditTpl((c) => ({
                        ...c,
                        config: { ...c.config, program: [...c.config.program, newProgramItem.trim()] },
                      }));
                      setNewProgramItem('');
                    }
                  }}
                  placeholder="Añadir bloque (ej. Oración, Santa Cena)…"
                  className="h-9 flex-1 rounded-lg border border-input bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-lg px-3 text-xs"
                  onClick={() => {
                    if (!newProgramItem.trim()) return;
                    setEditTpl((c) => ({
                      ...c,
                      config: { ...c.config, program: [...c.config.program, newProgramItem.trim()] },
                    }));
                    setNewProgramItem('');
                  }}
                >
                  Añadir
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </ResponsiveDialog>

      <InviteMembersModal
        open={inviteModalOpen}
        teamName={team.name}
        initialInvites={invites}
        onClose={() => setInviteModalOpen(false)}
      />

      <QrAccessModal open={qrModalOpen} pathname="/settings" onClose={() => setQrModalOpen(false)} />
    </div>
  );
}
