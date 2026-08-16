from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import CurrentUser, get_current_user
from app.db.session import get_db
from app.models.bench import Bench
from app.schemas.bench import BenchOut

router = APIRouter(prefix="/benches", tags=["benches"])


@router.get("", response_model=list[BenchOut])
def list_benches(db: Session = Depends(get_db), user: CurrentUser = Depends(get_current_user)):
    """Pit-wide schematic data for the Pit Map screen (benches + sensor nodes)."""
    return db.scalars(select(Bench)).all()
