
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional

from database import SessionLocal
from models import Asset
from routers.auth import get_current_user, require_admin


# ROUTEUR PROTÉGÉ PAR JWT
router = APIRouter(
    prefix="/assets",
    tags=["Assets"],
    dependencies=[Depends(get_current_user)]
)


# CONNEXION À LA BASE DE DONNÉES
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# MODÈLE DE CRÉATION
class AssetCreate(BaseModel):
    name: str
    ip_address: str
    asset_type: Optional[str] = None
    status: str = "active"


# MODÈLE DE MODIFICATION
class AssetUpdate(BaseModel):
    name: Optional[str] = None
    ip_address: Optional[str] = None
    asset_type: Optional[str] = None
    status: Optional[str] = None


# CONSULTER TOUS LES ACTIFS
@router.get("/")
def get_assets(db: Session = Depends(get_db)):
    return db.query(Asset).order_by(Asset.id.desc()).all()


# AJOUTER UN ACTIF
@router.post("/", status_code=201)
def create_asset(
    data: AssetCreate,
    db: Session = Depends(get_db)
):
    asset = Asset(**data.model_dump())

    db.add(asset)
    db.commit()
    db.refresh(asset)

    return asset


# MODIFIER UN ACTIF
@router.put("/{asset_id}")
def update_asset(
    asset_id: int,
    data: AssetUpdate,
    db: Session = Depends(get_db)
):
    asset = db.query(Asset).filter(
        Asset.id == asset_id
    ).first()

    if not asset:
        raise HTTPException(
            status_code=404,
            detail="Actif introuvable"
        )

    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(asset, key, value)

    db.commit()
    db.refresh(asset)

    return asset


# SUPPRIMER UN ACTIF : ADMINISTRATEUR UNIQUEMENT
@router.delete("/{asset_id}")
def delete_asset(
    asset_id: int,
    admin=Depends(require_admin),
    db: Session = Depends(get_db)
):
    asset = db.query(Asset).filter(
        Asset.id == asset_id
    ).first()

    if not asset:
        raise HTTPException(
            status_code=404,
            detail="Actif introuvable"
        )

    db.delete(asset)
    db.commit()

    return {
        "message": "Actif supprimé avec succès",
        "id": asset_id
    }
