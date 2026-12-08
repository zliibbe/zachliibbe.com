'use client';

import { useEffect, useState } from 'react';
import Footer from '@/app/components/Footer';
import {
  DEFAULT_RANGE,
  type HealthRangeKey,
  isHealthRangeKey,
} from '@/lib/garmin-health/range';
import ActivitySection from './ActivitySection';
import styles from './HealthDashboard.module.css';
import RangeSelect from './RangeSelect';
import RecentActivitiesSection from './RecentActivitiesSection';
import SleepSection from './SleepSection';
import TrainingSection from './TrainingSection';

const RANGE_STORAGE_KEY = 'health-range';

// Read after mount so server and first client render agree (no hydration
// mismatch); a stored value that is not a known range is ignored.
function usePersistedRange() {
  const [range, setRange] = useState<HealthRangeKey>(DEFAULT_RANGE);

  useEffect(() => {
    const saved = window.localStorage.getItem(RANGE_STORAGE_KEY);
    if (isHealthRangeKey(saved)) setRange(saved);
  }, []);

  const updateRange = (next: HealthRangeKey) => {
    setRange(next);
    window.localStorage.setItem(RANGE_STORAGE_KEY, next);
  };

  return [range, updateRange] as const;
}

export default function HealthDashboard() {
  const [range, setRange] = usePersistedRange();

  return (
    <>
      <main>
        <div className="universal-gradient-container">
          <div className="universal-gradient-background"></div>
          <div className={styles.container}>
            <div className={styles.contentWrapper}>
              <div className={styles.content}>
                <h1 className={styles.title}>Health</h1>
                <p className={styles.subtitle}>
                  My personal health and training dashboard, synced from Garmin
                  Connect.
                </p>

                <RangeSelect value={range} onChange={setRange} />

                <SleepSection range={range} />
                <ActivitySection range={range} />
                <RecentActivitiesSection range={range} />
                <TrainingSection range={range} />
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
