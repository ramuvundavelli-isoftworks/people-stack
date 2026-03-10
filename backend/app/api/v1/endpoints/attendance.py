from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from uuid import UUID
from datetime import date, datetime

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.employee import Employee
from app.models.attendance import Attendance, AttendanceStatus
from app.schemas.schemas import AttendanceOut, ClockIn

router = APIRouter(prefix="/attendance", tags=["attendance"])


@router.get("", response_model=List[AttendanceOut])
def my_attendance(
    from_date: Optional[date] = None,
    to_date: Optional[date] = None,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    q = db.query(Attendance).filter(Attendance.employee_id == current_user.id)
    if from_date:
        q = q.filter(Attendance.date >= from_date)
    if to_date:
        q = q.filter(Attendance.date <= to_date)
    return q.order_by(Attendance.date.desc()).limit(30).all()


@router.get("/today")
def today_status(db: Session = Depends(get_db), current_user: Employee = Depends(get_current_user)):
    today = date.today()
    record = db.query(Attendance).filter(
        Attendance.employee_id == current_user.id,
        Attendance.date == today,
    ).first()
    if not record:
        return {"status": "not_clocked_in", "date": str(today)}
    return {
        "status": record.status,
        "clock_in": record.clock_in.isoformat() if record.clock_in else None,
        "clock_out": record.clock_out.isoformat() if record.clock_out else None,
        "hours_worked": float(record.hours_worked or 0),
        "date": str(today),
    }


@router.post("/clock-in", response_model=AttendanceOut)
def clock_in(
    data: ClockIn,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    today = date.today()
    existing = db.query(Attendance).filter(
        Attendance.employee_id == current_user.id,
        Attendance.date == today,
    ).first()
    if existing and existing.clock_in:
        raise HTTPException(400, "Already clocked in today")

    now = datetime.utcnow()
    if existing:
        existing.clock_in = now
        existing.status = data.status
        db.commit()
        db.refresh(existing)
        return existing

    record = Attendance(
        employee_id=current_user.id,
        date=today,
        status=data.status,
        clock_in=now,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


@router.post("/clock-out", response_model=AttendanceOut)
def clock_out(
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    today = date.today()
    record = db.query(Attendance).filter(
        Attendance.employee_id == current_user.id,
        Attendance.date == today,
    ).first()
    if not record or not record.clock_in:
        raise HTTPException(400, "You haven't clocked in today")
    if record.clock_out:
        raise HTTPException(400, "Already clocked out")

    now = datetime.utcnow()
    record.clock_out = now
    hours = (now - record.clock_in).total_seconds() / 3600
    record.hours_worked = round(hours, 2)
    db.commit()
    db.refresh(record)
    return record


@router.get("/team-today")
def team_today(db: Session = Depends(get_db), current_user: Employee = Depends(get_current_user)):
    """Summary of team attendance today — for dashboard."""
    if current_user.role not in ("hr_admin", "super_admin", "manager"):
        raise HTTPException(403, "Access denied")
    today = date.today()
    records = db.query(Attendance).filter(Attendance.date == today).all()
    from collections import Counter
    counts = Counter(r.status for r in records)
    total = db.query(Employee).filter(Employee.is_active == True).count()
    present = counts.get("present", 0)
    wfh     = counts.get("wfh", 0)
    leave   = counts.get("leave", 0)
    absent  = total - present - wfh - leave
    return {
        "date": str(today),
        "total": total,
        "present": present,
        "wfh": wfh,
        "on_leave": leave,
        "absent": max(0, absent),
        "attendance_rate": round((present + wfh) / total * 100, 1) if total else 0,
    }
