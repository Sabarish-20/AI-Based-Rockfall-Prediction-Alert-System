from sqlalchemy import JSON, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class Bench(Base):
    __tablename__ = "benches"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    code: Mapped[str] = mapped_column(String, unique=True, nullable=False)  # e.g. "B-04"
    name: Mapped[str] = mapped_column(String, nullable=False)
    polygon: Mapped[list] = mapped_column(JSON, nullable=False)  # [[x, y], ...] schematic coords, 0-100
    runout_polygon: Mapped[list] = mapped_column(JSON, nullable=False)

    sensor_nodes: Mapped[list["SensorNode"]] = relationship(back_populates="bench")


class SensorNode(Base):
    __tablename__ = "sensor_nodes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    bench_id: Mapped[int] = mapped_column(ForeignKey("benches.id"), nullable=False)
    code: Mapped[str] = mapped_column(String, nullable=False)
    kind: Mapped[str] = mapped_column(String, nullable=False)  # tilt | piezometer | geophone | rain_gauge
    x: Mapped[float] = mapped_column(nullable=False)
    y: Mapped[float] = mapped_column(nullable=False)
    health: Mapped[str] = mapped_column(String, nullable=False, default="online")  # online | degraded | offline

    bench: Mapped["Bench"] = relationship(back_populates="sensor_nodes")
