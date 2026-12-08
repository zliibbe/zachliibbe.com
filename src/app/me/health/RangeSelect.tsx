import {
  HEALTH_RANGES,
  type HealthRangeKey,
  isHealthRangeKey,
} from '@/lib/garmin-health/range';
import styles from './RangeSelect.module.css';

// `hideLabel` makes the compact variant used beside a section heading: the
// label stays for screen readers but is not shown, and the bottom gap goes.
export default function RangeSelect({
  value,
  onChange,
  id = 'health-range',
  label = 'Show',
  hideLabel = false,
}: {
  value: HealthRangeKey;
  onChange: (key: HealthRangeKey) => void;
  id?: string;
  label?: string;
  hideLabel?: boolean;
}) {
  const fieldClass = hideLabel
    ? `${styles.field} ${styles.compact}`
    : styles.field;
  const labelClass = hideLabel ? styles.srOnly : styles.label;

  return (
    <div className={fieldClass}>
      <label className={labelClass} htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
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
