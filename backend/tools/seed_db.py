"""Load a generated scenario + pit layout into Postgres. Called by
generate_scenario.py --seed-db, or standalone once you have DATABASE_URL
pointed at your Supabase project's Postgres."""

from __future__ import annotations

from app.db.session import Base, SessionLocal, engine
from app.models.bench import Bench, SensorNode
from app.models.crew import CrewMember
from app.models.scenario import Scenario, ScenarioPoint


def seed_database(scenario: dict, pit_layout: dict) -> None:
    Base.metadata.create_all(bind=engine)  # no-op if `alembic upgrade head` already ran
    db = SessionLocal()
    try:
        bench_by_code: dict[str, Bench] = {}
        for b in pit_layout["benches"]:
            bench = db.query(Bench).filter_by(code=b["code"]).one_or_none()
            if bench is None:
                bench = Bench(code=b["code"], name=b["name"], polygon=b["polygon"], runout_polygon=b["runout_polygon"])
                db.add(bench)
                db.flush()
            bench_by_code[b["code"]] = bench

            for n in b["sensor_nodes"]:
                exists = db.query(SensorNode).filter_by(bench_id=bench.id, code=n["code"]).one_or_none()
                if exists is None:
                    db.add(SensorNode(bench_id=bench.id, code=n["code"], kind=n["kind"], x=n["x"], y=n["y"], health=n["health"]))

        # crew home_bench_id in pit_layout is already resolved to an id local to that
        # payload (1-indexed by BENCHES order); map it back through bench_by_code order.
        benches_in_order = list(bench_by_code.values())
        for c in pit_layout["crew"]:
            exists = db.query(CrewMember).filter_by(name=c["name"]).one_or_none()
            if exists is not None:
                continue
            bench = benches_in_order[c["home_bench_id"] - 1]
            db.add(CrewMember(name=c["name"], kind=c["kind"], role_label=c["role_label"], home_bench_id=bench.id))

        db.flush()

        bench = bench_by_code[scenario["bench_id"]]
        db_scenario = db.query(Scenario).filter_by(bench_id=bench.id).one_or_none()
        if db_scenario is None:
            db_scenario = Scenario(bench_id=bench.id, markers=scenario["markers"])
            db.add(db_scenario)
        else:
            db_scenario.markers = scenario["markers"]
        # Ensure the runout polygon on the bench matches the scenario file.
        bench.runout_polygon = scenario["runout_polygon"]
        db.flush()

        db.query(ScenarioPoint).filter_by(scenario_id=db_scenario.id).delete()
        for p in scenario["timeline"]:
            window = p.get("ttf_window_min")
            db.add(
                ScenarioPoint(
                    scenario_id=db_scenario.id,
                    t_days=p["t_days"],
                    displacement_mm=p["displacement_mm"],
                    velocity_mm_per_day=p["velocity_mm_per_day"],
                    inv_velocity=p["inv_velocity"],
                    pore_pressure_kpa=p["pore_pressure_kpa"],
                    rainfall_mm_24h=p["rainfall_mm_24h"],
                    ae_events_per_hr=p["ae_events_per_hr"],
                    crack_aperture_mm=p["crack_aperture_mm"],
                    tier=p["tier"],
                    ttf_window_min_low=window[0] if window else None,
                    ttf_window_min_high=window[1] if window else None,
                    confidence=p["confidence"],
                    factor_of_safety=p["factor_of_safety"],
                    p_failure=p["p_failure"],
                    drivers=p["drivers"],
                    frame_asset=p["frame_asset"],
                )
            )

        db.commit()
    finally:
        db.close()
