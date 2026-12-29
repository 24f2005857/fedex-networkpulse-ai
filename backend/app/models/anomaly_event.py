from datetime import datetime, timezone

from sqlalchemy import (
    DateTime,
    ForeignKey,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class AnomalyEventRecord(Base):
    __tablename__ = "anomaly_event_records"

    id: Mapped[int] = mapped_column(
        primary_key=True,
        index=True,
    )

    hub_id: Mapped[int] = mapped_column(
        ForeignKey("hubs.id"),
        nullable=False,
        index=True,
    )

    telemetry_event_id: Mapped[int | None] = mapped_column(
        ForeignKey("telemetry_events.id"),
        nullable=True,
        index=True,
    )

    incident_id: Mapped[int | None] = mapped_column(
        ForeignKey("incidents.id"),
        nullable=True,
        index=True,
    )

    event_type: Mapped[str] = mapped_column(
        String(40),
        nullable=False,
        index=True,
    )

    category: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )

    category_label: Mapped[str | None] = mapped_column(
        String(150),
        nullable=True,
    )

    severity: Mapped[str | None] = mapped_column(
        String(30),
        nullable=True,
    )

    breached_metrics: Mapped[list] = mapped_column(
        JSON,
        nullable=False,
        default=list,
    )

    metric_values: Mapped[dict] = mapped_column(
        JSON,
        nullable=False,
        default=dict,
    )

    summary: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
        index=True,
    )