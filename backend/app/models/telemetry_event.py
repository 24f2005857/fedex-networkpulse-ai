
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class TelemetryEvent(Base):
    __tablename__ = "telemetry_events"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)

    hub_id: Mapped[int] = mapped_column(
        ForeignKey("hubs.id"),
        nullable=False,
        index=True,
    )

    scan_success_rate: Mapped[float] = mapped_column(
        Float, nullable=False
    )

    processing_rate: Mapped[float] = mapped_column(
        Float, nullable=False
    )

    backlog: Mapped[int] = mapped_column(
        Integer, nullable=False
    )

    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
        index=True,
    )

    is_anomaly: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
    )
