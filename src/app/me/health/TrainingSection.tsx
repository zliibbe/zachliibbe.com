'use client';

import { useTheme } from '@/app/context/ThemeContext';
import { themes } from '@/app/styles/themes';
import { formatDisplayDate } from '@/lib/garmin-health/date';
import {
  type HealthRangeKey,
  lastNDays,
  rangeDays,
  rangeLabel,
} from '@/lib/garmin-health/range';
import { trainingStatusLabel } from '@/lib/garmin-health/training-status';
import type { TrainingSnapshot } from '@/lib/garmin-health/types';
import RangeSelect from './RangeSelect';
import {
  dropLoneBands,
  SkeletonChart,
  SkeletonStatRow,
  StalenessIndicator,
  StatTile,
  TrendLineChart,
  useHealthCategoryData,
} from './shared';
import shared from './shared.module.css';

interface TrainingRow {
  date: string;
  vo2Max: number | null;
  weeklyTrainingLoad: number | null;
  trainingStatus: number | null;
  loadBand: { low: number; high: number } | null;
}

function extractRow(snapshot: TrainingSnapshot): TrainingRow {
  const num = (v: unknown): number | null => (typeof v === 'number' ? v : null);
  const status = snapshot.training_status as
    | Record<string, unknown>
    | undefined;

  const vo2Generic = (
    status?.mostRecentVO2Max as Record<string, unknown> | undefined
  )?.generic as Record<string, unknown> | undefined;
  const vo2Max =
    num(vo2Generic?.vo2MaxPreciseValue) ?? num(vo2Generic?.vo2MaxValue);

  const trainingStatusObj = status?.mostRecentTrainingStatus as
    | Record<string, unknown>
    | undefined;
  const latestData = trainingStatusObj?.latestTrainingStatusData as
    | Record<string, unknown>
    | undefined;
  const firstDevice = latestData
    ? (Object.values(latestData)[0] as Record<string, unknown> | undefined)
    : undefined;
  const weeklyTrainingLoad = num(firstDevice?.weeklyTrainingLoad);
  const trainingStatus = num(firstDevice?.trainingStatus);
  const low = num(firstDevice?.loadTunnelMin);
  const high = num(firstDevice?.loadTunnelMax);
  const loadBand = low !== null && high !== null ? { low, high } : null;

  return {
    date: snapshot.date,
    vo2Max,
    weeklyTrainingLoad,
    trainingStatus,
    loadBand,
  };
}

// Not every metric updates the same day -- find the most recent row where
// this specific field is present, independent of what's missing elsewhere.
function mostRecentValue(
  rows: TrainingRow[],
  key: 'vo2Max' | 'weeklyTrainingLoad' | 'trainingStatus'
) {
  for (let i = rows.length - 1; i >= 0; i--) {
    const row = rows[i];
    if (!row) continue;
    const v = row[key];
    if (v !== null) return { date: row.date, value: v };
  }
  return null;
}

export default function TrainingSection({
  range,
  onRangeChange,
}: {
  range: HealthRangeKey;
  onRangeChange?: (key: HealthRangeKey) => void;
}) {
  const { currentTheme } = useTheme();
  const accentColor = themes[currentTheme].colors.accentPrimary;
  const days = rangeDays(range);
  const {
    rows: fetched,
    loading,
    refreshing,
    error,
  } = useHealthCategoryData<TrainingSnapshot, TrainingRow>({
    url: `/api/me/health/training?range=${days}`,
    jsonKey: 'series',
    label: 'training data',
    extractRow,
    sortKey: r => r.date,
  });

  const rows = fetched && lastNDays(fetched, days);
  const allRows = rows ?? [];
  const vo2 = mostRecentValue(allRows, 'vo2Max');
  const load = mostRecentValue(allRows, 'weeklyTrainingLoad');
  const status = mostRecentValue(allRows, 'trainingStatus');
  const statusLabel = trainingStatusLabel(status?.value ?? null);
  const loadPoints = dropLoneBands(
    allRows
      .filter(r => r.weeklyTrainingLoad !== null)
      .map(r => ({
        date: r.date,
        value: r.weeklyTrainingLoad as number,
        ...(r.loadBand && { band: r.loadBand }),
      }))
  );
  const hasBand = loadPoints.some(p => p.band !== undefined);
  const hasAnyData = vo2 !== null || load !== null;
  const latestSyncedDate = rows?.at(-1)?.date ?? null;

  return (
    <section
      className={shared.section}
      data-refreshing={refreshing || undefined}
    >
      <div className={shared.sectionHeader}>
        <div className={shared.sectionHeaderTitleRow}>
          <h2>Advanced Training</h2>
          <StalenessIndicator latestDate={latestSyncedDate} />
          {onRangeChange && (
            <RangeSelect
              id="training-range"
              label="Advanced Training range"
              hideLabel
              value={range}
              onChange={onRangeChange}
            />
          )}
        </div>
        <p>
          Training status, VO2 max and training load, synced from Garmin
          Connect.
        </p>
      </div>

      {loading && (
        <>
          <p className={shared.srOnly}>Loading training data...</p>
          <SkeletonStatRow count={3} />
          <SkeletonChart height={140} />
        </>
      )}
      {error && <p className={shared.error}>Error: {error}</p>}
      {!loading && !error && !hasAnyData && (
        <p className={shared.emptyText}>No training data synced yet.</p>
      )}
      {!loading && !error && hasAnyData && (
        <>
          <div className={`${shared.statRow} ${shared.statRowCentered}`}>
            {status !== null && statusLabel !== null && (
              <StatTile
                label="Training status"
                date={formatDisplayDate(status.date)}
                value={statusLabel}
                accentColor={accentColor}
              />
            )}
            {vo2 !== null && (
              <StatTile
                label="VO2 max"
                date={formatDisplayDate(vo2.date)}
                value={vo2.value.toFixed(1)}
                accentColor={accentColor}
              />
            )}
            {load !== null && (
              <StatTile
                label="Weekly training load"
                date={formatDisplayDate(load.date)}
                value={String(load.value)}
                sparkline={allRows
                  .filter(r => r.weeklyTrainingLoad !== null)
                  .map(r => r.weeklyTrainingLoad as number)}
                accentColor={accentColor}
              />
            )}
          </div>

          <TrendLineChart
            points={loadPoints}
            accentColor={accentColor}
            yAxis
            note={
              hasBand
                ? 'Shaded band: optimal load range from Garmin.'
                : undefined
            }
            title={`Weekly training load, last ${rangeLabel(range)}`}
            tableCaption="Weekly training load by day"
          />
        </>
      )}
    </section>
  );
}
