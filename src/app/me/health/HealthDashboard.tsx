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

// Sleep, Daily Activity and Advanced Training can each pick their own range. Until they do
// (null), they follow the page range; changing the page range resets both.
function useSectionRanges() {
  const [pageRange, setPageRange] = usePersistedRange();
  const [sleepRange, setSleepRange] = useState<HealthRangeKey | null>(null);
  const [activityRange, setActivityRange] = useState<HealthRangeKey | null>(
    null
  );
  const [trainingRange, setTrainingRange] = useState<HealthRangeKey | null>(
    null
  );

  const changePageRange = (next: HealthRangeKey) => {
    setPageRange(next);
    setSleepRange(null);
    setActivityRange(null);
    setTrainingRange(null);
  };

  return {
    pageRange,
    changePageRange,
    sleepRange: sleepRange ?? pageRange,
    setSleepRange,
    activityRange: activityRange ?? pageRange,
    setActivityRange,
    trainingRange: trainingRange ?? pageRange,
    setTrainingRange,
  };
}

export default function HealthDashboard() {
  const ranges = useSectionRanges();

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

                <RangeSelect
                  value={ranges.pageRange}
                  onChange={ranges.changePageRange}
                />

                <SleepSection
                  range={ranges.sleepRange}
                  onRangeChange={ranges.setSleepRange}
                />
                <ActivitySection
                  range={ranges.activityRange}
                  onRangeChange={ranges.setActivityRange}
                />
                <RecentActivitiesSection range={ranges.pageRange} />
                <TrainingSection
                  range={ranges.trainingRange}
                  onRangeChange={ranges.setTrainingRange}
                />
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
