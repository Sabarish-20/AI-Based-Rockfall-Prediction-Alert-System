from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import CurrentUser, get_current_user
from app.db.session import get_db
from app.models.crew import CrewAck, CrewMember
from app.schemas.crew import CrewAckIn, CrewAckOut, CrewMemberOut

router = APIRouter(prefix="/crew", tags=["crew"])


@router.get("", response_model=list[CrewMemberOut])
def list_crew(db: Session = Depends(get_db), user: CurrentUser = Depends(get_current_user)):
    return db.scalars(select(CrewMember)).all()


@router.post("/{crew_member_id}/ack", response_model=CrewAckOut)
def acknowledge(
    crew_member_id: int,
    body: CrewAckIn,
    scenario_id: int,
    db: Session = Depends(get_db),
    user: CurrentUser = Depends(get_current_user),
):
    """
    Persists a crew acknowledgement for audit purposes. Best-effort: the
    mobile Crew Status screen already reflects the ack locally/instantly and
    queues this call, so it never blocks the live demo on connectivity.
    """
    member = db.get(CrewMember, crew_member_id)
    if member is None:
        raise HTTPException(404, "Unknown crew member")

    ack = db.scalar(
        select(CrewAck).where(
            CrewAck.crew_member_id == crew_member_id,
            CrewAck.scenario_id == scenario_id,
            CrewAck.run_token == body.run_token,
        )
    )
    if ack is None:
        ack = CrewAck(crew_member_id=crew_member_id, scenario_id=scenario_id, run_token=body.run_token)
        db.add(ack)

    ack.acknowledged = body.acknowledged
    ack.in_runout = body.in_runout
    db.commit()
    db.refresh(ack)
    return ack
