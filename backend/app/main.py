from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.api.routes import (
    events,
    hubs,
    incidents,
    investigations,
    simulation,
    approvals,
)
from app.database import (
    Base,
    SessionLocal,
    engine,
    migrate_sqlite_schema,
)
from app.models import (
    Hub,
    TelemetryEvent,
    Incident,
    Investigation,
    EvidenceRecord,
    Hypothesis,
    ApprovalPackage,
    ApprovalDecisionRecord,
)
from app.services.seed import seed_hubs


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    migrate_sqlite_schema()

    with SessionLocal() as db:
        seed_hubs(db)

    yield


app = FastAPI(
    title="FedEx NetworkPulse AI",
    description=(
        "Synthetic logistics network monitoring, anomaly detection, "
        "evidence-based incident investigation and human-reviewed "
        "remediation recommendations."
    ),
    version="0.4.0",
    lifespan=lifespan,
)

app.include_router(hubs.router, prefix="/api")
app.include_router(events.router, prefix="/api")
app.include_router(incidents.router, prefix="/api")
app.include_router(simulation.router, prefix="/api")
app.include_router(investigations.router, prefix="/api")
app.include_router(approvals.router, prefix="/api")


@app.get("/api/health", tags=["System"])
def health_check():
    return {
        "status": "healthy",
        "service": "FedEx NetworkPulse AI",
        "version": "0.4.0",
    }


@app.get("/", include_in_schema=False)
def root():
    return {
        "message": "NetworkPulse AI backend is running"
    }
