import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ScenarioData } from '@/scenario-engine';

import { apiFetch } from './api';

const SCENARIO_CACHE_KEY = 'pitguard:scenario:B-04';
const PIT_LAYOUT_CACHE_KEY = 'pitguard:pit_layout';

export interface PitLayout {
  muster_point: { name: string; x: number; y: number; direction: string };
  benches: Array<{
    code: string;
    name: string;
    polygon: [number, number][];
    runout_polygon: [number, number][];
    sensor_nodes: Array<{ code: string; kind: string; x: number; y: number; health: string }>;
  }>;
  crew: Array<{ id: number; name: string; kind: string; role_label: string; home_bench_id: number }>;
}

// Bundled fallbacks -- always present, so the app works from a cold, fully
// offline install with no prior sync. require() of a .json is synchronous.
const BUNDLED_SCENARIO = require('../../assets/scenario_bench_b04.json') as ScenarioData;
const BUNDLED_PIT_LAYOUT = require('../../assets/pit_layout.json') as PitLayout;

/**
 * Loads whatever's cached on-device (from a previous sync) or, failing
 * that, the bundled scenario -- synchronous-feeling and instant either way.
 * This is what the scenario engine is built from; it never waits on the
 * network.
 */
export async function loadLocalScenarioBundle(): Promise<{ scenario: ScenarioData; pitLayout: PitLayout }> {
  try {
    const [cachedScenario, cachedLayout] = await Promise.all([
      AsyncStorage.getItem(SCENARIO_CACHE_KEY),
      AsyncStorage.getItem(PIT_LAYOUT_CACHE_KEY),
    ]);
    return {
      scenario: cachedScenario ? (JSON.parse(cachedScenario) as ScenarioData) : BUNDLED_SCENARIO,
      pitLayout: cachedLayout ? (JSON.parse(cachedLayout) as PitLayout) : BUNDLED_PIT_LAYOUT,
    };
  } catch {
    return { scenario: BUNDLED_SCENARIO, pitLayout: BUNDLED_PIT_LAYOUT };
  }
}

/**
 * Best-effort background refresh from FastAPI, purely to update the cache
 * for the *next* app launch. Never awaited by anything on the playback hot
 * path -- a failure here is silent and expected when offline.
 */
export async function backgroundSyncFromBackend(): Promise<number | null> {
  try {
    const [scenario, benches] = await Promise.all([
      apiFetch<ScenarioData & { bench_code: string; id: number; name: string }>('/scenarios/B-04'),
      apiFetch<PitLayout['benches']>('/benches'),
    ]);
    await AsyncStorage.setItem(SCENARIO_CACHE_KEY, JSON.stringify(scenario));

    const cachedLayoutRaw = await AsyncStorage.getItem(PIT_LAYOUT_CACHE_KEY);
    const cachedLayout: PitLayout = cachedLayoutRaw ? JSON.parse(cachedLayoutRaw) : BUNDLED_PIT_LAYOUT;
    await AsyncStorage.setItem(PIT_LAYOUT_CACHE_KEY, JSON.stringify({ ...cachedLayout, benches }));
    await markSynced();
    return scenario.id;
  } catch (err) {
    console.warn('[PitGuard] Background sync skipped (offline or backend unreachable):', err);
    return null;
  }
}

export function getLastSyncTimestampKey(): string {
  return 'pitguard:last_sync_at';
}

export async function markSynced(): Promise<void> {
  await AsyncStorage.setItem(getLastSyncTimestampKey(), new Date().toISOString());
}

export async function getLastSyncedAt(): Promise<Date | null> {
  const raw = await AsyncStorage.getItem(getLastSyncTimestampKey());
  return raw ? new Date(raw) : null;
}
