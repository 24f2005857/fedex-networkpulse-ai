
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Hub


INITIAL_HUBS = [
    {
        "hub_code": "MAA01",
        "name": "Chennai Distribution Hub",
        "city": "Chennai",
        "state": "Tamil Nadu",
    },
    {
        "hub_code": "BLR01",
        "name": "Bengaluru Distribution Hub",
        "city": "Bengaluru",
        "state": "Karnataka",
    },
    {
        "hub_code": "BOM01",
        "name": "Mumbai Distribution Hub",
        "city": "Mumbai",
        "state": "Maharashtra",
    },
    {
        "hub_code": "DEL01",
        "name": "Delhi Distribution Hub",
        "city": "Delhi",
        "state": "Delhi",
    },
]


def seed_hubs(db: Session) -> None:
    for hub_data in INITIAL_HUBS:
        existing = db.scalar(
            select(Hub).where(Hub.hub_code == hub_data["hub_code"])
        )

        if existing is None:
            db.add(Hub(**hub_data))

    db.commit()
