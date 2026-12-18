
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.api.routes import hubs
from app.database import Base, SessionLocal, engine
from app.models import Hub  # Ensures models are registered
from app.services.seed import seed_hubs


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)

    with SessionLocal() as db:
        seed_hubs(db)

    yield


app = FastAPI(
    title="FedEx NetworkPulse AI",
    description=(
        "Agentic AI for cross-system incident investigation "
        "and operational root-cause diagnosis."
    ),
    version="0.1.0",
    lifespan=lifespan,
)

app.include_router(hubs.router, prefix="/api")


@app.get("/api/health", tags=["System"])
def health_check():
    return {
        "status": "healthy",
        "service": "FedEx NetworkPulse AI",
        "version": "0.1.0",
    }


@app.get("/", include_in_schema=False)
def root():
    return {"message": "NetworkPulse AI backend is running"}
