// Garmin's aggregated training-status endpoint sends `trainingStatus` as a
// bare integer (trainingStatusFeedbackPhrase is null on the Forerunner 935),
// and no public source maps the codes to labels. Each entry here was
// confirmed by matching a synced day against the Garmin Connect app; add
// codes only after confirming them the same way.
const CONFIRMED_LABELS: Readonly<Record<number, string>> = {
  2: 'Unproductive',
};

export function trainingStatusLabel(code: number | null): string | null {
  if (code === null) return null;
  return CONFIRMED_LABELS[code] ?? null;
}
