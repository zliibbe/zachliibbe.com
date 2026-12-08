import Footer from '@/app/components/Footer';
import { daysUntil } from '@/lib/athlete/countdown';
import type {
  AthletePublicSummary,
  GoalRace,
  IsoDate,
} from '@/lib/athlete/types';
import styles from './AthleteDashboard.module.css';

interface AthleteDashboardProps {
  summary: AthletePublicSummary;
  today: IsoDate;
  showPrivate: boolean;
}

function RaceCountdown({
  race,
  phase,
  today,
}: {
  race: GoalRace;
  phase: string | null;
  today: IsoDate;
}) {
  const days = daysUntil(today, race.date);
  const weeks = Math.round(days / 7);
  const sub = [phase, `${weeks} weeks to go`].filter(Boolean).join(' · ');

  return (
    <section className={styles.hero} aria-label="Goal race countdown">
      <span className={styles.days}>{days}</span>
      <span className={styles.heroMeta}>
        <span className={styles.raceName}>{race.name}</span>
        <span className={styles.heroSub}>{sub}</span>
      </span>
    </section>
  );
}

function PrivateCoachSection() {
  return (
    <section className={styles.card} aria-labelledby="coach-heading">
      <h2 id="coach-heading" className={styles.cardTitle}>
        Coach
      </h2>
      <p className={styles.muted}>
        Profile, plan, readiness and reviews show up here as each phase of the
        Athlete OS lands.
      </p>
    </section>
  );
}

export default function AthleteDashboard({
  summary,
  today,
  showPrivate,
}: AthleteDashboardProps) {
  return (
    <>
      <main>
        <div className="universal-gradient-container">
          <div className="universal-gradient-background"></div>
          <div className={styles.container}>
            <div className={styles.contentWrapper}>
              <div className={styles.content}>
                <h1 className={styles.title}>Athlete</h1>
                <p className={styles.subtitle}>
                  Training toward my next race, built on my Strava and Garmin
                  data.
                </p>

                {summary.race ? (
                  <RaceCountdown
                    race={summary.race}
                    phase={summary.phase}
                    today={today}
                  />
                ) : (
                  <p className={`${styles.card} ${styles.muted}`}>
                    No goal race set yet.
                  </p>
                )}

                {showPrivate && <PrivateCoachSection />}
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
