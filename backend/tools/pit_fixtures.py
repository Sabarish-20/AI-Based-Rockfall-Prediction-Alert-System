"""
Static pit layout: benches, sensor nodes, and the crew roster (12 personnel +
3 vehicles). This doesn't change per demo run, unlike the scenario event --
it's the fixed "world" the scenario plays out in.

Schematic coordinates are on a flat 0-100 x/y grid (top-down pit view), not
real-world geo coordinates -- matches the master prompt's "bundled static
schematic ... not a live map tile provider".
"""

from __future__ import annotations

BENCHES = [
    {
        "code": "B-01",
        "name": "Bench 01 — North Wall",
        "polygon": [[5, 5], [30, 5], [28, 22], [5, 20]],
        "runout_polygon": [],
    },
    {
        "code": "B-02",
        "name": "Bench 02 — North-East Wall",
        "polygon": [[32, 5], [58, 5], [55, 22], [30, 22]],
        "runout_polygon": [],
    },
    {
        "code": "B-03",
        "name": "Bench 03 — East Wall",
        "polygon": [[60, 8], [85, 10], [82, 30], [58, 28]],
        "runout_polygon": [],
    },
    {
        # The at-risk bench for this demo's scenario.
        "code": "B-04",
        "name": "Bench 04 — South-East Wall",
        "polygon": [[55, 32], [82, 34], [80, 55], [52, 52]],
        "runout_polygon": [[50, 50], [83, 53], [88, 72], [46, 70]],
    },
    {
        "code": "B-05",
        "name": "Bench 05 — South Wall",
        "polygon": [[22, 55], [50, 52], [48, 74], [20, 76]],
        "runout_polygon": [],
    },
    {
        "code": "B-06",
        "name": "Bench 06 — West Wall",
        "polygon": [[3, 25], [26, 24], [24, 68], [3, 66]],
        "runout_polygon": [],
    },
]

SENSOR_NODES = [
    {"bench_code": "B-01", "code": "N-101", "kind": "tilt", "x": 12, "y": 12, "health": "online"},
    {"bench_code": "B-02", "code": "N-201", "kind": "tilt", "x": 42, "y": 12, "health": "online"},
    {"bench_code": "B-03", "code": "N-301", "kind": "geophone", "x": 70, "y": 18, "health": "online"},
    {"bench_code": "B-04", "code": "N-401", "kind": "tilt", "x": 60, "y": 38, "health": "online"},
    {"bench_code": "B-04", "code": "N-402", "kind": "piezometer", "x": 68, "y": 42, "health": "online"},
    {"bench_code": "B-04", "code": "N-403", "kind": "geophone", "x": 75, "y": 46, "health": "degraded"},
    {"bench_code": "B-04", "code": "N-404", "kind": "rain_gauge", "x": 63, "y": 48, "health": "online"},
    {"bench_code": "B-05", "code": "N-501", "kind": "tilt", "x": 32, "y": 62, "health": "online"},
    {"bench_code": "B-06", "code": "N-601", "kind": "tilt", "x": 14, "y": 45, "health": "offline"},
]

CREW = [
    {"name": "Rakesh K.", "kind": "person", "role_label": "Excavator Operator, Crew B", "home_bench_code": "B-04"},
    {"name": "Manoj T.", "kind": "person", "role_label": "Haul Truck Driver", "home_bench_code": "B-04"},
    {"name": "Suresh P.", "kind": "person", "role_label": "Driller", "home_bench_code": "B-04"},
    {"name": "Anita R.", "kind": "person", "role_label": "Blast Crew", "home_bench_code": "B-04"},
    {"name": "Vikram S.", "kind": "person", "role_label": "Loader Operator", "home_bench_code": "B-03"},
    {"name": "Farhan A.", "kind": "person", "role_label": "Surveyor", "home_bench_code": "B-03"},
    {"name": "Deepak N.", "kind": "person", "role_label": "Haul Truck Driver", "home_bench_code": "B-02"},
    {"name": "Priya M.", "kind": "person", "role_label": "Geotechnical Tech", "home_bench_code": "B-05"},
    {"name": "Karan V.", "kind": "person", "role_label": "Driller", "home_bench_code": "B-01"},
    {"name": "Imran K.", "kind": "person", "role_label": "Loader Operator", "home_bench_code": "B-06"},
    {"name": "Ramesh D.", "kind": "person", "role_label": "Maintenance", "home_bench_code": "B-02"},
    {"name": "S. Menon", "kind": "person", "role_label": "Safety Officer", "home_bench_code": "B-04"},
    {"name": "Excavator EX-12", "kind": "vehicle", "role_label": "Excavator", "home_bench_code": "B-04"},
    {"name": "Haul Truck HT-07", "kind": "vehicle", "role_label": "Haul Truck", "home_bench_code": "B-04"},
    {"name": "Drill Rig DR-03", "kind": "vehicle", "role_label": "Drill Rig", "home_bench_code": "B-03"},
]

MUSTER_POINT = {"name": "Muster Point Alpha", "x": 15, "y": 85, "direction": "north-west, away from the pit rim"}
