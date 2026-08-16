from pydantic import BaseModel, ConfigDict


class SensorNodeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    code: str
    kind: str
    x: float
    y: float
    health: str


class BenchOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    code: str
    name: str
    polygon: list
    runout_polygon: list
    sensor_nodes: list[SensorNodeOut]
