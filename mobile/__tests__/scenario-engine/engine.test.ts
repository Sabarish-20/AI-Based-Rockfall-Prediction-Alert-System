import { ScenarioEngine } from '@/scenario-engine';
import type { Tier } from '@/scenario-engine';

import { tinyScenario } from '../fixtures/tinyScenario';

describe('ScenarioEngine', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it('starts at t=0 with SAFE tier', () => {
    const engine = new ScenarioEngine(tinyScenario);
    expect(engine.currentDay).toBe(0);
    expect(engine.getSample().tier).toBe('SAFE');
    expect(engine.isPlaying).toBe(false);
  });

  it('seekToDay clamps within [minDay, maxDay]', () => {
    const engine = new ScenarioEngine(tinyScenario);
    engine.seekToDay(-10);
    expect(engine.currentDay).toBe(0);
    engine.seekToDay(999);
    expect(engine.currentDay).toBe(4);
  });

  it('seekToMarker jumps to a named marker, including the derived t_minus_40', () => {
    const engine = new ScenarioEngine(tinyScenario);
    engine.seekToMarker('warn');
    expect(engine.currentDay).toBe(3);

    engine.seekToMarker('t_minus_40');
    expect(engine.currentDay).toBeCloseTo(4 - 40 / 1440, 6);
  });

  it('forceTier jumps to the first point at or above the requested tier', () => {
    const engine = new ScenarioEngine(tinyScenario);
    engine.forceTier('EVACUATE');
    expect(engine.getSample().tier).toBe('EVACUATE');
    expect(engine.currentDay).toBe(4);
  });

  it('reset returns to t=0, SAFE tier, and stops playback -- instant, no async', () => {
    const engine = new ScenarioEngine(tinyScenario);
    engine.forceTier('EVACUATE');
    engine.play();
    expect(engine.isPlaying).toBe(true);

    engine.reset();
    expect(engine.currentDay).toBe(0);
    expect(engine.getSample().tier).toBe('SAFE');
    expect(engine.isPlaying).toBe(false);
  });

  it('play() advances the virtual clock over real time, scaled by speed', () => {
    const engine = new ScenarioEngine(tinyScenario);
    engine.setSpeed(300); // 300 virtual seconds per real second
    engine.play();

    // 288 real seconds * 300x = 86,400 virtual seconds = 1 virtual day.
    jest.advanceTimersByTime(288_000);

    expect(engine.currentDay).toBeCloseTo(1, 1);
    engine.pause();
  });

  it('stops playing on its own once it reaches the end of the timeline', () => {
    const engine = new ScenarioEngine(tinyScenario);
    engine.setSpeed(300);
    engine.play();

    jest.advanceTimersByTime(4 * 288_000 + 10_000); // well past t=4 (the last point)

    expect(engine.currentDay).toBe(4);
    expect(engine.isPlaying).toBe(false);
  });

  it('fires onTierChange exactly once per transition, in order, with no flicker, while playing through the whole scenario', () => {
    const engine = new ScenarioEngine(tinyScenario);
    const seen: Tier[] = [];
    engine.onTierChange((next) => seen.push(next));

    engine.setSpeed(300);
    engine.play();
    jest.advanceTimersByTime(4 * 288_000 + 10_000);

    expect(seen).toEqual(['WATCH', 'WARN', 'EVACUATE']);
  });

  it('fires onTierChange when seeking directly to a marker (not just during play)', () => {
    const engine = new ScenarioEngine(tinyScenario);
    const seen: Tier[] = [];
    engine.onTierChange((next) => seen.push(next));

    engine.seekToMarker('evacuate');
    expect(seen).toEqual(['EVACUATE']);
  });

  it('notifies sample subscribers on every emitted sample', () => {
    const engine = new ScenarioEngine(tinyScenario);
    const samples: number[] = [];
    const unsubscribe = engine.subscribe((s) => samples.push(s.sampledAtDay));

    engine.seekToDay(2);
    engine.seekToDay(3);
    unsubscribe();
    engine.seekToDay(4);

    expect(samples).toEqual([2, 3]);
  });

  it('unsubscribe stops further notifications', () => {
    const engine = new ScenarioEngine(tinyScenario);
    const calls: Tier[] = [];
    const unsubscribe = engine.onTierChange((next) => calls.push(next));

    engine.seekToMarker('watch');
    unsubscribe();
    engine.seekToMarker('warn');

    expect(calls).toEqual(['WATCH']);
  });
});
