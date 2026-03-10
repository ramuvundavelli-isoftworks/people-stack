from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from uuid import UUID

from app.core.database import get_db
from app.core.security import get_current_user, require_hr_admin
from app.models.employee import Employee
from app.models.announcement import Announcement
from app.schemas.schemas import AnnouncementCreate, AnnouncementOut

router = APIRouter(prefix="/announcements", tags=["announcements"])


@router.get("", response_model=List[AnnouncementOut])
def list_announcements(
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    return (
        db.query(Announcement)
        .filter(Announcement.is_active == True)
        .order_by(Announcement.created_at.desc())
        .limit(limit)
        .all()
    )


@router.post("", response_model=AnnouncementOut, status_code=201)
def create_announcement(
    data: AnnouncementCreate,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(require_hr_admin),
):
    ann = Announcement(
        title=data.title,
        content=data.content,
        priority=data.priority,
        created_by=current_user.id,
    )
    db.add(ann)
    db.commit()
    db.refresh(ann)
    return ann


@router.delete("/{ann_id}", status_code=204)
def delete_announcement(
    ann_id: UUID,
    db: Session = Depends(get_db),
    _=Depends(require_hr_admin),
):
    ann = db.query(Announcement).filter(Announcement.id == ann_id).first()
    if not ann:
        raise HTTPException(404, "Announcement not found")
    ann.is_active = False
    db.commit()
