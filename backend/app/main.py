from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import benches, crew, incidents, me, scenarios
from app.core.config import get_settings

settings = get_settings()

app = FastAPI(title=settings.app_name)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(me.router)
app.include_router(scenarios.router)
app.include_router(benches.router)
app.include_router(crew.router)
app.include_router(incidents.router)


@app.get("/health")
def health():
    return {"status": "ok", "app": settings.app_name}
