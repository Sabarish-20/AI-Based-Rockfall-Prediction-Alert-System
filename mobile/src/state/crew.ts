import { create } from 'zustand';

import { apiFetch } from '@/lib/api';
import type { PitLayout } from '@/lib/localCache';

/** Deterministic 0..1 hash so each crew member's simulated ack timing is stable across runs. */
function hash01(n: number): number {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

const MAX_SIMULATED_ACK_OFFSET_MIN = 15;

export interface CrewRow {
  id: number;
  name: string;
  kind: string;
  roleLabel: string;
  inRunout: boolean;
  acknowledged: boolean;
  acknowledgedAt: 'you' | 'simulated' | null;
}

/**
 * Merges the static roster with (a) manual "I am clear" taps from this
 * device and (b) a deterministic simulated trickle of other crew
 * acknowledging over the ~15 minutes after evacuation -- spec: "arrive over
 * the scenario timeline so the list visibly fills in during the demo".
 */
export function computeCrewRows(
  pitLayout: PitLayout,
  benchCodeAtRisk: string,
  evacuateTDays: number | undefined,
  currentTDays: number,
  manualAcks: Set<number>
): CrewRow[] {
  const atRiskBenchId = pitLayout.benches.findIndex((b) => b.code === benchCodeAtRisk) + 1;

  return pitLayout.crew.map((c) => {
    const inRunout = c.home_bench_id === atRiskBenchId;
    const manuallyAcked = manualAcks.has(c.id);

    let simulatedAcked = false;
    if (!manuallyAcked && inRunout && evacuateTDays !== undefined) {
      const offsetDays = (hash01(c.id) * MAX_SIMULATED_ACK_OFFSET_MIN) / 1440;
      simulatedAcked = currentTDays >= evacuateTDays + offsetDays;
    }

    return {
      id: c.id,
      name: c.name,
      kind: c.kind,
      roleLabel: c.role_label,
      inRunout,
      acknowledged: manuallyAcked || simulatedAcked,
      acknowledgedAt: manuallyAcked ? 'you' : simulatedAcked ? 'simulated' : null,
    };
  });
}

interface CrewAckState {
  manualAcks: Set<number>;
  scenarioId: number | null;
  runToken: string;
  acknowledge: (crewId: number) => void;
  reset: (runToken: string) => void;
}

export const useCrewAckStore = create<CrewAckState>((set, get) => ({
  manualAcks: new Set(),
  scenarioId: null,
  runToken: '',

  acknowledge: (crewId) => {
    set((state) => ({ manualAcks: new Set(state.manualAcks).add(crewId) }));

    const { scenarioId, runToken } = get();
    if (scenarioId != null) {
      apiFetch(`/crew/${crewId}/ack?scenario_id=${scenarioId}`, {
        method: 'POST',
        body: JSON.stringify({ run_token: runToken, in_runout: true, acknowledged: true }),
      }).catch(() => {
        // Best-effort -- local state already reflects the ack.
      });
    }
  },

  reset: (runToken) => set({ manualAcks: new Set(), runToken }),
}));
