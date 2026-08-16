import type { ScenarioPoint, ScenarioSample } from './types';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Fields smooth enough (and physically continuous enough) to linearly
 * interpolate between the 15-minute-spaced timeline samples. */
const CONTINUOUS_FIELDS = [
  'displacement_mm',
  'velocity_mm_per_day',
  'inv_velocity',
  'pore_pressure_kpa',
  'rainfall_mm_24h',
  'ae_events_per_hr',
  'crack_aperture_mm',
  'factor_of_safety',
  'p_failure',
] as const satisfies readonly (keyof ScenarioPoint)[];

/**
 * Binary-searches the sorted timeline for the bracketing pair around
 * `tDays` and returns a sample: continuous sensor-like fields are linearly
 * interpolated for smooth playback; tier/ttf/confidence/drivers/frame are
 * held at their most-recent modeled value (a real system only re-runs the
 * regression on a cadence -- it doesn't interpolate a confidence band).
 */
export function sampleTimeline(timeline: ScenarioPoint[], tDays: number): ScenarioSample {
  const n = timeline.length;
  if (n === 0) throw new Error('Empty timeline');

  const clamped = clamp(tDays, timeline[0].t_days, timeline[n - 1].t_days);

  // Find the last index with t_days <= clamped (the "step" source point).
  let lo = 0;
  let hi = n - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (timeline[mid].t_days <= clamped) lo = mid;
    else hi = mid - 1;
  }
  const a = timeline[lo];
  const b = timeline[Math.min(lo + 1, n - 1)];

  const span = b.t_days - a.t_days;
  const frac = span > 0 ? (clamped - a.t_days) / span : 0;

  const sample: ScenarioSample = { ...a, sampledAtDay: tDays };
  const writable = sample as unknown as Record<string, number>;
  for (const field of CONTINUOUS_FIELDS) {
    writable[field] = a[field] + (b[field] - a[field]) * frac;
  }
  return sample;
}
