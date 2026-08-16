from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import CurrentUser, get_current_user
from app.db.session import get_db
from app.models.bench import Bench
from app.models.scenario import Scenario
from app.schemas.scenario import ScenarioOut, ScenarioPointOut

router = APIRouter(prefix="/scenarios", tags=["scenarios"])


@router.get("/{bench_code}", response_model=ScenarioOut)
def get_scenario_for_bench(
    bench_code: str,
    db: Session = Depends(get_db),
    user: CurrentUser = Depends(get_current_user),
):
    """
    Full scenario payload for the mobile app's one-time sync. The app caches
    this locally (AsyncStorage) and plays it back offline from then on --
    this endpoint is never called again during a live demo.
    """
    bench = db.scalar(select(Bench).where(Bench.code == bench_code))
    if bench is None:
        raise HTTPException(404, f"No bench with code {bench_code}")

    scenario = db.scalar(select(Scenario).where(Scenario.bench_id == bench.id))
    if scenario is None:
        raise HTTPException(404, f"No scenario generated for bench {bench_code} yet")

    return ScenarioOut(
        id=scenario.id,
        bench_id=bench.id,
        bench_code=bench.code,
        name=scenario.name,
        markers=scenario.markers,
        runout_polygon=bench.runout_polygon,
        timeline=[ScenarioPointOut.from_model(p) for p in scenario.points],
    )
