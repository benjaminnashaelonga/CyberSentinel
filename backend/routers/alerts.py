
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional

from database import SessionLocal
from models import Alert
from routers.auth import get_current_user, require_admin

router = APIRouter(
    prefix="/alerts",
    tags=["Alertes"],
    dependencies=[Depends(get_current_user)]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class AlertCreate(BaseModel):
    title: str
    message: Optional[str] = None
    severity: str = "medium"
    status: str = "unread"
    event_id: Optional[int] = None


class AlertUpdate(BaseModel):
    title: Optional[str] = None
    message: Optional[str] = None
    severity: Optional[str] = None
    status: Optional[str] = None
    event_id: Optional[int] = None


@router.get("/")
def get_alerts(
    severity: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Alert)

    if severity:
        query = query.filter(Alert.severity == severity)

    if status:
        query = query.filter(Alert.status == status)

    if search:
        query = query.filter(
            Alert.title.ilike(f"%{search}%")
        )

    return query.order_by(Alert.id.desc()).all()


@router.post("/", status_code=201)
def create_alert(
    data: AlertCreate,
    db: Session = Depends(get_db)
):
    alert = Alert(**data.model_dump())

    db.add(alert)
    db.commit()
    db.refresh(alert)

    return alert


@router.put("/{alert_id}")
def update_alert(
    alert_id: int,
    data: AlertUpdate,
    db: Session = Depends(get_db)
):
    alert = db.query(Alert).filter(
        Alert.id == alert_id
    ).first()

    if not alert:
        raise HTTPException(
            status_code=404,
            detail="Alerte introuvable"
        )

    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(alert, key, value)

    db.commit()
    db.refresh(alert)

    return alert


@router.delete("/{alert_id}")
def delete_alert(
    alert_id: int,
    admin=Depends(require_admin),
    db: Session = Depends(get_db)
):
    alert = db.query(Alert).filter(
        Alert.id == alert_id
    ).first()

    if not alert:
        raise HTTPException(
            status_code=404,
            detail="Alerte introuvable"
        )

    db.delete(alert)
    db.commit()

    return {
        "message": "Alerte supprimée avec succès",
        "id": alert_id
    }
