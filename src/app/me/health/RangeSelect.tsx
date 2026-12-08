import {
  HEALTH_RANGES,
  type HealthRangeKey,
  isHealthRangeKey,
} from '@/lib/garmin-health/range';
import styles from './RangeSelect.module.css';

export default function RangeSelect({
  value,
  onChange,
}: {
  value: HealthRangeKey;
  onChange: (key: HealthRangeKey) => void;
}) {
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor="health-range">
        Show
      </label>
      <select
        id="health-range"
        className={styles.select}
        value={value}
        onChange={e => {
          if (isHealthRangeKey(e.target.value)) onChange(e.target.value);
        }}
      >
        {HEALTH_RANGES.map(r => (
          <option key={r.key} value={r.key}>
            {r.label}
          </option>
        ))}
      </select>
    </div>
  );
}
