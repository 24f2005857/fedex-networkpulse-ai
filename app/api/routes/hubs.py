
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Hub
from app.schemas.hub import HubResponse

router = APIRouter(prefix="/hubs", tags=["Hubs"])


@router.get("", response_model=list[HubResponse])
def get_hubs(db: Session = Depends(get_db)):
    statement = select(Hub).order_by(Hub.id)
    return db.scalars(statement).all()
