from datetime import datetime
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_hr_admin
from app.models.employee import Employee
from app.models.expense import Expense, ExpenseStatus

router = APIRouter(prefix="/expenses", tags=["expenses"])


@router.get("")
def list_expenses(
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    is_admin = current_user.role in ("hr_admin", "super_admin")
    q = db.query(Expense)
    if not is_admin:
        q = q.filter(Expense.employee_id == current_user.id)
    expenses = q.order_by(Expense.created_at.desc()).all()
    return [_fmt(e) for e in expenses]


@router.post("", status_code=201)
def create_expense(
    data: dict,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    e = Expense(
        employee_id=current_user.id,
        title=data["title"],
        category=data.get("category", "other"),
        amount=data["amount"],
        currency=data.get("currency", "USD"),
        expense_date=data["expense_date"],
        description=data.get("description"),
        status=ExpenseStatus.draft,
    )
    db.add(e)
    db.commit()
    db.refresh(e)
    return _fmt(e)


@router.patch("/{expense_id}/submit")
def submit_expense(
    expense_id: UUID,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    e = db.query(Expense).filter(Expense.id == expense_id, Expense.employee_id == current_user.id).first()
    if not e:
        raise HTTPException(404, "Expense not found")
    if e.status != ExpenseStatus.draft:
        raise HTTPException(400, "Only draft expenses can be submitted")
    e.status = ExpenseStatus.submitted
    e.updated_at = datetime.utcnow()
    db.commit()
    return _fmt(e)


@router.patch("/{expense_id}/approve")
def approve_expense(
    expense_id: UUID,
    data: dict = {},
    db: Session = Depends(get_db),
    current_user: Employee = Depends(require_hr_admin),
):
    e = db.query(Expense).filter(Expense.id == expense_id).first()
    if not e:
        raise HTTPException(404, "Expense not found")
    action = data.get("action", "approve")
    e.status = ExpenseStatus.approved if action == "approve" else ExpenseStatus.rejected
    e.approved_by = current_user.id
    e.notes = data.get("notes")
    e.updated_at = datetime.utcnow()
    db.commit()
    return _fmt(e)


@router.delete("/{expense_id}", status_code=204)
def delete_expense(
    expense_id: UUID,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    e = db.query(Expense).filter(Expense.id == expense_id).first()
    if not e:
        raise HTTPException(404, "Expense not found")
    is_admin = current_user.role in ("hr_admin", "super_admin")
    if not is_admin and e.employee_id != current_user.id:
        raise HTTPException(403, "Forbidden")
    db.delete(e)
    db.commit()


@router.get("/stats")
def expense_stats(
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    is_admin = current_user.role in ("hr_admin", "super_admin")
    q = db.query(Expense)
    if not is_admin:
        q = q.filter(Expense.employee_id == current_user.id)
    all_e = q.all()
    total     = sum(float(e.amount) for e in all_e)
    pending   = sum(float(e.amount) for e in all_e if e.status == "submitted")
    approved  = sum(float(e.amount) for e in all_e if e.status == "approved")
    rejected  = len([e for e in all_e if e.status == "rejected"])
    return {"total_amount": total, "pending_amount": pending, "approved_amount": approved, "rejected_count": rejected, "total_count": len(all_e)}


def _fmt(e: Expense):
    return {
        "id": str(e.id), "title": e.title, "category": e.category,
        "amount": float(e.amount), "currency": e.currency,
        "expense_date": str(e.expense_date), "description": e.description,
        "status": e.status, "notes": e.notes,
        "employee_id": str(e.employee_id),
        "employee_name": e.employee.full_name if e.employee else None,
        "created_at": str(e.created_at),
    }
