from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session
from typing import List, Optional
from uuid import UUID
from datetime import date
import math

from app.core.database import get_db
from app.core.security import get_current_user, require_hr_admin
from app.api.v1.endpoints.notifications import create_notification
from app.models.employee import Employee
from app.models.leave import LeaveRequest, LeaveBalance, LeaveStatus
from app.schemas.schemas import LeaveCreate, LeaveOut, LeaveAction, LeaveBalanceOut
from app.ai.engine import recommend_leave

router = APIRouter(prefix="/leaves", tags=["leave"])


def _calc_days(from_date: date, to_date: date) -> int:
    return max(1, (to_date - from_date).days + 1)


@router.get("/balance", response_model=LeaveBalanceOut)
def my_balance(current_user: Employee = Depends(get_current_user), db: Session = Depends(get_db)):
    lb = db.query(LeaveBalance).filter(LeaveBalance.employee_id == current_user.id).first()
    if not lb:
        raise HTTPException(404, "Leave balance not found")
    return lb


@router.get("", response_model=List[LeaveOut])
def list_leaves(
    status: Optional[str] = None,
    employee_id: Optional[UUID] = None,
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    q = db.query(LeaveRequest)
    # Employees only see their own; admins/managers see all
    if current_user.role == "employee":
        q = q.filter(LeaveRequest.employee_id == current_user.id)
    elif employee_id:
        q = q.filter(LeaveRequest.employee_id == employee_id)
    if status:
        q = q.filter(LeaveRequest.status == status)
    return q.order_by(LeaveRequest.created_at.desc()).offset(skip).limit(limit).all()


@router.post("", response_model=LeaveOut, status_code=201)
def apply_leave(
    request: Request,
    data: LeaveCreate,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    days = _calc_days(data.from_date, data.to_date)

    # Check balance
    lb = db.query(LeaveBalance).filter(LeaveBalance.employee_id == current_user.id).first()
    if lb:
        remaining = {
            "annual": lb.remaining_annual,
            "sick": lb.remaining_sick,
            "wfh": lb.remaining_wfh,
        }.get(data.leave_type, 999)
        if days > remaining:
            raise HTTPException(400, f"Insufficient {data.leave_type} leave balance ({remaining} days left)")

    # Fetch recent leaves for AI context
    recent = db.query(LeaveRequest).filter(
        LeaveRequest.employee_id == current_user.id,
        LeaveRequest.status == "approved",
    ).order_by(LeaveRequest.created_at.desc()).limit(3).all()

    recent_list = [{"type": r.leave_type, "days": r.days, "date": str(r.from_date)} for r in recent]

    # AI recommendation (non-blocking — if Ollama is down, we still save the request)
    ai_rec = ""
    try:
        ai_rec = recommend_leave(
            employee_name=current_user.full_name,
            leave_type=data.leave_type,
            from_date=str(data.from_date),
            to_date=str(data.to_date),
            days=days,
            reason=data.reason,
            balance_remaining=lb.remaining_annual if lb else 12,
            recent_leaves=recent_list,
        )
    except Exception:
        ai_rec = "AI recommendation unavailable."

    leave = LeaveRequest(
        employee_id=current_user.id,
        leave_type=data.leave_type,
        from_date=data.from_date,
        to_date=data.to_date,
        days=days,
        reason=data.reason,
        ai_recommendation=ai_rec,
    )
    db.add(leave)
    db.commit()
    db.refresh(leave)

    from app.api.v1.endpoints.audit import log_action
    log_action(db, action="leave_applied", resource_type="leave", actor=current_user,
               target_id=leave.id, request=request,
               details={"leave_type": data.leave_type, "from": str(data.from_date),
                        "to": str(data.to_date), "days": days})
    return leave


@router.post("/ai-preview")
def ai_preview(
    data: LeaveCreate,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    """Get AI recommendation for a leave request without creating it."""
    days = _calc_days(data.from_date, data.to_date)
    lb = db.query(LeaveBalance).filter(LeaveBalance.employee_id == current_user.id).first()
    recent = db.query(LeaveRequest).filter(
        LeaveRequest.employee_id == current_user.id,
        LeaveRequest.status == "approved",
    ).order_by(LeaveRequest.created_at.desc()).limit(3).all()

    recent_list = [{"type": r.leave_type, "days": r.days, "date": str(r.from_date)} for r in recent]
    try:
        rec = recommend_leave(
            employee_name=current_user.full_name,
            leave_type=data.leave_type,
            from_date=str(data.from_date),
            to_date=str(data.to_date),
            days=days,
            reason=data.reason,
            balance_remaining=lb.remaining_annual if lb else 12,
            recent_leaves=recent_list,
        )
    except Exception:
        rec = "AI recommendation unavailable — please ensure Ollama is running."
    return {"recommendation": rec, "days": days}


@router.patch("/{leave_id}/action", response_model=LeaveOut)
def action_leave(
    leave_id: UUID,
    action: LeaveAction,
    request: Request,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    """Approve or reject a leave request (HR admin / manager)."""
    if current_user.role not in ("hr_admin", "super_admin", "manager"):
        raise HTTPException(403, "Not authorized to approve/reject leaves")

    leave = db.query(LeaveRequest).filter(LeaveRequest.id == leave_id).first()
    if not leave:
        raise HTTPException(404, "Leave request not found")
    if leave.status != "pending":
        raise HTTPException(400, f"Leave is already {leave.status}")

    from datetime import datetime
    leave.status = action.action  # "approved" or "rejected"
    leave.approved_by = current_user.id
    leave.approved_at = datetime.utcnow()
    leave.remarks = action.remarks

    # Deduct balance if approved
    if action.action == "approved":
        lb = db.query(LeaveBalance).filter(LeaveBalance.employee_id == leave.employee_id).first()
        if lb:
            if leave.leave_type == "annual":
                lb.used_annual += leave.days
            elif leave.leave_type == "sick":
                lb.used_sick += leave.days
            elif leave.leave_type == "wfh":
                lb.used_wfh += leave.days

    db.commit()
    # notify the employee about the decision
    try:
        msg = f"Your leave request for {leave.from_date}–{leave.to_date} has been {leave.status}."
        create_notification(db, leave.employee_id, msg)
    except Exception:
        pass

    from app.api.v1.endpoints.audit import log_action
    audit_action = "leave_approved" if action.action == "approved" else "leave_rejected"
    log_action(db, action=audit_action, resource_type="leave", actor=current_user,
               target_id=leave.id, target_name=leave.employee.full_name if leave.employee else None,
               request=request,
               details={"leave_type": leave.leave_type, "days": leave.days,
                        "from": str(leave.from_date), "to": str(leave.to_date),
                        "remarks": action.remarks})
    db.refresh(leave)
    return leave


@router.delete("/{leave_id}", status_code=204)
def cancel_leave(
    leave_id: UUID,
    request: Request,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    leave = db.query(LeaveRequest).filter(
        LeaveRequest.id == leave_id,
        LeaveRequest.employee_id == current_user.id,
    ).first()
    if not leave:
        raise HTTPException(404, "Leave not found")
    if leave.status != "pending":
        raise HTTPException(400, "Only pending leaves can be cancelled")
    leave.status = "cancelled"
    db.commit()

    from app.api.v1.endpoints.audit import log_action
    log_action(db, action="leave_cancelled", resource_type="leave", actor=current_user,
               target_id=leave.id, request=request,
               details={"leave_type": leave.leave_type, "days": leave.days})
