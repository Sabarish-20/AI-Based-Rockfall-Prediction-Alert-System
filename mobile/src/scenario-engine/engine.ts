import { sampleTimeline } from './interpolate';
import type { MarkerName, ScenarioData, ScenarioSample, Speed, Tier } from './types';

const TIER_RANK: Record<Tier, number> = { SAFE: 0, WATCH: 1, WARN: 2, EVACUATE: 3 };
const TICK_MS = 250; // internal clock resolution

export type SampleListener = (sample: ScenarioSample) => void;
export type TierChangeListener = (next: Tier, prev: Tier, sample: ScenarioSample) => void;

/**
 * Drives scenario playback from a virtual clock. Pure state machine, no UI
 * or React dependency (uses only setInterval/Date, both available in the RN
 * JS runtime) -- unit-testable with Jest fake timers, and reusable from any
 * screen/store without coupling to a particular render layer.
 */
export class ScenarioEngine {
  private readonly data: ScenarioData;
  private tDays = 0;
  private speed: Speed = 60;
  private playing = false;
  private timer: ReturnType<typeof setInterval> | null = null;
  private lastTickMs = 0;
  private lastTier: Tier = 'SAFE';

  private readonly sampleListeners = new Set<SampleListener>();
  private readonly tierListeners = new Set<TierChangeListener>();

  constructor(data: ScenarioData) {
    if (data.timeline.length === 0) throw new Error('ScenarioEngine: empty timeline');
    this.data = data;
  }

  get markers(): Record<string, number> {
    return this.data.markers;
  }

  get minDay(): number {
    return this.data.timeline[0].t_days;
  }

  get maxDay(): number {
    return this.data.timeline[this.data.timeline.length - 1].t_days;
  }

  get currentDay(): number {
    return this.tDays;
  }

  get isPlaying(): boolean {
    return this.playing;
  }

  get currentSpeed(): Speed {
    return this.speed;
  }

  get runoutPolygon(): [number, number][] {
    return this.data.runout_polygon;
  }

  getSample(): ScenarioSample {
    return sampleTimeline(this.data.timeline, this.tDays);
  }

  subscribe(fn: SampleListener): () => void {
    this.sampleListeners.add(fn);
    return () => this.sampleListeners.delete(fn);
  }

  onTierChange(fn: TierChangeListener): () => void {
    this.tierListeners.add(fn);
    return () => this.tierListeners.delete(fn);
  }

  play(): void {
    if (this.playing) return;
    this.playing = true;
    this.lastTickMs = Date.now();
    this.timer = setInterval(() => this.tick(), TICK_MS);
  }

  pause(): void {
    this.playing = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  setSpeed(speed: Speed): void {
    this.speed = speed;
  }

  /** Full reset to t=0, playback stopped -- must be instant, no network/DB round trip. */
  reset(): void {
    this.pause();
    this.tDays = this.minDay;
    this.lastTier = 'SAFE';
    this.emitSample();
  }

  seekToDay(t: number): void {
    this.tDays = Math.min(this.maxDay, Math.max(this.minDay, t));
    this.emitSample();
  }

  seekToMarker(name: MarkerName): void {
    const t = this.resolveMarker(name);
    if (t !== undefined) this.seekToDay(t);
  }

  /** Demo Control "force-trigger any tier": jump to the first timeline point at/above that tier. */
  forceTier(tier: Tier): void {
    const point = this.data.timeline.find((p) => TIER_RANK[p.tier] >= TIER_RANK[tier]);
    if (point) this.seekToDay(point.t_days);
  }

  private resolveMarker(name: MarkerName): number | undefined {
    if (name === 't_minus_40') {
      const evac = this.data.markers.evacuate;
      return evac !== undefined ? evac - 40 / 1440 : undefined;
    }
    return this.data.markers[name];
  }

  private tick(): void {
    const now = Date.now();
    const dtRealSeconds = (now - this.lastTickMs) / 1000;
    this.lastTickMs = now;

    const dtDays = (dtRealSeconds * this.speed) / 86400;
    this.tDays = Math.min(this.tDays + dtDays, this.maxDay);

    this.emitSample();

    if (this.tDays >= this.maxDay) this.pause();
  }

  private emitSample(): void {
    const sample = this.getSample();
    for (const fn of this.sampleListeners) fn(sample);

    if (sample.tier !== this.lastTier) {
      const prev = this.lastTier;
      this.lastTier = sample.tier;
      for (const fn of this.tierListeners) fn(sample.tier, prev, sample);
    }
  }
}
