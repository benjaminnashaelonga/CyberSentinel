
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from database import SessionLocal
from models import Asset, SecurityEvent, Alert
from routers.auth import get_current_user

router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"],
    dependencies=[Depends(get_current_user)]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("/overview")
def dashboard_overview(db: Session = Depends(get_db)):
    total_assets = db.query(func.count(Asset.id)).scalar() or 0

    active_assets = db.query(func.count(Asset.id)).filter(
        Asset.status == "active"
    ).scalar() or 0

    total_events = db.query(func.count(SecurityEvent.id)).scalar() or 0

    critical_events = db.query(func.count(SecurityEvent.id)).filter(
        func.lower(SecurityEvent.severity).in_(["critical", "high"])
    ).scalar() or 0

    severity_rows = db.query(
        func.lower(SecurityEvent.severity),
        func.count(SecurityEvent.id)
    ).group_by(
        func.lower(SecurityEvent.severity)
    ).all()

    severity_distribution = {
        "low": 0,
        "medium": 0,
        "high": 0,
        "critical": 0
    }

    for severity, count in severity_rows:
        if severity in severity_distribution:
            severity_distribution[severity] = count

    total_alerts = db.query(func.count(Alert.id)).scalar() or 0

    unread_alerts = db.query(func.count(Alert.id)).filter(
        Alert.status == "unread"
    ).scalar() or 0

    recent_events = db.query(SecurityEvent).order_by(
        SecurityEvent.created_at.desc()
    ).limit(5).all()

    recent_alerts = db.query(Alert).order_by(
        Alert.created_at.desc()
    ).limit(5).all()

    return {
        "statistics": {
            "total_assets": total_assets,
            "active_assets": active_assets,
            "total_events": total_events,
            "critical_events": critical_events,
            "total_alerts": total_alerts,
            "unread_alerts": unread_alerts
        },
        "severity_distribution": severity_distribution,
        "recent_events": [
            {
                "id": event.id,
                "title": event.title,
                "description": event.description,
                "severity": event.severity,
                "source_ip": event.source_ip,
                "status": event.status,
                "created_at": (
                    event.created_at.isoformat()
                    if event.created_at else None
                )
            }
            for event in recent_events
        ],
        "recent_alerts": [
            {
                "id": alert.id,
                "title": alert.title,
                "message": alert.message,
                "severity": alert.severity,
                "status": alert.status,
                "created_at": (
                    alert.created_at.isoformat()
                    if alert.created_at else None
                )
            }
            for alert in recent_alerts
        ]
    }
