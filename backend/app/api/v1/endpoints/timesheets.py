from datetime import datetime, date, timedelta
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_hr_admin
from app.models.employee import Employee
from app.models.timesheet import TimesheetEntry, TimesheetStatus

router = APIRouter(prefix="/timesheets", tags=["timesheets"])


def week_start(d: date) -> date:
    return d - timedelta(days=d.weekday())


@router.get("")
def list_entries(
    week: Optional[str] = Query(None, description="ISO date of any day in the week"),
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    is_admin = current_user.role in ("hr_admin", "super_admin")
    q = db.query(TimesheetEntry)
    if not is_admin:
        q = q.filter(TimesheetEntry.employee_id == current_user.id)
    if week:
        try:
            d = date.fromisoformat(week)
            ws = week_start(d)
            we = ws + timedelta(days=6)
            q = q.filter(TimesheetEntry.entry_date >= ws, TimesheetEntry.entry_date <= we)
        except ValueError:
            pass
    entries = q.order_by(TimesheetEntry.entry_date.desc()).all()
    return [_fmt(e) for e in entries]


@router.post("", status_code=201)
def create_entry(
    data: dict,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    try:
        d = date.fromisoformat(data["entry_date"])
    except (KeyError, ValueError):
        raise HTTPException(400, "Invalid entry_date")
    e = TimesheetEntry(
        employee_id=current_user.id,
        entry_date=d,
        hours=data["hours"],
        project=data.get("project"),
        task=data.get("task"),
        description=data.get("description"),
        week_start=week_start(d),
        status=TimesheetStatus.draft,
    )
    db.add(e)
    db.commit()
    db.refresh(e)
    return _fmt(e)


@router.patch("/{entry_id}")
def update_entry(
    entry_id: UUID,
    data: dict,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    e = db.query(TimesheetEntry).filter(TimesheetEntry.id == entry_id).first()
    if not e:
        raise HTTPException(404, "Entry not found")
    if e.employee_id != current_user.id and current_user.role not in ("hr_admin", "super_admin"):
        raise HTTPException(403, "Forbidden")
    for k, v in data.items():
        if hasattr(e, k) and v is not None:
            setattr(e, k, v)
    e.updated_at = datetime.utcnow()
    db.commit()
    return _fmt(e)


@router.patch("/week/submit")
def submit_week(
    data: dict,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    week = data.get("week_start")
    if not week:
        raise HTTPException(400, "week_start required")
    ws = date.fromisoformat(week)
    entries = db.query(TimesheetEntry).filter(
        TimesheetEntry.employee_id == current_user.id,
        TimesheetEntry.week_start == ws,
        TimesheetEntry.status == TimesheetStatus.draft,
    ).all()
    for e in entries:
        e.status = TimesheetStatus.submitted
    db.commit()
    return {"submitted": len(entries)}


@router.patch("/{entry_id}/approve")
def approve_entry(
    entry_id: UUID,
    data: dict = {},
    db: Session = Depends(get_db),
    current_user: Employee = Depends(require_hr_admin),
):
    e = db.query(TimesheetEntry).filter(TimesheetEntry.id == entry_id).first()
    if not e:
        raise HTTPException(404, "Entry not found")
    action = data.get("action", "approve")
    e.status = TimesheetStatus.approved if action == "approve" else TimesheetStatus.rejected
    e.approved_by = current_user.id
    e.updated_at = datetime.utcnow()
    db.commit()
    return _fmt(e)


@router.delete("/{entry_id}", status_code=204)
def delete_entry(
    entry_id: UUID,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    e = db.query(TimesheetEntry).filter(TimesheetEntry.id == entry_id).first()
    if not e:
        raise HTTPException(404, "Entry not found")
    if e.employee_id != current_user.id and current_user.role not in ("hr_admin", "super_admin"):
        raise HTTPException(403, "Forbidden")
    db.delete(e)
    db.commit()


@router.get("/stats")
def timesheet_stats(
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    is_admin = current_user.role in ("hr_admin", "super_admin")
    q = db.query(TimesheetEntry)
    if not is_admin:
        q = q.filter(TimesheetEntry.employee_id == current_user.id)
    entries = q.all()
    total_hours = sum(float(e.hours) for e in entries)
    this_week_start = week_start(date.today())
    week_hours = sum(float(e.hours) for e in entries if e.week_start == this_week_start)
    pending = len([e for e in entries if e.status == "submitted"])
    return {"total_hours": total_hours, "week_hours": week_hours, "pending_approval": pending}


def _fmt(e: TimesheetEntry):
    return {
        "id": str(e.id), "entry_date": str(e.entry_date),
        "hours": float(e.hours), "project": e.project,
        "task": e.task, "description": e.description,
        "status": e.status, "week_start": str(e.week_start) if e.week_start else None,
        "employee_id": str(e.employee_id),
        "employee_name": e.employee.full_name if e.employee else None,
        "created_at": str(e.created_at),
    }
