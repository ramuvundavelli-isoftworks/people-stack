"""
Audit Logs — read endpoint + log_action() helper used by other endpoints.
"""
from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy.orm import Session
from typing import Optional
from uuid import UUID
import json
from datetime import datetime

from app.core.database import get_db
from app.core.security import require_hr_admin, get_current_user
from app.models.audit import AuditLog
from app.models.employee import Employee

router = APIRouter(prefix="/audit-logs", tags=["audit"])


# ── Helper called by other endpoints ──────────────────────────────────────────

def log_action(
    db: Session,
    *,
    action: str,
    resource_type: str,
    actor: Optional[Employee] = None,
    target_id=None,
    target_name: Optional[str] = None,
    details: Optional[dict] = None,
    request: Optional[Request] = None,
):
    """Create an audit log entry.  Never raises — errors are silently swallowed."""
    try:
        ip = None
        if request:
            forwarded = request.headers.get("x-forwarded-for")
            ip = forwarded.split(",")[0].strip() if forwarded else getattr(request.client, "host", None)

        entry = AuditLog(
            action=action,
            resource_type=resource_type,
            actor_id=actor.id if actor else None,
            actor_name=actor.full_name if actor else None,
            actor_email=actor.email if actor else None,
            target_id=target_id,
            target_name=target_name,
            details=json.dumps(details) if details else None,
            ip_address=ip,
        )
        db.add(entry)
        db.commit()
    except Exception:
        db.rollback()


# ── Read endpoint (HR admin only) ─────────────────────────────────────────────

@router.get("")
def list_audit_logs(
    action: Optional[str] = None,
    resource_type: Optional[str] = None,
    actor_id: Optional[UUID] = None,
    search: Optional[str] = None,
    from_date: Optional[str] = Query(None, description="ISO date string YYYY-MM-DD"),
    to_date: Optional[str] = Query(None, description="ISO date string YYYY-MM-DD"),
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    _=Depends(require_hr_admin),
):
    q = db.query(AuditLog)

    if action:
        q = q.filter(AuditLog.action == action)
    if resource_type:
        q = q.filter(AuditLog.resource_type == resource_type)
    if actor_id:
        q = q.filter(AuditLog.actor_id == actor_id)
    if search:
        pattern = f"%{search}%"
        q = q.filter(
            (AuditLog.actor_name.ilike(pattern)) |
            (AuditLog.actor_email.ilike(pattern)) |
            (AuditLog.target_name.ilike(pattern)) |
            (AuditLog.details.ilike(pattern))
        )
    if from_date:
        try:
            q = q.filter(AuditLog.created_at >= datetime.fromisoformat(from_date))
        except ValueError:
            pass
    if to_date:
        try:
            from datetime import timedelta
            end = datetime.fromisoformat(to_date) + timedelta(days=1)
            q = q.filter(AuditLog.created_at < end)
        except ValueError:
            pass

    total = q.count()
    logs = q.order_by(AuditLog.created_at.desc()).offset(skip).limit(limit).all()

    return {
        "total": total,
        "items": [
            {
                "id": str(log.id),
                "action": log.action,
                "resource_type": log.resource_type,
                "actor_id": str(log.actor_id) if log.actor_id else None,
                "actor_name": log.actor_name,
                "actor_email": log.actor_email,
                "target_id": str(log.target_id) if log.target_id else None,
                "target_name": log.target_name,
                "details": json.loads(log.details) if log.details else None,
                "ip_address": log.ip_address,
                "created_at": log.created_at.isoformat() if log.created_at else None,
            }
            for log in logs
        ],
    }


@router.get("/stats")
def audit_stats(
    db: Session = Depends(get_db),
    _=Depends(require_hr_admin),
):
    """Summary counts grouped by action for charts."""
    from sqlalchemy import func
    rows = db.query(AuditLog.action, func.count(AuditLog.id)).group_by(AuditLog.action).all()
    return {action: count for action, count in rows}
