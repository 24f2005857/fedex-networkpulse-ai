
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class HubResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    hub_code: str
    name: str
    city: str
    state: str
    country: str
    timezone: str
    status: str
    created_at: datetime
