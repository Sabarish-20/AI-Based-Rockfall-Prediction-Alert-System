from sqlalchemy import JSON, DateTime, Float, ForeignKey, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class Scenario(Base):
    __tablename__ = "scenarios"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    bench_id: Mapped[int] = mapped_column(ForeignKey("benches.id"), nullable=False)
    name: Mapped[str] = mapped_column(String, nullable=False, default="30-day slope failure event")
    markers: Mapped[dict] = mapped_column(JSON, nullable=False)  # {"pre_rain": 0, "rain_event": 18.0, ...}
    generated_at: Mapped[object] = mapped_column(DateTime(timezone=True), server_default=func.now())

    bench: Mapped["Bench"] = relationship()
    points: Mapped[list["ScenarioPoint"]] = relationship(
        back_populates="scenario", order_by="ScenarioPoint.t_days"
    )


class ScenarioPoint(Base):
    __tablename__ = "scenario_points"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    scenario_id: Mapped[int] = mapped_column(ForeignKey("scenarios.id"), nullable=False)

    t_days: Mapped[float] = mapped_column(Float, nullable=False)
    displacement_mm: Mapped[float] = mapped_column(Float, nullable=False)
    velocity_mm_per_day: Mapped[float] = mapped_column(Float, nullable=False)
    inv_velocity: Mapped[float] = mapped_column(Float, nullable=False)
    pore_pressure_kpa: Mapped[float] = mapped_column(Float, nullable=False)
    rainfall_mm_24h: Mapped[float] = mapped_column(Float, nullable=False)
    ae_events_per_hr: Mapped[float] = mapped_column(Float, nullable=False)
    crack_aperture_mm: Mapped[float] = mapped_column(Float, nullable=False)
    tier: Mapped[str] = mapped_column(String, nullable=False)  # SAFE | WATCH | WARN | EVACUATE
    ttf_window_min_low: Mapped[float | None] = mapped_column(Float, nullable=True)
    ttf_window_min_high: Mapped[float | None] = mapped_column(Float, nullable=True)
    confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
    factor_of_safety: Mapped[float] = mapped_column(Float, nullable=False)
    p_failure: Mapped[float] = mapped_column(Float, nullable=False)
    drivers: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    frame_asset: Mapped[str | None] = mapped_column(String, nullable=True)

    scenario: Mapped["Scenario"] = relationship(back_populates="points")
