from pydantic import BaseModel, ConfigDict


class IncidentIn(BaseModel):
    scenario_id: int
    run_token: str
    t_days: float
    kind: str
    message: str
    payload: dict = {}


class IncidentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    scenario_id: int
    run_token: str
    t_days: float
    kind: str
    message: str
    payload: dict
