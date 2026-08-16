from pydantic import BaseModel, ConfigDict


class ScenarioPointOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    t_days: float
    displacement_mm: float
    velocity_mm_per_day: float
    inv_velocity: float
    pore_pressure_kpa: float
    rainfall_mm_24h: float
    ae_events_per_hr: float
    crack_aperture_mm: float
    tier: str
    ttf_window_min: list[float] | None = None
    confidence: float | None = None
    factor_of_safety: float
    p_failure: float
    drivers: list[str]
    frame_asset: str | None = None

    @staticmethod
    def from_model(p) -> "ScenarioPointOut":
        window = None
        if p.ttf_window_min_low is not None and p.ttf_window_min_high is not None:
            window = [p.ttf_window_min_low, p.ttf_window_min_high]
        return ScenarioPointOut(
            t_days=p.t_days,
            displacement_mm=p.displacement_mm,
            velocity_mm_per_day=p.velocity_mm_per_day,
            inv_velocity=p.inv_velocity,
            pore_pressure_kpa=p.pore_pressure_kpa,
            rainfall_mm_24h=p.rainfall_mm_24h,
            ae_events_per_hr=p.ae_events_per_hr,
            crack_aperture_mm=p.crack_aperture_mm,
            tier=p.tier,
            ttf_window_min=window,
            confidence=p.confidence,
            factor_of_safety=p.factor_of_safety,
            p_failure=p.p_failure,
            drivers=p.drivers,
            frame_asset=p.frame_asset,
        )


class ScenarioOut(BaseModel):
    id: int
    bench_id: int
    bench_code: str
    name: str
    markers: dict
    runout_polygon: list
    timeline: list[ScenarioPointOut]
