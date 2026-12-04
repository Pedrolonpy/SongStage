import Link from 'next/link';
import { AlertCircle } from 'lucide-react';
import { InviteAcceptForm } from '@/components/invite-accept-form';
import { getInviteByToken } from '@/lib/workspace';

export const metadata = { title: 'Invitación de equipo' };
export const dynamic = 'force-dynamic';

export default async function InviteTokenPage({ params }) {
  const { token } = await params;
  const invite = getInviteByToken(token);

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#F5F6F8] p-4 dark:bg-[#18191C]">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E6E8EC] bg-white shadow-xl dark:border-zinc-800 dark:bg-[#111214]">
        <div className="border-b border-[#E6E8EC] px-6 py-5 text-center dark:border-zinc-800">
          <div className="mx-auto mb-2.5 flex items-center justify-center gap-2">
            <img src="/logo-claro.svg" alt="SongStage" className="h-9 w-9 object-contain dark:hidden" />
            <img src="/logo-oscuro.svg" alt="SongStage" className="hidden h-9 w-9 object-contain dark:block" />
            <span className="text-base font-semibold tracking-tight text-foreground">SongStage</span>
          </div>

          {invite?.valid ? (
            <>
              <h1 className="text-lg font-semibold tracking-tight text-foreground">
                Te invitaron a unirte a <span className="text-[#0066FF]">{invite.teamName}</span> en SongStage
              </h1>
              <p className="mt-1 text-xs text-muted-foreground">
                Completa tu perfil para aparecer en los eventos, setlists y estadísticas del equipo.
              </p>
            </>
          ) : (
            <div className="space-y-2 pt-2">
              <span className="mx-auto grid size-11 place-items-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/40">
                <AlertCircle className="size-5" />
              </span>
              <h1 className="text-base font-semibold text-foreground">Enlace de invitación no válido</h1>
              <p className="text-xs text-muted-foreground">
                Este enlace ha expirado, fue revocado o no existe. Pide un enlace nuevo al administrador de tu equipo.
              </p>
            </div>
          )}
        </div>

        <div className="p-6">
          {invite?.valid ? (
            <InviteAcceptForm token={invite.token} teamName={invite.teamName} />
          ) : (
            <Link
              href="/inicio"
              className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-[#0066FF] px-4 text-xs font-medium text-white hover:bg-[#0055D6]"
            >
              Volver a SongStage
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
