
from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Incident(Base):
    __tablename__ = "incidents"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)

    incident_key: Mapped[str] = mapped_column(
        String(100),
        unique=True,
        nullable=False,
        index=True,
    )

    hub_id: Mapped[int] = mapped_column(
        ForeignKey("hubs.id"),
        nullable=False,
        index=True,
    )

    latest_event_id: Mapped[int | None] = mapped_column(
        ForeignKey("telemetry_events.id"),
        nullable=True,
    )

    title: Mapped[str] = mapped_column(
        String(200), nullable=False
    )

    summary: Mapped[str] = mapped_column(
        Text, nullable=False
    )

    severity: Mapped[str] = mapped_column(
        String(20), default="medium", nullable=False
    )

    status: Mapped[str] = mapped_column(
        String(20), default="open", nullable=False
    )

    detected_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
