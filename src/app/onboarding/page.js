import { OnboardingWizard } from '@/components/onboarding-wizard';
import { requireUserId } from '@/lib/session';
import { getTeamSettings } from '@/lib/team';

export const metadata = { title: 'Bienvenida' };
export const dynamic = 'force-dynamic';

export default async function OnboardingPage() {
  const userId = await requireUserId();
  const team = getTeamSettings(userId);
  return <OnboardingWizard defaultTeamName={team?.name || ''} />;
}
