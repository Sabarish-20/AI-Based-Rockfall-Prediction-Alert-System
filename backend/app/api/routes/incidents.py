from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import CurrentUser, get_current_user
from app.db.session import get_db
from app.models.incident import Incident
from app.schemas.incident import IncidentIn, IncidentOut

router = APIRouter(prefix="/incidents", tags=["incidents"])


@router.get("", response_model=list[IncidentOut])
def list_incidents(
    scenario_id: int,
    run_token: str,
    db: Session = Depends(get_db),
    user: CurrentUser = Depends(get_current_user),
):
    return db.scalars(
        select(Incident)
        .where(Incident.scenario_id == scenario_id, Incident.run_token == run_token)
        .order_by(Incident.t_days)
    ).all()


@router.post("", response_model=IncidentOut)
def create_incident(
    body: IncidentIn,
    db: Session = Depends(get_db),
    user: CurrentUser = Depends(get_current_user),
):
    """
    Mobile writes the incident locally first (Incident Log renders instantly,
    offline), then flushes it here best-effort — this is the audit trail /
    DGMS-report source of truth once the phone is back online.
    """
    incident = Incident(**body.model_dump())
    db.add(incident)
    db.commit()
    db.refresh(incident)
    return incident
