from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.api.routes import (
    events,
    hubs,
    incidents,
    investigations,
    simulation,
    approvals,
    anomaly_events,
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
    InvestigationAuditRecord,
    ApprovalPackage,
    ApprovalDecisionRecord,
    AnomalyEventRecord,
)
from app.services.seed import seed_hubs


APP_VERSION = "0.4.0"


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
        "Synthetic logistics network monitoring, anomaly detection "
        "and evidence-based incident investigation prototype."
    ),
    version=APP_VERSION,
    lifespan=lifespan,
)

app.include_router(hubs.router, prefix="/api")
app.include_router(events.router, prefix="/api")
app.include_router(incidents.router, prefix="/api")
app.include_router(simulation.router, prefix="/api")
app.include_router(investigations.router, prefix="/api")
app.include_router(approvals.router, prefix="/api")
app.include_router(anomaly_events.router, prefix="/api")


@app.get("/api/health", tags=["System"])
def health_check():
    return {
        "status": "healthy",
        "service": "FedEx NetworkPulse AI",
        "version": APP_VERSION,
    }


@app.get("/", include_in_schema=False)
def root():
    return {
        "message": "NetworkPulse AI backend is running"
    }