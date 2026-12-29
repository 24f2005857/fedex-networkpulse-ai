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
from app.services.causal_graph import build_causal_graph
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
        "telemetry_event_id": investigation.telemetry_event_id,
        "method": investigation.method,
        "status": investigation.status,
        "diagnosis": investigation.diagnosis,
        "llm_explanation": investigation.llm_explanation,
        "confidence": investigation.confidence,
        "diagnosis_source": investigation.diagnosis_source,
        "llm_status": investigation.llm_status,
        "llm_model": investigation.llm_model,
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
        investigation = run_investigation(
            db,
            incident,
            method="standard",
        )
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
        investigation = run_investigation(
            db,
            incident,
            method="ai",
            commit=False,
        )

        latest_event = db.get(
            TelemetryEvent,
            investigation.telemetry_event_id,
        )

        if latest_event is None:
            raise ValueError(
                "The investigation's source telemetry event is unavailable."
            )

        telemetry = {
            "scan_success_rate": latest_event.scan_success_rate,
            "processing_rate": latest_event.processing_rate,
            "backlog": latest_event.backlog,
        }

        ai_result = run_ai_investigation(telemetry)

        # Authoritative diagnosis remains deterministic.
        investigation.diagnosis = ai_result["diagnosis"]
        investigation.confidence = ai_result["confidence"]
        investigation.status = "completed"

        # Store supplementary LLM output separately.
        investigation.llm_explanation = ai_result.get(
            "llm_explanation"
        )

        investigation.diagnosis_source = (
            ai_result.get("diagnosis_source")
            or "deterministic"
        )

        investigation.llm_status = (
            ai_result.get("llm_status")
            or "unavailable_or_invalid"
        )

        investigation.llm_model = ai_result.get("llm_model")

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
    "/investigations/{investigation_id}/graph",
)
def get_investigation_graph(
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

    if investigation.telemetry_event_id is None:
        raise HTTPException(
            status_code=422,
            detail="Investigation has no source telemetry event.",
        )

    telemetry_event = db.get(
        TelemetryEvent,
        investigation.telemetry_event_id,
    )

    if telemetry_event is None:
        raise HTTPException(
            status_code=422,
            detail="Source telemetry event is unavailable.",
        )

    hypotheses = db.scalars(
        select(Hypothesis)
        .where(
            Hypothesis.investigation_id == investigation.id
        )
        .order_by(Hypothesis.confidence.desc())
    ).all()

    telemetry = {
        "scan_success_rate": telemetry_event.scan_success_rate,
        "processing_rate": telemetry_event.processing_rate,
        "backlog": telemetry_event.backlog,
    }

    hypothesis_data = [
        {
            "name": item.name,
            "confidence": item.confidence,
            "supported": item.is_supported,
            "reason": item.rationale,
        }
        for item in hypotheses
    ]

    graph = build_causal_graph(
        telemetry=telemetry,
        hypotheses=hypothesis_data,
        event_id=telemetry_event.id,
        incident_id=investigation.incident_id,
    )

    graph["investigation_id"] = investigation.id
    graph["investigation_method"] = investigation.method

    return graph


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