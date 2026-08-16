from sqlalchemy import JSON, DateTime, ForeignKey, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.session import Base


class Incident(Base):
    """Auto-generated audit-trail entry: tier change, alert dispatch, acknowledgement."""

    __tablename__ = "incidents"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    scenario_id: Mapped[int] = mapped_column(ForeignKey("scenarios.id"), nullable=False)
    run_token: Mapped[str] = mapped_column(String, nullable=False)
    t_days: Mapped[float] = mapped_column(nullable=False)  # scenario virtual-clock time the event occurred at
    kind: Mapped[str] = mapped_column(String, nullable=False)  # tier_change | alert_dispatch | acknowledgement
    message: Mapped[str] = mapped_column(String, nullable=False)
    payload: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    created_at: Mapped[object] = mapped_column(DateTime(timezone=True), server_default=func.now())
