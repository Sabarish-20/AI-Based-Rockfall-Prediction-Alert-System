#!/usr/bin/env python3
"""
Generate a physically-plausible 30-day slope-failure scenario for one bench,
plus the static pit layout (benches, sensor nodes, crew roster).

Usage:
    tools/generate_scenario.py [--bench B-04] [--seed 7] [--out-dir ../mobile/assets] [--seed-db]

Shape (per bench) follows the master prompt exactly:
    { "bench_id", "runout_polygon", "markers", "timeline": [ {...}, ... ] }

Every `tier`, `ttf_window_min`, and `confidence` value is produced by an
actual inverse-velocity linear regression over a trailing window
(app.domain.inverse_velocity) -- never hand-authored. See that module's
docstring for the method (Fukuzono 1985 / Rose & Hungr 2007).
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))  # so `app.*` imports work run standalone

from app.domain.inverse_velocity import (  # noqa: E402
    classify_tier,
    confidence_from_fit,
    fit_inverse_velocity,
    ttf_window_minutes,
)
from tools.pit_fixtures import BENCHES, CREW, MUSTER_POINT, SENSOR_NODES  # noqa: E402

TIER_RANK = {"SAFE": 0, "WATCH": 1, "WARN": 2, "EVACUATE": 3}

# Representative drone-frame checkpoints. Actual image generation happens in
# tools/generate_frames.py; this just assigns each timeline record the
# nearest checkpoint <= its own time, in the frames/ folder shipped with the
# mobile app's assets.
FRAME_CHECKPOINTS = [
    (0.0, "frames/b04_pre_rain.jpg"),
    (18.0, "frames/b04_rain_event.jpg"),
    (19.4, "frames/b04_onset.jpg"),
    (21.5, "frames/b04_watch.jpg"),
    (23.5, "frames/b04_warn.jpg"),
    (24.7, "frames/b04_accelerating.jpg"),
    (24.95, "frames/b04_evacuate.jpg"),
]


def frame_for(t_days: float) -> str:
    chosen = FRAME_CHECKPOINTS[0][1]
    for threshold, asset in FRAME_CHECKPOINTS:
        if t_days >= threshold:
            chosen = asset
    return chosen


class ScenarioConfig:
    def __init__(self, seed: int):
        self.rng = np.random.default_rng(seed)
        self.rain_event_day = 18.0
        self.onset_day = 19.4
        self.tf_true = 25.05  # asymptote of the inverse-velocity model (never actually reached)
        self.background_step = 0.125  # 3h
        self.lag_step = 0.5 / 24  # 30 min
        self.accel_step = 15.0 / (24 * 60)  # 15 min
        self.base_velocity_mm_per_day = 0.06
        self.onset_velocity_mm_per_day = 0.16
        self.regression_window_cap_days = 2.0
        self.evacuate_hold_days = 20.0 / (24 * 60)  # keep ~20 simulated minutes of EVACUATE tail


def simulate_raw_series(cfg: ScenarioConfig) -> list[dict]:
    """Phase 1: simulate the physical timeseries (no tier/TTF yet)."""
    rows: list[dict] = []
    rng = cfg.rng

    # --- background creep: 0 -> rain_event_day ---
    t = 0.0
    displacement = 0.0
    pore_baseline = 34.0
    while t < cfg.rain_event_day:
        v = max(0.01, cfg.base_velocity_mm_per_day + rng.normal(0, 0.015))
        displacement += v * cfg.background_step
        pore = pore_baseline + rng.normal(0, 1.5)
        rainfall = max(0.0, rng.normal(1.0, 0.8))
        ae = max(0.0, 8 + rng.normal(0, 2))
        crack = 2.0 + 0.01 * t + rng.normal(0, 0.03)
        rows.append(
            dict(t_days=round(t, 4), velocity=v, displacement=displacement, pore=pore, rainfall=rainfall, ae=ae, crack=crack)
        )
        t += cfg.background_step

    # --- rain event + lag to onset: rain_event_day -> onset_day ---
    pore_peak = 92.0
    tau = 0.55
    while t < cfg.onset_day:
        v = max(0.01, cfg.base_velocity_mm_per_day + rng.normal(0, 0.015))
        displacement += v * cfg.lag_step
        pore = pore_baseline + (pore_peak - pore_baseline) * (1 - np.exp(-(t - cfg.rain_event_day) / tau)) + rng.normal(0, 1.2)
        dt_from_peak = t - (cfg.rain_event_day + 0.3)
        rainfall = 2.0 + 65.0 * np.exp(-((dt_from_peak / 0.35) ** 2)) + max(0, rng.normal(0, 2))
        ae = max(0.0, 9 + rng.normal(0, 2))
        crack = 2.0 + 0.01 * t + rng.normal(0, 0.03)
        rows.append(
            dict(t_days=round(t, 4), velocity=v, displacement=displacement, pore=pore, rainfall=rainfall, ae=ae, crack=crack)
        )
        t += cfg.lag_step

    # --- acceleration: onset_day -> stop (Fukuzono v(t) = k / (tf - t)) ---
    k = cfg.onset_velocity_mm_per_day * (cfg.tf_true - cfg.onset_day)
    displacement_at_onset = displacement
    crack_at_onset = 2.0 + 0.01 * cfg.onset_day
    evacuate_since: float | None = None

    while True:
        remaining = cfg.tf_true - t
        if remaining <= 0.003:  # guard against blow-up near the asymptote
            break

        v_trend = k / remaining
        v = max(cfg.onset_velocity_mm_per_day * 0.8, v_trend * (1 + rng.normal(0, 0.06)))
        displacement += v * cfg.accel_step

        pore = pore_peak * (1 + 0.06 * (t - cfg.onset_day) / (cfg.tf_true - cfg.onset_day)) + rng.normal(0, 1.0)
        rainfall = max(0.0, 3.0 + rng.normal(0, 1.5))
        ae = max(0.0, 9 + 42 * (displacement - displacement_at_onset) + rng.normal(0, 6))
        crack = crack_at_onset + 0.78 * (displacement - displacement_at_onset) + rng.normal(0, 0.05)

        rows.append(
            dict(t_days=round(t, 4), velocity=v, displacement=displacement, pore=pore, rainfall=rainfall, ae=ae, crack=crack)
        )

        # Peek at whether we've been at EVACUATE-level velocity long enough to stop.
        # (Real tier classification happens in phase 2; this is just a loop bound.)
        ttf_min_estimate = remaining * 24 * 60
        if ttf_min_estimate <= 45:
            evacuate_since = evacuate_since if evacuate_since is not None else t
            if t - evacuate_since >= cfg.evacuate_hold_days:
                break

        t += cfg.accel_step

    return rows


def apply_inverse_velocity_model(rows: list[dict], cfg: ScenarioConfig) -> list[dict]:
    """Phase 2: run the real regression over each point's trailing window."""
    t_arr = np.array([r["t_days"] for r in rows])
    v_arr = np.array([r["velocity"] for r in rows])
    inv_v_arr = 1.0 / v_arr

    running_max_rank = 0
    out = []
    for i, row in enumerate(rows):
        t_now = row["t_days"]
        tier = "SAFE"
        ttf_window = None
        confidence = None
        r2 = 0.0

        if t_now >= cfg.onset_day:
            window_start = max(cfg.onset_day, t_now - cfg.regression_window_cap_days)
            lo = np.searchsorted(t_arr, window_start, side="left")
            hi = i + 1
            if hi - lo >= 4:
                fit = fit_inverse_velocity(t_arr[lo:hi], inv_v_arr[lo:hi])
                r2 = fit.r2
                window = ttf_window_minutes(fit, t_now)
                if window is not None:
                    ttf_window = window
                    center = (window[0] + window[1]) / 2
                    tier = classify_tier(center, in_acceleration=True)
                    confidence = confidence_from_fit(fit)

        # Latch: tier only ratchets up, so a noisy single-point regression
        # blip never flickers the demo backwards mid-playback.
        running_max_rank = max(running_max_rank, TIER_RANK[tier])
        tier = [k for k, v in TIER_RANK.items() if v == running_max_rank][0]

        out.append({**row, "tier": tier, "ttf_window_min": ttf_window, "confidence": confidence, "r2": r2})

    return out


