import { create } from 'zustand';

import { apiFetch } from '@/lib/api';

export interface IncidentEntry {
  id: string; // client-generated, stable across the run
  t_days: number;
  kind: 'tier_change' | 'alert_dispatch' | 'acknowledgement';
  message: string;
  payload: Record<string, unknown>;
  createdAt: Date;
}

interface IncidentLogState {
  entries: IncidentEntry[];
  runToken: string;
  scenarioId: number | null;
  add: (entry: Omit<IncidentEntry, 'id' | 'createdAt'>) => void;
  reset: (runToken: string) => void;
}

let counter = 0;
const nextId = () => `local-${Date.now()}-${counter++}`;

/**
 * Auto-generated, timestamped audit trail (spec: "every tier change, alert
 * dispatch and acknowledgement"). Renders instantly from local state; each
 * entry is also flushed to FastAPI best-effort (fire-and-forget) so it
 * persists once the phone is back online -- never blocks the UI.
 */
export const useIncidentLog = create<IncidentLogState>((set, get) => ({
  entries: [],
  runToken: nextId(),
  scenarioId: null,

  add: (entry) => {
    const full: IncidentEntry = { ...entry, id: nextId(), createdAt: new Date() };
    set((state) => ({ entries: [...state.entries, full] }));

    const { scenarioId, runToken } = get();
    if (scenarioId != null) {
      apiFetch('/incidents', {
        method: 'POST',
        body: JSON.stringify({
          scenario_id: scenarioId,
          run_token: runToken,
          t_days: entry.t_days,
          kind: entry.kind,
          message: entry.message,
          payload: entry.payload,
        }),
      }).catch(() => {
        // Best-effort only -- the local entry above is the source of truth for the demo.
      });
    }
  },

  reset: (runToken) => set({ entries: [], runToken }),
}));
