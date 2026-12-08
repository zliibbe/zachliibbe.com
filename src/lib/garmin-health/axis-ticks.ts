const NICE_STEPS = [1, 2, 5];
const MAX_TICKS = 3;

// Round step sizes (1, 2, 5 x 10^n), smallest first, starting at or below
// the step that would give about MAX_TICKS ticks across the range.
function candidateSteps(range: number): number[] {
  const rough = range / (MAX_TICKS - 1);
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  return [magnitude, magnitude * 10, magnitude * 100].flatMap(base =>
    NICE_STEPS.map(n => n * base)
  );
}

function ticksForStep(min: number, max: number, step: number): number[] {
  const ticks: number[] = [];
  for (let t = Math.ceil(min / step) * step; t <= max + 1e-9; t += step) {
    ticks.push(Number(t.toFixed(10)));
  }
  return ticks;
}

// Y-axis labels for a chart scaled from min to max: round values inside the
// range, as fine as possible without exceeding MAX_TICKS labels.
export function axisTicks(min: number, max: number): number[] {
  if (max <= min) return [min];
  for (const step of candidateSteps(max - min)) {
    const ticks = ticksForStep(min, max, step);
    if (ticks.length <= MAX_TICKS) return ticks;
  }
  return [min, max];
}
