from pydantic import BaseModel, ConfigDict


class CrewMemberOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    kind: str
    role_label: str
    home_bench_id: int


class CrewAckIn(BaseModel):
    run_token: str
    in_runout: bool = True
    acknowledged: bool = True


class CrewAckOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    crew_member_id: int
    run_token: str
    acknowledged: bool
    in_runout: bool
