import { todayIn } from '@/lib/athlete/countdown';
import { getPublicSummary } from '@/lib/athlete/store';
import { getAuthSession } from '@/lib/auth';
import { isOwnerSession } from '@/lib/owner';
import AthleteDashboard from './AthleteDashboard';

// Public page with an owner-only section, so it renders per request.
export const dynamic = 'force-dynamic';

// The goal race is in Colorado, so "today" is Mountain time.
const ATHLETE_TIME_ZONE = 'America/Denver';

export default async function AthletePage() {
  const [session, summary] = await Promise.all([
    getAuthSession(),
    getPublicSummary(),
  ]);

  return (
    <AthleteDashboard
      summary={summary}
      today={todayIn(ATHLETE_TIME_ZONE)}
      showPrivate={isOwnerSession(session)}
    />
  );
}
