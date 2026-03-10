from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session
from typing import List, Optional
from uuid import UUID

from app.core.database import get_db
from app.core.security import get_current_user, require_hr_admin
from app.models.employee import Employee
from app.models.payroll import Payslip
from app.schemas.schemas import PayslipOut
from app.ai.engine import detect_payroll_anomaly

router = APIRouter(prefix="/payroll", tags=["payroll"])


@router.get("/my-payslips", response_model=List[PayslipOut])
def my_payslips(
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    return (
        db.query(Payslip)
        .filter(Payslip.employee_id == current_user.id)
        .order_by(Payslip.year.desc(), Payslip.month.desc())
        .limit(12)
        .all()
    )


@router.get("/my-payslips/latest", response_model=PayslipOut)
def latest_payslip(
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    slip = (
        db.query(Payslip)
        .filter(Payslip.employee_id == current_user.id)
        .order_by(Payslip.year.desc(), Payslip.month.desc())
        .first()
    )
    if not slip:
        raise HTTPException(404, "No payslips found")
    return slip


@router.get("/all")
def all_payslips(
    month: Optional[int] = None,
    year: Optional[int] = None,
    employee_id: Optional[UUID] = None,
    db: Session = Depends(get_db),
    _=Depends(require_hr_admin),
):
    q = db.query(Payslip, Employee).join(Employee, Payslip.employee_id == Employee.id)
    if month: q = q.filter(Payslip.month == month)
    if year:  q = q.filter(Payslip.year == year)
    if employee_id: q = q.filter(Payslip.employee_id == employee_id)
    rows = q.order_by(Payslip.year.desc(), Payslip.month.desc()).limit(200).all()
    result = []
    for slip, emp in rows:
        d = PayslipOut.from_orm(slip)
        d.employee_name = emp.full_name
        result.append(d)
    return result


@router.post("/generate", status_code=201)
def generate_payslip(
    request: Request,
    employee_id: UUID,
    month: int,
    year: int,
    bonus: float = 0,
    other_allowances: float = 0,
    other_deductions: float = 0,
    db: Session = Depends(get_db),
    current_admin=Depends(require_hr_admin),
):
    """Generate payslip with auto-calculated tax/PF and AI anomaly check."""
    emp = db.query(Employee).filter(Employee.id == employee_id).first()
    if not emp:
        raise HTTPException(404, "Employee not found")

    # Check duplicate
    existing = db.query(Payslip).filter(
        Payslip.employee_id == employee_id,
        Payslip.month == month,
        Payslip.year == year,
    ).first()
    if existing:
        raise HTTPException(400, f"Payslip already exists for {month}/{year}")

    # Compute components
    basic  = float(emp.salary) / 12
    hra    = basic * 0.30
    gross  = basic + hra + bonus + other_allowances
    tax    = gross * 0.10 if gross > 5000 else 0
    pf     = basic * 0.12
    net    = gross - tax - pf - other_deductions

    # Anomaly detection vs last month
    prev_slip = (
        db.query(Payslip)
        .filter(Payslip.employee_id == employee_id)
        .order_by(Payslip.year.desc(), Payslip.month.desc())
        .first()
    )

    is_anomaly, anomaly_note = False, ""
    if prev_slip:
        try:
            is_anomaly, anomaly_note = detect_payroll_anomaly(
                emp.full_name,
                current={"basic": basic, "bonus": bonus, "net_pay": net, "tax_deduction": tax},
                previous={"basic": float(prev_slip.basic), "bonus": float(prev_slip.bonus),
                          "net_pay": float(prev_slip.net_pay), "tax_deduction": float(prev_slip.tax_deduction)},
            )
        except Exception:
            pass

    slip = Payslip(
        employee_id=employee_id,
        month=month, year=year,
        basic=round(basic, 2),
        hra=round(hra, 2),
        bonus=round(bonus, 2),
        other_allowances=round(other_allowances, 2),
        tax_deduction=round(tax, 2),
        pf_deduction=round(pf, 2),
        other_deductions=round(other_deductions, 2),
        gross=round(gross, 2),
        net_pay=round(net, 2),
        status="draft",
        anomaly_flag=is_anomaly,
        anomaly_note=anomaly_note,
    )
    db.add(slip)
    db.commit()
    db.refresh(slip)

    from app.api.v1.endpoints.audit import log_action
    log_action(db, action="payslip_generated", resource_type="payslip", actor=current_admin,
               target_id=slip.id, target_name=emp.full_name, request=request,
               details={"month": month, "year": year, "gross": round(gross, 2), "net": round(net, 2), "bonus": bonus})
    return slip


@router.patch("/{slip_id}/mark-paid", response_model=PayslipOut)
def mark_paid(slip_id: UUID, request: Request, db: Session = Depends(get_db), current_admin=Depends(require_hr_admin)):
    from datetime import datetime
    slip = db.query(Payslip).filter(Payslip.id == slip_id).first()
    if not slip:
        raise HTTPException(404, "Payslip not found")
    emp = db.query(Employee).filter(Employee.id == slip.employee_id).first()
    slip.status = "paid"
    slip.paid_at = datetime.utcnow()
    db.commit()
    db.refresh(slip)

    from app.api.v1.endpoints.audit import log_action
    log_action(db, action="payslip_paid", resource_type="payslip", actor=current_admin,
               target_id=slip.id, target_name=emp.full_name if emp else None, request=request,
               details={"month": slip.month, "year": slip.year, "net_pay": float(slip.net_pay)})
    return slip
