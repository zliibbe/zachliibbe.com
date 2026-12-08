'use client';

import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { HEALTH_RANGES, type HealthRangeKey } from '@/lib/garmin-health/range';
import styles from './RangeSelect.module.css';

const LAST_INDEX = HEALTH_RANGES.length - 1;

// A select-only combobox (WAI-ARIA APG pattern) instead of a native
// <select>, so the open list can match the site's styling. Focus stays on
// the trigger; the highlighted option is announced via aria-activedescendant.
// `hideLabel` makes the compact variant used beside a section heading.
export default function RangeSelect({
  value,
  onChange,
  id = 'health-range',
  label = 'Range for all sections',
  hideLabel = false,
}: {
  value: HealthRangeKey;
  onChange: (key: HealthRangeKey) => void;
  id?: string;
  label?: string;
  hideLabel?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const controlRef = useRef<HTMLDivElement>(null);

  // Safari doesn't focus a clicked button, so the trigger's blur never
  // fires there; close on any press outside the control instead.
  useEffect(() => {
    if (!open) return;
    const closeIfOutside = (e: PointerEvent) => {
      if (!controlRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeIfOutside);
    return () => document.removeEventListener('pointerdown', closeIfOutside);
  }, [open]);

  const labelId = `${id}-label`;
  const listId = `${id}-listbox`;
  const optionId = (key: HealthRangeKey) => `${id}-option-${key}`;
  const selectedIndex = Math.max(
    HEALTH_RANGES.findIndex(r => r.key === value),
    0
  );
  const selected = HEALTH_RANGES[selectedIndex];
  const active = HEALTH_RANGES[activeIndex];

  const openList = () => {
    setActiveIndex(selectedIndex);
    setOpen(true);
  };

  const choose = (index: number) => {
    const range = HEALTH_RANGES[index];
    if (range) onChange(range.key);
    setOpen(false);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        openList();
      }
      return;
    }
    const moves: Record<string, number> = {
      ArrowDown: Math.min(activeIndex + 1, LAST_INDEX),
      ArrowUp: Math.max(activeIndex - 1, 0),
      Home: 0,
      End: LAST_INDEX,
    };
    if (e.key in moves) {
      e.preventDefault();
      setActiveIndex(moves[e.key] ?? activeIndex);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      choose(activeIndex);
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      setOpen(false);
    }
  };

  const fieldClass = hideLabel
    ? `${styles.field} ${styles.compact}`
    : styles.field;

  return (
    <div className={fieldClass}>
      <span id={labelId} className={hideLabel ? styles.srOnly : styles.label}>
        {label}
      </span>
      <div
        ref={controlRef}
        className={styles.control}
        data-open={open || undefined}
      >
        <button
          id={id}
          type="button"
          role="combobox"
          className={styles.trigger}
          aria-labelledby={`${labelId} ${id}`}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={
            open && active ? optionId(active.key) : undefined
          }
          onClick={() => (open ? setOpen(false) : openList())}
          onKeyDown={handleKeyDown}
          onBlur={() => setOpen(false)}
        >
          {selected?.label}
        </button>
        {open && (
          <div
            id={listId}
            role="listbox"
            aria-labelledby={labelId}
            className={styles.list}
          >
            {HEALTH_RANGES.map((r, i) => (
              // biome-ignore lint/a11y/useKeyWithClickEvents: keyboard is handled on the trigger via aria-activedescendant (APG combobox)
              <div
                key={r.key}
                id={optionId(r.key)}
                role="option"
                tabIndex={-1}
                aria-selected={r.key === value}
                className={styles.option}
                data-active={i === activeIndex || undefined}
                // Keep focus on the trigger so its blur doesn't close the
                // list before the click lands.
                onMouseDown={e => e.preventDefault()}
                onMouseEnter={() => setActiveIndex(i)}
                onClick={() => choose(i)}
              >
                {r.label}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
