import type { ScenarioData, ScenarioPoint } from '@/scenario-engine';

function point(overrides: Partial<ScenarioPoint> & Pick<ScenarioPoint, 't_days' | 'tier'>): ScenarioPoint {
  return {
    displacement_mm: 0,
    velocity_mm_per_day: 0.1,
    inv_velocity: 10,
    pore_pressure_kpa: 35,
    rainfall_mm_24h: 0,
    ae_events_per_hr: 8,
    crack_aperture_mm: 2,
    ttf_window_min: null,
    confidence: null,
    factor_of_safety: 1.8,
    p_failure: 0.02,
    drivers: [],
    frame_asset: null,
    ...overrides,
  };
}

/** Small hand-built fixture spanning all four tiers, for engine/interpolation tests. */
export const tinyScenario: ScenarioData = {
  bench_id: 'B-TEST',
  runout_polygon: [
    [0, 0],
    [10, 0],
    [10, 10],
    [0, 10],
  ],
  markers: { pre_rain: 0, rain_event: 1, onset: 2, watch: 2, warn: 3, evacuate: 4 },
  timeline: [
    point({ t_days: 0, displacement_mm: 0, tier: 'SAFE' }),
    point({ t_days: 1, displacement_mm: 1, tier: 'SAFE' }),
    point({
      t_days: 2,
      displacement_mm: 2,
      tier: 'WATCH',
      ttf_window_min: [2000, 3000],
      confidence: 0.5,
      drivers: ['pore pressure +40% in 72h'],
    }),
    point({
      t_days: 3,
      displacement_mm: 4,
      tier: 'WARN',
      ttf_window_min: [100, 150],
      confidence: 0.85,
      drivers: ['1/v linear since day 2.0', 'crack aperture up 1.5x since onset', 'acoustic emission rate up 2.0x since onset'],
    }),
    point({
      t_days: 4,
      displacement_mm: 10,
      tier: 'EVACUATE',
      ttf_window_min: [10, 40],
      confidence: 0.95,
      drivers: ['1/v linear since day 2.0', 'crack aperture doubled since onset', 'displacement rate 8.0x since onset'],
    }),
  ],
};
