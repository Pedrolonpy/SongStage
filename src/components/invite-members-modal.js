'use client';

import { useEffect, useState, useTransition } from 'react';
import { Check, Copy, Link2, MessageCircle, Plus, ShieldOff, UserPlus, X } from 'lucide-react';
import { createTeamInviteAction, revokeTeamInviteAction } from '@/app/workspace-actions';
import { cn } from '@/lib/utils';

const ROLE_OPTIONS = [
  { value: 'member', label: 'Miembro' },
  { value: 'leader', label: 'Líder' },
  { value: 'admin', label: 'Administrador' },
];

const ROLE_LABELS = {
  member: 'Miembro',
  leader: 'Líder',
  admin: 'Administrador',
};

export function InviteMembersModal({ open, teamName = 'Equipo de Alabanza', initialInvites = [], onClose }) {
  const [invites, setInvites] = useState(initialInvites);
  const [role, setRole] = useState('member');
  const [copiedId, setCopiedId] = useState(null);
  const [latestToken, setLatestToken] = useState(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    setInvites(initialInvites);
  }, [initialInvites]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const buildUrl = (token) => `${origin}/invite/${token}`;

  const handleGenerate = () => {
    startTransition(async () => {
      const created = await createTeamInviteAction({ role, expiresDays: 30 });
      if (created?.token) {
        setInvites((prev) => [created, ...prev]);
        setLatestToken(created.token);
      }
    });
  };

  const handleRevoke = (id) => {
    startTransition(async () => {
      await revokeTeamInviteAction(id);
      setInvites((prev) => prev.map((inv) => (inv.id === id ? { ...inv, active: false } : inv)));
    });
  };

  const copyLink = async (token, key) => {
    const url = buildUrl(token);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const whatsappShareUrl = (token) => {
    const url = buildUrl(token);
    const msg = `¡Hola! Te invito a unirte a *${teamName}* en SongStage. Usa este enlace para registrarte en el equipo:\n${url}`;
    return `https://wa.me/?text=${encodeURIComponent(msg)}`;
  };

  const activeInvites = invites.filter((i) => i.active);
  const highlightInvite = latestToken
    ? activeInvites.find((i) => i.token === latestToken) || activeInvites[0]
    : activeInvites[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#E6E8EC] bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#E6E8EC] px-5 py-3.5 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-xl bg-[#EBF3FF] text-[#0066FF] dark:bg-[#1f3245] dark:text-[#4db0ff]">
              <UserPlus className="size-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-foreground">Invitar miembros</h3>
              <p className="text-[11px] text-muted-foreground">Comparte un enlace único para {teamName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="grid size-7 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Generator Box */}
          <div className="rounded-2xl border border-[#E6E8EC] bg-[#F5F6F8]/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
            <p className="mb-2 text-xs font-semibold text-foreground">Generar nuevo enlace de invitación</p>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Rol por defecto"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="h-9 flex-1 cursor-pointer rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-medium text-foreground outline-none dark:border-zinc-800 dark:bg-zinc-900"
              >
                {ROLE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-card text-foreground">
                    Rol: {opt.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                disabled={pending}
                onClick={handleGenerate}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#0066FF] px-4 text-xs font-medium text-white transition-all hover:bg-[#0055D6] active:scale-[0.98] disabled:opacity-50 select-none"
              >
                <Plus className="size-3.5" />
                Generar enlace
              </button>
            </div>

            {highlightInvite ? (
              <div className="mt-3 space-y-2 rounded-xl border border-[#E6E8EC] bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex items-center gap-2">
                  <Link2 className="size-3.5 shrink-0 text-[#0066FF]" />
                  <input
                    type="text"
                    readOnly
                    value={buildUrl(highlightInvite.token)}
                    className="min-w-0 flex-1 truncate bg-transparent font-mono text-[11px] text-foreground outline-none"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyLink(highlightInvite.token, 'highlight')}
                    className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#0066FF] px-3 text-xs font-medium text-white transition-all hover:bg-[#0055D6] active:scale-[0.98] select-none"
                  >
                    {copiedId === 'highlight' ? (
                      <>
                        <Check className="size-3.5" />
                        ¡Enlace copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="size-3.5" />
                        Copiar enlace
                      </>
                    )}
                  </button>

                  <a
                    href={whatsappShareUrl(highlightInvite.token)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-medium text-emerald-800 transition-colors hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
                  >
                    <MessageCircle className="size-3.5" />
                    Compartir por WhatsApp
                  </a>
                </div>
              </div>
            ) : null}
          </div>

          {/* Active Links List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-foreground">Enlaces activos ({activeInvites.length})</p>
            </div>

            {activeInvites.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#E6E8EC] py-5 text-center text-xs text-muted-foreground dark:border-zinc-800">
                No hay enlaces activos. Genera uno arriba para invitar a tu equipo.
              </p>
            ) : (
              <div className="space-y-1.5">
                {activeInvites.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#E6E8EC] bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-full bg-[#EBF3FF] px-2 py-0.2 text-[10px] font-semibold text-[#0066FF] dark:bg-[#1f3245] dark:text-[#4db0ff]">
                          {ROLE_LABELS[inv.role] || 'Miembro'}
                        </span>
                        <span className="text-[11px] text-muted-foreground tabular-nums">
                          {inv.usesCount} {inv.usesCount === 1 ? 'uso' : 'usos'}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate font-mono text-[10.5px] text-muted-foreground">
                        /invite/{inv.token}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => copyLink(inv.token, inv.id)}
                        title="Copiar enlace"
                        className={cn(
                          'grid size-7 cursor-pointer place-items-center rounded-lg transition-colors',
                          copiedId === inv.id
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'text-muted-foreground hover:bg-zinc-100 hover:text-foreground dark:hover:bg-zinc-800',
                        )}
                      >
                        {copiedId === inv.id ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                      </button>
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => handleRevoke(inv.id)}
                        title="Revocar enlace"
                        className="grid size-7 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                      >
                        <ShieldOff className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-end border-t border-[#E6E8EC] bg-[#F5F6F8]/60 px-5 py-3 dark:border-zinc-800 dark:bg-zinc-950/60">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-4 text-xs font-medium text-foreground hover:bg-[#EAECEF] select-none dark:border-zinc-800 dark:bg-zinc-900"
          >
            Listo
            <kbd className="rounded bg-[#F3F4F6] px-1.5 py-0.5 text-[10px] text-muted-foreground dark:bg-zinc-800">
              Esc
            </kbd>
          </button>
        </div>
      </div>
    </div>
  );
}
