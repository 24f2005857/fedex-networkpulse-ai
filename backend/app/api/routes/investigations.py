
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    EvidenceRecord,
    Hypothesis,
    Incident,
    Investigation,
    TelemetryEvent,
)
from app.schemas.investigation import InvestigationResponse
from app.services.investigation import run_investigation
from app.agents.investigation_graph import run_ai_investigation


router = APIRouter(tags=["Investigations"])


def serialize_investigation(
    db: Session,
    investigation: Investigation,
) -> dict:
    evidence = db.scalars(
        select(EvidenceRecord)
        .where(
            EvidenceRecord.investigation_id == investigation.id
        )
        .order_by(EvidenceRecord.id)
    ).all()

    hypotheses = db.scalars(
        select(Hypothesis)
        .where(
            Hypothesis.investigation_id == investigation.id
        )
        .order_by(Hypothesis.confidence.desc())
    ).all()

    return {
        "id": investigation.id,
        "incident_id": investigation.incident_id,
        "status": investigation.status,
        "diagnosis": investigation.diagnosis,
        "confidence": investigation.confidence,
        "created_at": investigation.created_at,
        "evidence": evidence,
        "hypotheses": hypotheses,
    }


@router.post(
    "/incidents/{incident_id}/investigate",
    response_model=InvestigationResponse,
)
def investigate_incident(
    incident_id: int,
    db: Session = Depends(get_db),
):
    incident = db.get(Incident, incident_id)

    if incident is None:
        raise HTTPException(
            status_code=404,
            detail="Incident not found.",
        )

    try:
        investigation = run_investigation(db, incident)
    except ValueError as error:
        raise HTTPException(
            status_code=422,
            detail=str(error),
        ) from error

    return serialize_investigation(db, investigation)


@router.post(
    "/incidents/{incident_id}/ai-investigate",
    response_model=InvestigationResponse,
)
def ai_investigate_incident(
    incident_id: int,
    db: Session = Depends(get_db),
):
    incident = db.get(Incident, incident_id)

    if incident is None:
        raise HTTPException(
            status_code=404,
            detail="Incident not found.",
        )

    try:
        # Create or reuse the existing investigation.
        investigation = run_investigation(db, incident)

        # Retrieve the latest telemetry for this incident's hub.
        latest_event = None

        if incident.latest_event_id is not None:
            latest_event = db.get(
                TelemetryEvent,
                incident.latest_event_id,
            )

        if latest_event is None:
            latest_event = db.scalar(
                select(TelemetryEvent)
                .where(
                    TelemetryEvent.hub_id == incident.hub_id
                )
                .order_by(TelemetryEvent.timestamp.desc())
                .limit(1)
            )

        if latest_event is None:
            raise ValueError(
                "No telemetry events are available for this incident."
            )

        telemetry = {
            "scan_success_rate": latest_event.scan_success_rate,
            "processing_rate": latest_event.processing_rate,
            "backlog": latest_event.backlog,
        }

        # Execute the LangGraph and Ollama workflow.
        ai_result = run_ai_investigation(telemetry)

        # Save the AI-generated diagnosis.
        investigation.diagnosis = ai_result["diagnosis"]
        investigation.confidence = ai_result["confidence"]
        investigation.status = "completed"

        # Update existing hypothesis records.
        existing_hypotheses = db.scalars(
            select(Hypothesis).where(
                Hypothesis.investigation_id == investigation.id
            )
        ).all()

        hypothesis_lookup = {
            item["name"]: item
            for item in ai_result["hypotheses"]
        }

        for hypothesis in existing_hypotheses:
            result = hypothesis_lookup.get(hypothesis.name)

            if result is not None:
                hypothesis.confidence = result["confidence"]
                hypothesis.is_supported = result["supported"]
                hypothesis.rationale = result["reason"]

        db.commit()
        db.refresh(investigation)

    except ValueError as error:
        db.rollback()
        raise HTTPException(
            status_code=422,
            detail=str(error),
        ) from error

    except RuntimeError as error:
        db.rollback()
        raise HTTPException(
            status_code=503,
            detail=f"AI investigation service unavailable: {error}",
        ) from error

    except Exception:
        db.rollback()
        raise

    return serialize_investigation(db, investigation)


@router.get(
    "/investigations/{investigation_id}",
    response_model=InvestigationResponse,
)
def get_investigation(
    investigation_id: int,
    db: Session = Depends(get_db),
):
    investigation = db.get(
        Investigation,
        investigation_id,
    )

    if investigation is None:
        raise HTTPException(
            status_code=404,
            detail="Investigation not found.",
        )

    return serialize_investigation(db, investigation)
