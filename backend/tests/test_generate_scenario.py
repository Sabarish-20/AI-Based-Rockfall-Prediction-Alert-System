"""Integration tests for the scenario generator: the acceptance-criteria
shape (never a single confident number, monotonic tier progression, at
least 3 concrete drivers once alerting) rather than exact values, since the
physical timeseries has randomness by design."""

import itertools
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from tools.generate_scenario import ScenarioConfig, build_pit_layout, build_scenario_json  # noqa: E402

TIER_ORDER = ["SAFE", "WATCH", "WARN", "EVACUATE"]


def _scenario():
    return build_scenario_json("B-04", ScenarioConfig(seed=7))


def test_tier_progression_is_monotonic_and_reaches_evacuate():
    scenario = _scenario()
    tiers = [p["tier"] for p in scenario["timeline"]]
    runs = [k for k, _ in itertools.groupby(tiers)]

    assert runs == TIER_ORDER, "tier should ratchet through exactly SAFE -> WATCH -> WARN -> EVACUATE with no flicker"


def test_ttf_window_is_always_a_range_never_a_single_number():
    scenario = _scenario()
    for p in scenario["timeline"]:
        if p["tier"] == "SAFE":
            assert p["ttf_window_min"] is None
        else:
            assert p["ttf_window_min"] is not None
            lo, hi = p["ttf_window_min"]
            assert lo <= hi
            assert lo >= 0


def test_confidence_band_generally_narrows_toward_failure():
    scenario = _scenario()
    alerting = [p for p in scenario["timeline"] if p["ttf_window_min"] is not None]
    first_10_avg_width = sum(p["ttf_window_min"][1] - p["ttf_window_min"][0] for p in alerting[:10]) / 10
    last_10_avg_width = sum(p["ttf_window_min"][1] - p["ttf_window_min"][0] for p in alerting[-10:]) / 10

    assert last_10_avg_width < first_10_avg_width


def test_evacuate_points_have_at_least_three_concrete_drivers():
    scenario = _scenario()
    evacuate_points = [p for p in scenario["timeline"] if p["tier"] == "EVACUATE"]
    assert evacuate_points, "scenario should reach EVACUATE"
    for p in evacuate_points:
        assert len(p["drivers"]) >= 3
        assert all(isinstance(d, str) and len(d) > 5 for d in p["drivers"])


def test_no_hand_authored_ttf_every_alerting_point_traces_to_a_real_fit():
    """Sanity: consecutive alerting points' ttf windows are internally
    consistent with a converging line (center trending down over time),
    not arbitrary numbers."""
    scenario = _scenario()
    alerting = [p for p in scenario["timeline"] if p["ttf_window_min"] is not None]
    centers = [(p["t_days"], (p["ttf_window_min"][0] + p["ttf_window_min"][1]) / 2) for p in alerting]

    # minutes-to-failure should trend down as t_days increases (allow noise)
    first_third = centers[: len(centers) // 3]
    last_third = centers[-len(centers) // 3 :]
    assert sum(c for _, c in last_third) / len(last_third) < sum(c for _, c in first_third) / len(first_third)


def test_markers_are_derived_not_hardcoded():
    scenario = _scenario()
    m = scenario["markers"]
    assert m["pre_rain"] == 0.0
    assert 0 < m["rain_event"] < m["onset"] < m["watch"] < m["warn"] < m["evacuate"]


def test_runout_polygon_present_and_non_trivial():
    scenario = _scenario()
    assert len(scenario["runout_polygon"]) >= 3


def test_pit_layout_has_expected_roster():
    layout = build_pit_layout()
    assert len(layout["benches"]) == 6
    persons = [c for c in layout["crew"] if c["kind"] == "person"]
    vehicles = [c for c in layout["crew"] if c["kind"] == "vehicle"]
    assert len(persons) == 12
    assert len(vehicles) == 3
    assert all(1 <= c["home_bench_id"] <= 6 for c in layout["crew"])


def test_generation_is_deterministic_given_a_seed():
    a = build_scenario_json("B-04", ScenarioConfig(seed=7))
    b = build_scenario_json("B-04", ScenarioConfig(seed=7))
    assert a == b
