
from datetime import datetime, timezone

from sqlalchemy import (
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Investigation(Base):
    __tablename__ = "investigations"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    incident_id: Mapped[int] = mapped_column(
        ForeignKey("incidents.id"),
        nullable=False,
        index=True,
    )

    telemetry_event_id: Mapped[int | None] = mapped_column(
        ForeignKey("telemetry_events.id"),
        nullable=True,
        index=True,
    )

    method: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="standard",
    )

    status: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        default="pending",
    )

    diagnosis: Mapped[str] = mapped_column(
        Text,
        nullable=False,
        default="Investigation pending.",
    )

    confidence: Mapped[float] = mapped_column(
        Float,
        nullable=False,
        default=0.0,
    )

    diagnosis_source: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default="deterministic",
    )

    llm_status: Mapped[str] = mapped_column(
        String(40),
        nullable=False,
        default="not_used",
    )

    llm_model: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )

    llm_explanation: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
