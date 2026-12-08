'use client';

import { useState } from 'react';
import { useTheme } from '@/app/context/ThemeContext';
import { themes } from '@/app/styles/themes';
import { axisTicks } from '@/lib/garmin-health/axis-ticks';
import { formatDisplayDate, formatShortDate } from '@/lib/garmin-health/date';
import {
  type HealthRangeKey,
  lastNDays,
  rangeDays,
  rangeLabel,
} from '@/lib/garmin-health/range';
import type { ActivitySnapshot } from '@/lib/garmin-health/types';
import styles from './ActivitySection.module.css';
import RangeSelect from './RangeSelect';
import {
  ChartTooltip,
  formatDistance,
  SkeletonChart,
  SkeletonStatRow,
  StalenessIndicator,
  StatTile,
  useHealthCategoryData,
} from './shared';
import shared from './shared.module.css';

interface ActivityRow {
  date: string;
  steps: number | null;
  distanceMeters: number | null;
  calories: number | null;
  floorsAscended: number | null;
}

function extractRow(snapshot: ActivitySnapshot): ActivityRow {
  const summary = (snapshot.summary ?? {}) as Record<string, unknown>;
  const num = (v: unknown): number | null => (typeof v === 'number' ? v : null);

  const floors = (snapshot.floors ?? {}) as Record<string, unknown>;
  const floorValues = Array.isArray(floors.floorValuesArray)
    ? (floors.floorValuesArray as unknown[])
    : [];
  const floorsAscended = floorValues.length
    ? floorValues.reduce((sum: number, row) => {
        const ascended = Array.isArray(row) ? Number(row[2]) : 0;
        return sum + (Number.isFinite(ascended) ? ascended : 0);
      }, 0)
    : null;

  return {
    date: snapshot.date,
    steps: num(summary.totalSteps),
    distanceMeters: num(summary.totalDistanceMeters),
    calories: num(summary.totalKilocalories),
    floorsAscended,
  };
}

const DAILY_STEP_GOAL = 10_000;
const MAX_X_LABELS = 6;

// Label every nth day, counting back from the latest so it is always labeled.
function showsXLabel(index: number, count: number): boolean {
  const step = Math.ceil(count / MAX_X_LABELS);
  return (count - 1 - index) % step === 0;
}

// Axis labels in thousands: 0, 5k, 10k.
function formatSteps(steps: number): string {
  return steps === 0 ? '0' : `${steps / 1000}k`;
}

