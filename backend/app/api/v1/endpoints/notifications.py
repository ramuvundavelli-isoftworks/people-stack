from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db
from app.core.security import get_current_user, require_hr_admin
from app.models.notification import Notification
from app.models.employee import Employee
from app.schemas.schemas import NotificationOut

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("", response_model=List[NotificationOut])
def list_notifications(
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    # return notifications for current user (most recent first)
    return (
        db.query(Notification)
        .filter(Notification.employee_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .all()
    )


@router.patch("/{notif_id}/read", response_model=NotificationOut)
def mark_read(
    notif_id: str,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    notif = db.query(Notification).filter(Notification.id == notif_id).first()
    if not notif or notif.employee_id != current_user.id:
        raise HTTPException(404, "Notification not found")
    notif.is_read = True
    db.commit()
    db.refresh(notif)
    return notif


# utility for other modules to create notifications

def create_notification(db: Session, employee_id: str, message: str):
    notif = Notification(employee_id=employee_id, message=message)
    db.add(notif)
    db.commit()
    db.refresh(notif)
    return notif
