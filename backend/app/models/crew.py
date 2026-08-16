from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class CrewMember(Base):
    __tablename__ = "crew_members"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String, nullable=False)
    kind: Mapped[str] = mapped_column(String, nullable=False, default="person")  # person | vehicle
    role_label: Mapped[str] = mapped_column(String, nullable=False, default="")  # e.g. "Excavator Operator"
    home_bench_id: Mapped[int] = mapped_column(ForeignKey("benches.id"), nullable=False)


class CrewAck(Base):
    """One row per acknowledgement during a scenario playback run."""

    __tablename__ = "crew_acks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    crew_member_id: Mapped[int] = mapped_column(ForeignKey("crew_members.id"), nullable=False)
    scenario_id: Mapped[int] = mapped_column(ForeignKey("scenarios.id"), nullable=False)
    run_token: Mapped[str] = mapped_column(String, nullable=False)  # client-generated id per demo run
    acknowledged: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    in_runout: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    updated_at: Mapped[object] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    crew_member: Mapped["CrewMember"] = relationship()
