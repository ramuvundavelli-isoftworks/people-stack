from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from uuid import UUID
from datetime import date

from app.core.database import get_db
from app.core.security import get_current_user, require_hr_admin
from app.models.employee import Employee
from app.models.holiday import Holiday
from app.schemas.schemas import HolidayCreate, HolidayOut

router = APIRouter(prefix="/holidays", tags=["holidays"])


@router.get("", response_model=List[HolidayOut])
def list_holidays(
    year: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    q = db.query(Holiday)
    q = q.filter(Holiday.year == (year or date.today().year))
    return q.order_by(Holiday.date).all()


@router.post("", response_model=HolidayOut, status_code=201)
def create_holiday(
    data: HolidayCreate,
    db: Session = Depends(get_db),
    _=Depends(require_hr_admin),
):
    h = Holiday(
        name=data.name,
        date=data.date,
        type=data.type,
        description=data.description,
        year=data.date.year,
    )
    db.add(h)
    db.commit()
    db.refresh(h)
    return h


@router.delete("/{holiday_id}", status_code=204)
def delete_holiday(
    holiday_id: UUID,
    db: Session = Depends(get_db),
    _=Depends(require_hr_admin),
):
    h = db.query(Holiday).filter(Holiday.id == holiday_id).first()
    if not h:
        raise HTTPException(404, "Holiday not found")
    db.delete(h)
    db.commit()
