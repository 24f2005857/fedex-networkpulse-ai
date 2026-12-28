from uuid import uuid4
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import PlainTextResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    ApprovalPackage,
    ApprovalDecisionRecord,
)
from app.schemas.approval import (
    ApprovalPackageResponse,
    ApprovalPackageCreateRequest,
    ApprovalDecisionRequest,
    ApprovalDecisionResponse,
    ApprovalHistoryResponse,
)
from app.services.approval import (
    generate_approval_package,
    serialize_approval_package,
)


router = APIRouter(tags=["Approval Packages"])


def _get_package(db: Session, package_id: str) -> ApprovalPackage:
    package = db.get(ApprovalPackage, package_id)

    if package is None:
        raise HTTPException(
            status_code=404,
            detail="Approval package not found.",
        )

    return package


@router.post(
    "/incidents/{incident_id}/approval-packages",
    response_model=ApprovalPackageResponse,
)
def create_approval_package(
    incident_id: int,
    request: ApprovalPackageCreateRequest,
    db: Session = Depends(get_db),
):
    try:
        package = generate_approval_package(
            db=db,
            incident_id=incident_id,
            investigation_id=request.investigation_id,
        )
    except LookupError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc),
        ) from exc
    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        ) from exc

    return serialize_approval_package(db, package)


@router.get(
    "/incidents/{incident_id}/approval-packages",
    response_model=list[ApprovalPackageResponse],
)
def list_incident_approval_packages(
    incident_id: int,
    db: Session = Depends(get_db),
):
    packages = (
        db.query(ApprovalPackage)
        .filter(ApprovalPackage.incident_id == incident_id)
        .order_by(ApprovalPackage.created_at.desc())
        .all()
    )

    return [
        serialize_approval_package(db, package)
        for package in packages
    ]


@router.get(
    "/approval-packages/{package_id}",
    response_model=ApprovalPackageResponse,
)
def get_approval_package(
    package_id: str,
    db: Session = Depends(get_db),
):
    package = _get_package(db, package_id)
    return serialize_approval_package(db, package)


@router.post(
    "/approval-packages/{package_id}/decisions",
    response_model=ApprovalDecisionResponse,
)
def record_approval_decision(
    package_id: str,
    request: ApprovalDecisionRequest,
    db: Session = Depends(get_db),
):
    package = _get_package(db, package_id)

    if package.status in {"approved", "rejected"}:
        raise HTTPException(
            status_code=409,
            detail=(
                "This package has a final decision and cannot be "
                "changed. Generate a new package if another review "
                "is required."
            ),
        )

    reviewer = request.reviewer.strip()
    comment = request.comment.strip()

    if not reviewer or not comment:
        raise HTTPException(
            status_code=422,
            detail="Reviewer and comment must not be blank.",
        )

    decision_id = str(uuid4())

    record = ApprovalDecisionRecord(
        id=decision_id,
        package_id=package.id,
        decision=request.decision,
        reviewer=reviewer,
        comment=comment,
    )

    package.status = request.decision
    package_data = dict(package.package_data)
    package_data["status"] = request.decision
    package.package_data = package_data

    db.add(record)
    db.add(package)
    db.commit()
    db.refresh(record)
    db.refresh(package)

    return {
        "id": record.id,
        "packageId": record.package_id,
        "decision": record.decision,
        "reviewer": record.reviewer,
        "comment": record.comment,
        "timestamp": record.timestamp,
        "packageStatus": package.status,
    }


@router.get(
    "/approval-packages/{package_id}/history",
    response_model=list[ApprovalHistoryResponse],
)
def get_approval_history(
    package_id: str,
    db: Session = Depends(get_db),
):
    _get_package(db, package_id)

    records = (
        db.query(ApprovalDecisionRecord)
        .filter(ApprovalDecisionRecord.package_id == package_id)
        .order_by(ApprovalDecisionRecord.timestamp.asc())
        .all()
    )

    return [
        {
            "id": record.id,
            "decision": record.decision,
            "reviewer": record.reviewer,
            "comment": record.comment,
            "timestamp": record.timestamp,
        }
        for record in records
    ]


@router.get("/approval-packages/{package_id}/export")
def export_approval_package(
    package_id: str,
    format: Literal["json", "text"] = Query(default="json"),
    db: Session = Depends(get_db),
):
    package = _get_package(db, package_id)
    data = serialize_approval_package(db, package)

    if format == "json":
        return data

    lines = [
        "FEDEx NETWORKPULSE AI — APPROVAL PACKAGE",
        "=" * 48,
        f"Package ID: {data['id']}",
        f"Incident ID: {data['incidentId']}",
        f"Investigation ID: {data['investigationId']}",
        f"Hub: {data['hubCode']}",
        f"Status: {data['status']}",
        f"Created: {data['createdAt']}",
        "",
        "DIAGNOSIS",
        "-" * 48,
        data["diagnosis"],
        f"Primary hypothesis: {data['primaryHypothesis']}",
        (
            "Evidence score: "
            f"{data['evidenceScore']} "
            "(heuristic score, not a calibrated probability)"
        ),
        "",
        "EVIDENCE",
        "-" * 48,
    ]

    for item in data["evidence"]:
        lines.append(
            f"- {item['metric']}: {item['observedValue']} "
            f"(threshold: {item['threshold']}; "
            f"breached: {item['breached']}; "
            f"evidence record: {item.get('evidenceRecordId')})"
        )

    recommendation = data["recommendation"]
    lines.extend([
        "",
        "RECOMMENDATION",
        "-" * 48,
        recommendation["title"],
        recommendation["description"],
    ])

    lines.extend(
        f"- {step}" for step in recommendation["steps"]
    )

    risk = data["risk"]
    lines.extend([
        "",
        "RISK ASSESSMENT",
        "-" * 48,
        f"Level: {risk['level']}",
        risk["description"],
    ])
    lines.extend(f"- {factor}" for factor in risk["factors"])

    impact = data["impact"]
    lines.extend([
        "",
        "POTENTIAL IMPACT",
        "-" * 48,
        impact["description"],
    ])
    lines.extend(
        f"- Affected area: {area}"
        for area in impact["affectedAreas"]
    )
    lines.extend(
        f"- Expected benefit: {benefit}"
        for benefit in impact["expectedBenefits"]
    )

    lines.extend([
        "",
        "VALIDATION PLAN",
        "-" * 48,
    ])
    lines.extend(
        f"- {step}" for step in data["validationPlan"]
    )

    lines.extend([
        "",
        "ROLLBACK PLAN",
        "-" * 48,
    ])
    lines.extend(
        f"- {step}" for step in data["rollbackPlan"]
    )

    lines.extend([
        "",
        "APPROVAL HISTORY",
        "-" * 48,
    ])

    if data["approvalHistory"]:
        for item in data["approvalHistory"]:
            lines.append(
                f"- {item['decision']} by {item['reviewer']} "
                f"at {item['timestamp']}: {item['comment']}"
            )
    else:
        lines.append("No decisions have been recorded.")

    lines.extend([
        "",
        "SAFETY AND LIMITATIONS",
        "-" * 48,
        "Human approval is required.",
        "Remediation execution is disabled.",
        "No operational changes are performed by this application.",
        "Hypothesis scores are heuristic, not calibrated probabilities.",
        "Physical causation has not been confirmed.",
        "Reviewer identity is not authenticated by this prototype.",
    ])

    return PlainTextResponse(
        content="\n".join(lines),
        media_type="text/plain",
        headers={
            "Content-Disposition": (
                f'attachment; filename="approval-{package.id}.txt"'
            )
        },
    )
