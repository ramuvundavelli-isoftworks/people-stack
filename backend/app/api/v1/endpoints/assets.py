from datetime import datetime, date
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_hr_admin
from app.models.employee import Employee
from app.models.asset import Asset, AssetStatus

router = APIRouter(prefix="/assets", tags=["assets"])


@router.get("")
def list_assets(
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    _: Employee = Depends(get_current_user),
):
    q = db.query(Asset)
    if status:
        q = q.filter(Asset.status == status)
    assets = q.order_by(Asset.created_at.desc()).all()
    return [_fmt(a) for a in assets]


@router.get("/my")
def my_assets(
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    assets = db.query(Asset).filter(Asset.assigned_to == current_user.id).all()
    return [_fmt(a) for a in assets]


@router.post("", status_code=201)
def create_asset(
    data: dict,
    db: Session = Depends(get_db),
    _=Depends(require_hr_admin),
):
    a = Asset(
        name=data["name"],
        category=data.get("category", "other"),
        brand=data.get("brand"),
        model=data.get("model"),
        serial_number=data.get("serial_number"),
        asset_tag=data.get("asset_tag"),
        purchase_date=data.get("purchase_date"),
        purchase_cost=data.get("purchase_cost"),
        warranty_expiry=data.get("warranty_expiry"),
        notes=data.get("notes"),
    )
    db.add(a)
    db.commit()
    db.refresh(a)
    return _fmt(a)


@router.patch("/{asset_id}/assign")
def assign_asset(
    asset_id: UUID,
    data: dict,
    db: Session = Depends(get_db),
    _=Depends(require_hr_admin),
):
    a = db.query(Asset).filter(Asset.id == asset_id).first()
    if not a:
        raise HTTPException(404, "Asset not found")
    emp_id = data.get("employee_id")
    if emp_id:
        a.assigned_to = emp_id
        a.assigned_date = date.today()
        a.status = AssetStatus.assigned
    else:
        a.assigned_to = None
        a.assigned_date = None
        a.status = AssetStatus.available
    a.updated_at = datetime.utcnow()
    db.commit()
    return _fmt(a)


@router.patch("/{asset_id}")
def update_asset(
    asset_id: UUID,
    data: dict,
    db: Session = Depends(get_db),
    _=Depends(require_hr_admin),
):
    a = db.query(Asset).filter(Asset.id == asset_id).first()
    if not a:
        raise HTTPException(404, "Asset not found")
    for k, v in data.items():
        if hasattr(a, k) and v is not None:
            setattr(a, k, v)
    a.updated_at = datetime.utcnow()
    db.commit()
    return _fmt(a)


@router.delete("/{asset_id}", status_code=204)
def delete_asset(
    asset_id: UUID,
    db: Session = Depends(get_db),
    _=Depends(require_hr_admin),
):
    a = db.query(Asset).filter(Asset.id == asset_id).first()
    if not a:
        raise HTTPException(404, "Asset not found")
    db.delete(a)
    db.commit()


@router.get("/stats")
def asset_stats(
    db: Session = Depends(get_db),
    _: Employee = Depends(get_current_user),
):
    all_a = db.query(Asset).all()
    return {
        "total": len(all_a),
        "available":   len([a for a in all_a if a.status == "available"]),
        "assigned":    len([a for a in all_a if a.status == "assigned"]),
        "maintenance": len([a for a in all_a if a.status == "maintenance"]),
        "retired":     len([a for a in all_a if a.status == "retired"]),
    }


def _fmt(a: Asset):
    return {
        "id": str(a.id), "name": a.name, "category": a.category,
        "brand": a.brand, "model": a.model, "serial_number": a.serial_number,
        "asset_tag": a.asset_tag, "status": a.status,
        "purchase_date": str(a.purchase_date) if a.purchase_date else None,
        "purchase_cost": float(a.purchase_cost) if a.purchase_cost else None,
        "warranty_expiry": str(a.warranty_expiry) if a.warranty_expiry else None,
        "assigned_to": str(a.assigned_to) if a.assigned_to else None,
        "assigned_date": str(a.assigned_date) if a.assigned_date else None,
        "assigned_name": a.employee.full_name if a.employee else None,
        "notes": a.notes, "created_at": str(a.created_at),
    }
