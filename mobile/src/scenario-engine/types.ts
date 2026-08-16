export type Tier = 'SAFE' | 'WATCH' | 'WARN' | 'EVACUATE';

export interface ScenarioPoint {
  t_days: number;
  displacement_mm: number;
  velocity_mm_per_day: number;
  inv_velocity: number;
  pore_pressure_kpa: number;
  rainfall_mm_24h: number;
  ae_events_per_hr: number;
  crack_aperture_mm: number;
  tier: Tier;
  ttf_window_min: [number, number] | null;
  confidence: number | null;
  factor_of_safety: number;
  p_failure: number;
  drivers: string[];
  frame_asset: string | null;
}

export interface ScenarioData {
  bench_id: string;
  runout_polygon: [number, number][];
  markers: Record<string, number>;
  timeline: ScenarioPoint[];
}

/** Same shape as ScenarioPoint plus the virtual-clock time it was sampled at. */
export interface ScenarioSample extends ScenarioPoint {
  sampledAtDay: number;
}

export type MarkerName = 'pre_rain' | 'rain_event' | 'onset' | 'watch' | 'warn' | 'evacuate' | 't_minus_40';

export type Speed = 1 | 10 | 60 | 300;