function StepsBar({
  rows,
  accentColor,
  goalMetColor,
  rangeText,
}: {
  rows: ActivityRow[];
  accentColor: string;
  goalMetColor: string;
  rangeText: string;
}) {
  const [hoverDate, setHoverDate] = useState<string | null>(null);
  const points = rows.filter(r => r.steps !== null) as (ActivityRow & {
    steps: number;
  })[];
  if (points.length < 2) return null;

  // Scale to at least the goal so its line stays inside the chart.
  const max = Math.max(...points.map(p => p.steps), DAILY_STEP_GOAL);
  const goalPct = (DAILY_STEP_GOAL / max) * 100;
  const hoverIndex = points.findIndex(p => p.date === hoverDate);
  const hovered = hoverIndex >= 0 ? points[hoverIndex] : null;
  const barColor = (steps: number) =>
    steps >= DAILY_STEP_GOAL ? goalMetColor : accentColor;

  return (
    <div className={styles.stepsBlock}>
      <div className={styles.stepsHeader}>
        <h3 className={styles.stepsTitle}>Steps, last {rangeText}</h3>
      </div>
      <div className={styles.stepsPlot}>
        <div className={styles.stepsAxis} aria-hidden="true">
          {axisTicks(0, max).map(t => (
            <span
              key={t}
              className={styles.stepsAxisLabel}
              style={{ bottom: `${(t / max) * 100}%` }}
              data-testid="steps-y-tick"
            >
              {formatSteps(t)}
            </span>
          ))}
        </div>
        <div className={`${shared.chartWrapper} ${styles.stepsChart}`}>
          {/* Bars and tooltip share a box so tooltip % offsets skip the x-axis */}
          <div className={styles.stepsBarsArea}>
            <fieldset
              className={styles.stepsBars}
              aria-label="Daily step counts"
            >
              <span
                className={styles.stepsGoalLine}
                style={{ bottom: `${goalPct}%` }}
                data-testid="steps-goal-line"
                aria-hidden="true"
              />
              {points.map(p => {
                const pct = max > 0 ? (p.steps / max) * 100 : 0;
                const fill = barColor(p.steps);
                return (
                  <button
                    key={p.date}
                    type="button"
                    className={styles.stepsBarColumn}
                    aria-label={`${formatDisplayDate(p.date)}: ${p.steps.toLocaleString()} steps`}
                    onMouseEnter={() => setHoverDate(p.date)}
                    onMouseLeave={() => setHoverDate(null)}
                    onFocus={() => setHoverDate(p.date)}
                    onBlur={() => setHoverDate(null)}
                  >
                    <span
                      className={styles.stepsBarFill}
                      data-hovered={p.date === hoverDate || undefined}
                      style={{ height: `${pct}%`, backgroundColor: fill }}
                    />
                  </button>
                );
              })}
            </fieldset>
            {hovered && (
              <ChartTooltip
                left={`${((hoverIndex + 0.5) / points.length) * 100}%`}
                top={`${100 - (hovered.steps / max) * 100}%`}
              >
                <div className={shared.tooltipRow}>
                  <span
                    className={shared.tooltipKey}
                    style={{ backgroundColor: barColor(hovered.steps) }}
                  />
                  <span className={shared.tooltipValue}>
                    {hovered.steps.toLocaleString()}
                  </span>
                  <span className={shared.tooltipLabel}>
                    {formatDisplayDate(hovered.date)}
                  </span>
                </div>
              </ChartTooltip>
            )}
          </div>
          <div className={styles.stepsXAxis} aria-hidden="true">
            {points.map((p, i) => (
              <span key={p.date} className={styles.stepsXSlot}>
                {showsXLabel(i, points.length) && (
                  <span
                    className={styles.stepsXLabel}
                    data-testid="steps-x-tick"
                  >
                    {formatShortDate(p.date)}
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className={shared.srOnly}>
        <table>
          <caption>Daily steps</caption>
          <thead>
            <tr>
              <th>Date</th>
              <th>Steps</th>
            </tr>
          </thead>
          <tbody>
            {points.map(p => (
              <tr key={p.date}>
                <td>{formatDisplayDate(p.date)}</td>
                <td>{p.steps}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function ActivitySection({
  range,
  onRangeChange,
}: {
  range: HealthRangeKey;
  onRangeChange?: (key: HealthRangeKey) => void;
}) {
  const { currentTheme } = useTheme();
  const accentColor = themes[currentTheme].colors.gradientTwo;
  const goalMetColor = themes[currentTheme].colors.accentPrimary;
  const days = rangeDays(range);
  const {
    rows: fetched,
    loading,
    refreshing,
    error,
  } = useHealthCategoryData<ActivitySnapshot, ActivityRow>({
    url: `/api/me/health/activity?range=${days}`,
    jsonKey: 'series',
    label: 'activity data',
    extractRow,
    sortKey: r => r.date,
  });

  const rows = fetched && lastNDays(fetched, days);
  const withData = (rows ?? []).filter(r => r.steps !== null);
  const mostRecent = withData[withData.length - 1] ?? null;
  const latestSyncedDate = rows?.at(-1)?.date ?? null;

  return (
    <section
      className={shared.section}
      data-refreshing={refreshing || undefined}
    >
      <div className={shared.sectionHeader}>
        <div className={shared.sectionHeaderTitleRow}>
          <h2>Daily Activity</h2>
          <StalenessIndicator latestDate={latestSyncedDate} />
          {onRangeChange && (
            <RangeSelect
              id="activity-range"
              label="Daily Activity range"
              hideLabel
              value={range}
              onChange={onRangeChange}
            />
          )}
        </div>
        <p>
          Steps, calories, distance, and floors, synced from Garmin Connect.
        </p>
      </div>

      {loading && (
        <>
          <p className={shared.srOnly}>Loading activity data...</p>
          <SkeletonStatRow count={4} />
          <SkeletonChart height={140} />
        </>
      )}
      {error && <p className={shared.error}>Error: {error}</p>}
      {!loading && !error && !mostRecent && (
        <p className={shared.emptyText}>No activity data synced yet.</p>
      )}
      {!loading && !error && mostRecent && (
        <>
          <div className={shared.statGrid}>
            <StatTile
              label="Steps"
              date={formatDisplayDate(mostRecent.date)}
              value={(mostRecent.steps as number).toLocaleString()}
              sparkline={withData.map(r => r.steps as number)}
              accentColor={accentColor}
            />
            {mostRecent.distanceMeters !== null && (
              <StatTile
                label="Distance"
                date={formatDisplayDate(mostRecent.date)}
                value={formatDistance(mostRecent.distanceMeters)}
                sparkline={withData
                  .filter(r => r.distanceMeters !== null)
                  .map(r => r.distanceMeters as number)}
                accentColor={accentColor}
              />
            )}
            {mostRecent.calories !== null && (
              <StatTile
                label="Calories"
                date={formatDisplayDate(mostRecent.date)}
                value={mostRecent.calories.toLocaleString()}
                sparkline={withData
                  .filter(r => r.calories !== null)
                  .map(r => r.calories as number)}
                accentColor={accentColor}
              />
            )}
            {mostRecent.floorsAscended !== null && (
              <StatTile
                label="Floors climbed"
                date={formatDisplayDate(mostRecent.date)}
                value={String(mostRecent.floorsAscended)}
                accentColor={accentColor}
              />
            )}
          </div>

          <StepsBar
            rows={withData}
            accentColor={accentColor}
            goalMetColor={goalMetColor}
            rangeText={rangeLabel(range)}
          />
        </>
      )}
    </section>
  );
}