def build_drivers(row: dict, rows_by_t: list[dict], onset_day: float) -> list[str]:
    if row["tier"] == "SAFE":
        return []

    drivers: list[str] = []
    t_now = row["t_days"]

    # pore pressure change over trailing 72h
    idx_72h = None
    for j, r in enumerate(rows_by_t):
        if r["t_days"] >= t_now - 3.0:
            idx_72h = j
            break
    if idx_72h is not None:
        pore_then = rows_by_t[idx_72h]["pore"]
        if pore_then > 1:
            pct = (row["pore"] - pore_then) / pore_then * 100
            if pct > 15:
                drivers.append(f"pore pressure +{pct:.0f}% in 72h")

    if row.get("r2", 0) > 0.75:
        drivers.append(f"1/v linear since day {onset_day:.1f}")

    onset_row = next((r for r in rows_by_t if r["t_days"] >= onset_day), rows_by_t[0])
    if onset_row["crack"] > 0:
        ratio = row["crack"] / onset_row["crack"]
        if ratio >= 1.9:
            drivers.append("crack aperture doubled since onset")
        elif ratio >= 1.3:
            drivers.append(f"crack aperture up {ratio:.1f}x since onset")

    if onset_row["ae"] > 0:
        ratio = row["ae"] / onset_row["ae"]
        if ratio >= 1.8:
            drivers.append(f"acoustic emission rate up {ratio:.1f}x since onset")

    if onset_row["velocity"] > 0:
        ratio = row["velocity"] / onset_row["velocity"]
        if ratio >= 1.5:
            drivers.append(f"displacement rate {ratio:.1f}x since onset")

    return drivers[:5]


