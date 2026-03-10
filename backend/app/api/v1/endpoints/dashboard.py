from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import date, timedelta
from typing import List

from app.core.database import get_db
from app.core.security import get_current_user, require_hr_admin
from app.models.employee import Employee
from app.models.leave import LeaveRequest
from app.models.attendance import Attendance
from app.models.payroll import Payslip

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/stats")
def dashboard_stats(
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    today = date.today()
    total_employees = db.query(Employee).filter(Employee.is_active == True).count()

    today_att = db.query(Attendance).filter(Attendance.date == today).all()
    present = sum(1 for a in today_att if a.status == "present")
    wfh     = sum(1 for a in today_att if a.status == "wfh")
    on_leave = sum(1 for a in today_att if a.status == "leave")

    pending_leaves = db.query(LeaveRequest).filter(LeaveRequest.status == "pending").count()

    # Monthly payroll total
    month, year = today.month, today.year
    slips = db.query(Payslip).filter(Payslip.month == month, Payslip.year == year, Payslip.status == "paid").all()
    monthly_payroll = sum(float(s.net_pay) for s in slips)

    rate = round((present + wfh) / total_employees * 100, 1) if total_employees else 0

    return {
        "total_employees": total_employees,
        "present_today": present,
        "wfh_today": wfh,
        "on_leave_today": on_leave,
        "pending_leaves": pending_leaves,
        "monthly_payroll": monthly_payroll,
        "attendance_rate": rate,
        "date": str(today),
    }


@router.get("/my-summary")
def my_summary(
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    lb = current_user.leave_balance
    today = date.today()

    today_att = db.query(Attendance).filter(
        Attendance.employee_id == current_user.id,
        Attendance.date == today,
    ).first()

    latest_slip = db.query(Payslip).filter(
        Payslip.employee_id == current_user.id,
    ).order_by(Payslip.year.desc(), Payslip.month.desc()).first()

    pending = db.query(LeaveRequest).filter(
        LeaveRequest.employee_id == current_user.id,
        LeaveRequest.status == "pending",
    ).count()

    return {
        "name": current_user.full_name,
        "leave_balance": {
            "remaining_annual": lb.remaining_annual if lb else 12,
            "remaining_sick": lb.remaining_sick if lb else 5,
            "remaining_wfh": lb.remaining_wfh if lb else 15,
        },
        "today_attendance": {
            "status": today_att.status if today_att else "not_clocked_in",
            "clock_in": today_att.clock_in.isoformat() if today_att and today_att.clock_in else None,
            "clock_out": today_att.clock_out.isoformat() if today_att and today_att.clock_out else None,
        },
        "latest_payslip": {
            "net_pay": float(latest_slip.net_pay) if latest_slip else 0,
            "month": latest_slip.month if latest_slip else None,
            "year": latest_slip.year if latest_slip else None,
            "status": latest_slip.status if latest_slip else None,
        } if latest_slip else None,
        "pending_leave_requests": pending,
    }


@router.get("/celebrations")
def celebrations(
    days: int = 7,
    db: Session = Depends(get_db),
    _: Employee = Depends(get_current_user),
):
    """Return upcoming birthdays and work anniversaries within the next `days` days."""
    today = date.today()
    events = []

    employees = db.query(Employee).filter(Employee.is_active == True).all()

    for emp in employees:
        dept_name = emp.department.name if emp.department else None
        initials = emp.avatar_initials or (
            (emp.first_name[0] + emp.last_name[0]).upper() if emp.first_name and emp.last_name else "??"
        )

        # ── Birthday ──────────────────────────────────────────────────────────
        if emp.date_of_birth:
            # Calculate next birthday this year or next
            try:
                bday_this_year = emp.date_of_birth.replace(year=today.year)
            except ValueError:
                # Feb 29 on non-leap year
                bday_this_year = emp.date_of_birth.replace(year=today.year, day=28)

            if bday_this_year < today:
                try:
                    bday_this_year = emp.date_of_birth.replace(year=today.year + 1)
                except ValueError:
                    bday_this_year = emp.date_of_birth.replace(year=today.year + 1, day=28)

            days_until = (bday_this_year - today).days
            if 0 <= days_until <= days:
                events.append({
                    "type": "birthday",
                    "employee_id": str(emp.id),
                    "full_name": emp.full_name,
                    "department": dept_name,
                    "initials": initials,
                    "days_until": days_until,
                    "date": str(bday_this_year),
                    "extra": None,
                })

        # ── Work anniversary ──────────────────────────────────────────────────
        if emp.date_of_joining:
            try:
                anniv_this_year = emp.date_of_joining.replace(year=today.year)
            except ValueError:
                anniv_this_year = emp.date_of_joining.replace(year=today.year, day=28)

            if anniv_this_year < today:
                try:
                    anniv_this_year = emp.date_of_joining.replace(year=today.year + 1)
                except ValueError:
                    anniv_this_year = emp.date_of_joining.replace(year=today.year + 1, day=28)

            days_until = (anniv_this_year - today).days
            years = today.year - emp.date_of_joining.year
            if anniv_this_year.year == today.year + 1:
                years = (today.year + 1) - emp.date_of_joining.year

            if 0 <= days_until <= days and years >= 1:
                events.append({
                    "type": "anniversary",
                    "employee_id": str(emp.id),
                    "full_name": emp.full_name,
                    "department": dept_name,
                    "initials": initials,
                    "days_until": days_until,
                    "date": str(anniv_this_year),
                    "extra": years,  # years of service
                })

    # Sort by days_until ascending
    events.sort(key=lambda x: (x["days_until"], x["full_name"]))
    return events
