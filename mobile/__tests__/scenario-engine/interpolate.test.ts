import { sampleTimeline } from '@/scenario-engine';

import { tinyScenario } from '../fixtures/tinyScenario';

describe('sampleTimeline', () => {
  it('returns the exact point when t matches a sample', () => {
    const s = sampleTimeline(tinyScenario.timeline, 1);
    expect(s.displacement_mm).toBe(1);
    expect(s.tier).toBe('SAFE');
  });

  it('linearly interpolates continuous fields between two points', () => {
    const s = sampleTimeline(tinyScenario.timeline, 0.5); // halfway between t=0 (disp 0) and t=1 (disp 1)
    expect(s.displacement_mm).toBeCloseTo(0.5);
  });

  it('holds modeled/derived fields (tier, ttf, drivers) at the most-recent point instead of interpolating', () => {
    const s = sampleTimeline(tinyScenario.timeline, 2.5); // between WATCH (t=2) and WARN (t=3)
    expect(s.tier).toBe('WATCH');
    expect(s.ttf_window_min).toEqual([2000, 3000]);
    expect(s.drivers).toEqual(['pore pressure +40% in 72h']);
  });

  it('clamps to the first point before the timeline starts', () => {
    const s = sampleTimeline(tinyScenario.timeline, -5);
    expect(s.t_days).toBe(0);
    expect(s.displacement_mm).toBe(0);
  });

  it('clamps to the last point after the timeline ends', () => {
    const s = sampleTimeline(tinyScenario.timeline, 999);
    expect(s.tier).toBe('EVACUATE');
    expect(s.displacement_mm).toBe(10);
  });

  it('never returns ttf_window_min as a single number -- always a [low, high] tuple or null', () => {
    for (const t of [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4]) {
      const s = sampleTimeline(tinyScenario.timeline, t);
      if (s.ttf_window_min !== null) {
        expect(Array.isArray(s.ttf_window_min)).toBe(true);
        expect(s.ttf_window_min).toHaveLength(2);
        expect(s.ttf_window_min[0]).toBeLessThanOrEqual(s.ttf_window_min[1]);
      }
    }
  });
});