def build_scenario_json(bench_code: str, cfg: ScenarioConfig) -> dict:
    bench = next(b for b in BENCHES if b["code"] == bench_code)

    raw = simulate_raw_series(cfg)
    modeled = apply_inverse_velocity_model(raw, cfg)

    timeline = []
    markers = {"pre_rain": 0.0, "rain_event": cfg.rain_event_day, "onset": cfg.onset_day}
    seen_tiers: set[str] = set()

    for row in modeled:
        drivers = build_drivers(row, modeled, cfg.onset_day)
        fos = float(np.clip(1.85 - 0.85 * _progress(row["t_days"], cfg) + cfg.rng.normal(0, 0.03), 0.85, 1.95))
        p_failure = _p_failure(row, cfg)

        point = {
            "t_days": row["t_days"],
            "displacement_mm": round(row["displacement"], 3),
            "velocity_mm_per_day": round(row["velocity"], 4),
            "inv_velocity": round(1.0 / row["velocity"], 4),
            "pore_pressure_kpa": round(row["pore"], 2),
            "rainfall_mm_24h": round(max(0.0, row["rainfall"]), 2),
            "ae_events_per_hr": round(max(0.0, row["ae"]), 1),
            "crack_aperture_mm": round(max(0.0, row["crack"]), 2),
            "tier": row["tier"],
            "ttf_window_min": [round(row["ttf_window_min"][0], 1), round(row["ttf_window_min"][1], 1)] if row["ttf_window_min"] else None,
            "confidence": round(row["confidence"], 2) if row["confidence"] is not None else None,
            "factor_of_safety": round(fos, 2),
            "p_failure": round(p_failure, 3),
            "drivers": drivers,
            "frame_asset": frame_for(row["t_days"]),
        }
        timeline.append(point)

        if row["tier"] not in seen_tiers:
            seen_tiers.add(row["tier"])
            key = {"WATCH": "watch", "WARN": "warn", "EVACUATE": "evacuate"}.get(row["tier"])
            if key:
                markers[key] = row["t_days"]

    return {
        "bench_id": bench["code"],
        "runout_polygon": bench["runout_polygon"],
        "markers": markers,
        "timeline": timeline,
    }


def _progress(t_days: float, cfg: ScenarioConfig) -> float:
    if t_days < cfg.onset_day:
        return 0.0
    return float(np.clip((t_days - cfg.onset_day) / (cfg.tf_true - cfg.onset_day), 0.0, 1.0))


def _p_failure(row: dict, cfg: ScenarioConfig) -> float:
    if row["ttf_window_min"] is None or row["confidence"] is None:
        return float(np.clip(0.02 + 0.01 * _progress(row["t_days"], cfg), 0.0, 0.1))
    center = (row["ttf_window_min"][0] + row["ttf_window_min"][1]) / 2
    return float(np.clip(row["confidence"] * (1 - center / 1440), 0.02, 0.98))


def build_pit_layout() -> dict:
    bench_id_by_code = {b["code"]: i + 1 for i, b in enumerate(BENCHES)}
    return {
        "muster_point": MUSTER_POINT,
        "benches": [
            {
                **{k: v for k, v in b.items()},
                "sensor_nodes": [
                    {k: v for k, v in n.items() if k != "bench_code"}
                    for n in SENSOR_NODES
                    if n["bench_code"] == b["code"]
                ],
            }
            for b in BENCHES
        ],
        "crew": [{**c, "id": i + 1, "home_bench_id": bench_id_by_code[c["home_bench_code"]]} for i, c in enumerate(CREW)],
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--bench", default="B-04")
    parser.add_argument("--seed", type=int, default=7)
    parser.add_argument("--out-dir", default=str(Path(__file__).resolve().parents[2] / "mobile" / "assets"))
    parser.add_argument("--seed-db", action="store_true", help="also load the generated data into Postgres")
    args = parser.parse_args()

    cfg = ScenarioConfig(seed=args.seed)
    scenario = build_scenario_json(args.bench, cfg)
    pit_layout = build_pit_layout()

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    scenario_path = out_dir / f"scenario_bench_{args.bench.lower().replace('-', '')}.json"
    scenario_path.write_text(json.dumps(scenario, indent=2))

    layout_path = out_dir / "pit_layout.json"
    layout_path.write_text(json.dumps(pit_layout, indent=2))

    tiers = [p["tier"] for p in scenario["timeline"]]
    print(f"Wrote {scenario_path} ({len(scenario['timeline'])} points)")
    print(f"Wrote {layout_path}")
    print(f"Markers: {json.dumps(scenario['markers'], indent=2)}")
    print(f"Tier progression sample: {' -> '.join(dict.fromkeys(tiers))}")

    if args.seed_db:
        from tools.seed_db import seed_database

        seed_database(scenario, pit_layout)
        print("Seeded Postgres.")


if __name__ == "__main__":
    main()
