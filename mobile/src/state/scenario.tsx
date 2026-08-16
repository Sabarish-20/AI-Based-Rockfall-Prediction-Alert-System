import { createContext, useContext, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';

import { backgroundSyncFromBackend, loadLocalScenarioBundle, type PitLayout } from '@/lib/localCache';
import {
  cancelPendingEvacuateNotification,
  fireImmediateEvacuateNotification,
  schedulePendingEvacuateNotification,
} from '@/lib/notifications';
import { findSelfCrewMember } from '@/lib/selfCrew';
import { ScenarioEngine, type ScenarioData, type ScenarioSample } from '@/scenario-engine';

import { useAlertStore } from './alert';
import { useCrewAckStore } from './crew';
import { useIncidentLog } from './incidentLog';
import { useSession } from './session';

interface ScenarioContextValue {
  ready: boolean;
  engine: ScenarioEngine | null;
  sample: ScenarioSample | null;
  pitLayout: PitLayout | null;
  scenario: ScenarioData | null;
  /** True once the signed-in role's crew position falls inside this scenario's at-risk bench. */
  isUserInRunout: boolean;
}

const ScenarioContext = createContext<ScenarioContextValue>({
  ready: false,
  engine: null,
  sample: null,
  pitLayout: null,
  scenario: null,
  isUserInRunout: false,
});

/**
 * Owns the single ScenarioEngine instance for the app's lifetime. Loads
 * from local cache/bundled assets (instant, offline), kicks off a
 * best-effort background sync for next launch, and wires engine tier
 * changes into the incident log + evacuation alert stores.
 */
export function ScenarioProvider({ children }: PropsWithChildren) {
  const engineRef = useRef<ScenarioEngine | null>(null);
  const [ready, setReady] = useState(false);
  const [sample, setSample] = useState<ScenarioSample | null>(null);
  const [pitLayout, setPitLayout] = useState<PitLayout | null>(null);
  const [scenario, setScenario] = useState<ScenarioData | null>(null);
  const role = useSession((s) => s.role);

  useEffect(() => {
    let cancelled = false;

    loadLocalScenarioBundle().then(({ scenario: loadedScenario, pitLayout: loadedLayout }) => {
      if (cancelled) return;

      const engine = new ScenarioEngine(loadedScenario);
      engine.setSpeed(300);
      engineRef.current = engine;
      setScenario(loadedScenario);
      setPitLayout(loadedLayout);
      setSample(engine.getSample());
      setReady(true);

      const runToken = useIncidentLog.getState().runToken;
      useCrewAckStore.setState({ runToken });

      engine.subscribe((s) => setSample(s));

      engine.onTierChange((next, prev, tierSample) => {
        useIncidentLog.getState().add({
          t_days: tierSample.t_days,
          kind: 'tier_change',
          message: `Bench ${loadedScenario.bench_id} tier changed ${prev} -> ${next}`,
          payload: { prev, next, confidence: tierSample.confidence, ttf_window_min: tierSample.ttf_window_min },
        });

        const benchName = loadedLayout.benches.find((b) => b.code === loadedScenario.bench_id)?.name ?? loadedScenario.bench_id;

        if (next === 'WARN') {
          // Pre-schedule at the OS level for the projected wall-clock time,
          // so it still fires if the app gets backgrounded before EVACUATE
          // is reached live (see lib/notifications.ts).
          const evacuateAt = loadedScenario.markers.evacuate ?? engine.maxDay;
          const secondsFromNow = ((evacuateAt - tierSample.t_days) * 86400) / engine.currentSpeed;
          schedulePendingEvacuateNotification(benchName, secondsFromNow);
        }

        if (next === 'EVACUATE') {
          const currentRole = useSession.getState().role;
          const atRiskBenchId = loadedLayout.benches.findIndex((b) => b.code === loadedScenario.bench_id) + 1;
          const homeCrew = findSelfCrewMember(loadedLayout, currentRole);
          const userInRunout = homeCrew ? homeCrew.home_bench_id === atRiskBenchId : true;

          if (userInRunout) {
            useAlertStore.getState().trigger(tierSample);
            useIncidentLog.getState().add({
              t_days: tierSample.t_days,
              kind: 'alert_dispatch',
              message: `Evacuate alert dispatched to crew inside ${loadedScenario.bench_id} runout zone`,
              payload: { bench_id: loadedScenario.bench_id },
            });
            fireImmediateEvacuateNotification(benchName);
          } else {
            cancelPendingEvacuateNotification();
          }
        }
      });

      // Best-effort, never blocks first paint or playback. Once (if) it
      // resolves, the numeric scenario id lets ack/incident flushes target
      // the right backend row -- until then those calls just no-op locally.
      backgroundSyncFromBackend().then((scenarioId) => {
        if (scenarioId != null) {
          useIncidentLog.setState({ scenarioId });
          useCrewAckStore.setState({ scenarioId });
        }
      });
    });

    return () => {
      cancelled = true;
      engineRef.current?.pause();
    };
  }, []);

  const isUserInRunout = useMemo(() => {
    if (!pitLayout || !scenario) return false;
    const atRiskBenchId = pitLayout.benches.findIndex((b) => b.code === scenario.bench_id) + 1;
    const homeCrew = findSelfCrewMember(pitLayout, role);
    return homeCrew ? homeCrew.home_bench_id === atRiskBenchId : false;
  }, [pitLayout, scenario, role]);

  return (
    <ScenarioContext.Provider
      value={{ ready, engine: engineRef.current, sample, pitLayout, scenario, isUserInRunout }}
    >
      {children}
    </ScenarioContext.Provider>
  );
}

export function useScenario(): ScenarioContextValue {
  return useContext(ScenarioContext);
}
