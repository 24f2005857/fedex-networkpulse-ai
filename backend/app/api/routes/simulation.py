
from uuid import uuid4

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.simulation import (
    ScenarioRequest,
    ScenarioResponse,
)
from app.services.telemetry import generate_telemetry


router = APIRouter(prefix="/simulation", tags=["Simulation"])


@router.post("/scenario", response_model=ScenarioResponse)
def run_scenario(
    request: ScenarioRequest,
    db: Session = Depends(get_db),
):
    generated_events, incidents_created = generate_telemetry(
        db,
        request.scenario_name,
    )

    return ScenarioResponse(
        run_id=str(uuid4()),
        scenario_name=request.scenario_name,
        generated_events=generated_events,
        incidents_created=incidents_created,
        message=(
            "Synthetic scenario completed successfully."
        ),
    )
