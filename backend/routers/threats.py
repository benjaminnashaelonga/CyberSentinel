
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import or_
from pydantic import BaseModel
from typing import Optional

from database import SessionLocal
from models import SecurityEvent
from routers.auth import get_current_user, require_admin

router = APIRouter(
    prefix="/threats",
    tags=["Menaces"],
    dependencies=[Depends(get_current_user)]
)

SEVERITIES = ["low", "medium", "high", "critical"]
STATUSES = ["open", "in_progress", "resolved"]


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class ThreatCreate(BaseModel):
    title: str
    description: Optional[str] = None
    severity: str = "medium"
    source_ip: Optional[str] = None
    status: str = "open"


class ThreatUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    severity: Optional[str] = None
    source_ip: Optional[str] = None
    status: Optional[str] = None


def serialize_threat(threat):
    return {
        "id": threat.id,
        "title": threat.title,
        "description": threat.description,
        "severity": threat.severity,
        "source_ip": threat.source_ip,
        "status": threat.status,
        "created_at": (
            threat.created_at.isoformat()
            if threat.created_at else None
        )
    }


@router.get("/")
def get_threats(
    severity: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(SecurityEvent)

    if severity:
        query = query.filter(SecurityEvent.severity == severity)

    if status:
        query = query.filter(SecurityEvent.status == status)

    if search:
        query = query.filter(
            or_(
                SecurityEvent.title.ilike(f"%{search}%"),
                SecurityEvent.description.ilike(f"%{search}%"),
                SecurityEvent.source_ip.ilike(f"%{search}%")
            )
        )

    threats = query.order_by(SecurityEvent.id.desc()).all()

    return [serialize_threat(threat) for threat in threats]


@router.post("/", status_code=201)
def create_threat(
    data: ThreatCreate,
    db: Session = Depends(get_db)
):
    if data.severity not in SEVERITIES:
        raise HTTPException(
            status_code=400,
            detail="Niveau de gravité invalide"
        )

    if data.status not in STATUSES:
        raise HTTPException(
            status_code=400,
            detail="Statut invalide"
        )

    threat = SecurityEvent(**data.model_dump())

    db.add(threat)
    db.commit()
    db.refresh(threat)

    return serialize_threat(threat)


@router.put("/{threat_id}")
def update_threat(
    threat_id: int,
    data: ThreatUpdate,
    db: Session = Depends(get_db)
):
    threat = db.query(SecurityEvent).filter(
        SecurityEvent.id == threat_id
    ).first()

    if not threat:
        raise HTTPException(
            status_code=404,
            detail="Menace introuvable"
        )

    updates = data.model_dump(exclude_unset=True)

    if "severity" in updates and updates["severity"] not in SEVERITIES:
        raise HTTPException(
            status_code=400,
            detail="Niveau de gravité invalide"
        )

    if "status" in updates and updates["status"] not in STATUSES:
        raise HTTPException(
            status_code=400,
            detail="Statut invalide"
        )

    for key, value in updates.items():
        setattr(threat, key, value)

    db.commit()
    db.refresh(threat)

    return serialize_threat(threat)


@router.delete("/{threat_id}")
def delete_threat(
    threat_id: int,
    admin=Depends(require_admin),
    db: Session = Depends(get_db)
):
    threat = db.query(SecurityEvent).filter(
        SecurityEvent.id == threat_id
    ).first()

    if not threat:
        raise HTTPException(
            status_code=404,
            detail="Menace introuvable"
        )

    db.delete(threat)
    db.commit()

    return {
        "message": "Menace supprimée avec succès",
        "id": threat_id
    }
