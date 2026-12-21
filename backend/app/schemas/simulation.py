
from typing import Literal

from pydantic import BaseModel


class ScenarioRequest(BaseModel):
    scenario_name: Literal["normal", "scanning_failure"]


class ScenarioResponse(BaseModel):
    run_id: str
    scenario_name: str
    generated_events: int
    incidents_created: int
    message: str

