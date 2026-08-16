import { create } from 'zustand';

import type { ScenarioSample } from '@/scenario-engine';

interface AlertState {
  active: boolean;
  sample: ScenarioSample | null;
  acknowledgedAt: Date | null;
  trigger: (sample: ScenarioSample) => void;
  acknowledge: () => void;
  /** Used by Demo Control's full reset, and available for tests. */
  dismiss: () => void;
}

/**
 * Global evacuation-takeover state. Set by the scenario engine's tier-change
 * listener (see ScenarioProvider) whenever tier crosses to EVACUATE while
 * the current role is positioned inside the runout zone -- rendered as a
 * full-screen overlay from the root layout, so it takes over regardless of
 * which tab/screen is currently active, and survives navigation.
 */
export const useAlertStore = create<AlertState>((set) => ({
  active: false,
  sample: null,
  acknowledgedAt: null,
  trigger: (sample) => set({ active: true, sample, acknowledgedAt: null }),
  acknowledge: () => set({ acknowledgedAt: new Date() }),
  dismiss: () => set({ active: false, sample: null, acknowledgedAt: null }),
}));
