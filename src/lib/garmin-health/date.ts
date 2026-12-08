const ISO_DATE_PREFIX = /^(\d{4})-(\d{2})-(\d{2})/;

// Garmin dates are calendar days ("2026-08-04"), not instants, so reformat
// the string directly. Parsing with Date would shift the day by timezone.
export function formatDisplayDate(value: string): string {
  const match = ISO_DATE_PREFIX.exec(value);
  if (!match) return value;
  const [, year, month, day] = match;
  return `${month}/${day}/${year}`;
}

// Short axis label: "2026-08-04" -> "08/04".
export function formatShortDate(value: string): string {
  const match = ISO_DATE_PREFIX.exec(value);
  if (!match) return value;
  const [, , month, day] = match;
  return `${month}/${day}`;
}
