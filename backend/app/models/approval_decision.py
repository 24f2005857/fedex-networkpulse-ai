from datetime import datetime, timezone

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class ApprovalDecisionRecord(Base):
    __tablename__ = "approval_decision_records"

    __table_args__ = (
        CheckConstraint(
            "decision IN "
            "('approved', 'rejected', 'changes_requested')",
            name="ck_approval_decision",
        ),
    )

    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
    )

    package_id: Mapped[str] = mapped_column(
        ForeignKey("approval_packages.id"),
        nullable=False,
        index=True,
    )

    decision: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    reviewer: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )

    comment: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
        index=True,
    )