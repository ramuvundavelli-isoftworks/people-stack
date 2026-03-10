"""
Employee Onboarding / Offboarding
- HR admins create processes and manage tasks
- Employees can see their own process and mark assigned tasks complete
"""
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from typing import Optional, List
from uuid import UUID
from datetime import datetime, date

from app.core.database import get_db
from app.core.security import get_current_user, require_hr_admin
from app.models.employee import Employee
from app.models.onboarding import OnboardingProcess, OnboardingTask
from app.api.v1.endpoints.audit import log_action

router = APIRouter(prefix="/onboarding", tags=["onboarding"])


def _deactivate_employee(db: Session, employee_id) -> None:
    """Mark employee inactive when their offboarding process completes."""
    from app.models.employee import Employee
    emp = db.query(Employee).filter(Employee.id == employee_id).first()
    if emp:
        emp.is_active = False
        emp.status = "terminated"
        db.commit()

# ── Default task templates ────────────────────────────────────────────────────

ONBOARDING_TEMPLATES = [
    # HR
    {"title": "Collect identity & address documents",  "category": "HR",        "order_index": 1,  "is_required": True},
    {"title": "Sign employment contract",               "category": "HR",        "order_index": 2,  "is_required": True},
    {"title": "Set up payroll & bank details",          "category": "HR",        "order_index": 3,  "is_required": True},
    {"title": "Issue employee ID card",                 "category": "HR",        "order_index": 4,  "is_required": True},
    {"title": "Enrol in benefits / insurance",          "category": "HR",        "order_index": 5,  "is_required": False},
    # IT
    {"title": "Create company email account",           "category": "IT",        "order_index": 6,  "is_required": True},
    {"title": "Set up laptop / workstation",            "category": "IT",        "order_index": 7,  "is_required": True},
    {"title": "Grant HRMS & core system access",        "category": "IT",        "order_index": 8,  "is_required": True},
    {"title": "Configure VPN access",                   "category": "IT",        "order_index": 9,  "is_required": False},
    {"title": "Enable multi-factor authentication",     "category": "IT",        "order_index": 10, "is_required": True},
    # Equipment
    {"title": "Issue access card / badge",              "category": "Equipment", "order_index": 11, "is_required": True},
    {"title": "Assign desk / workspace",                "category": "Equipment", "order_index": 12, "is_required": True},
    {"title": "Issue stationery & supplies",            "category": "Equipment", "order_index": 13, "is_required": False},
    # Training
    {"title": "Company orientation session",            "category": "Training",  "order_index": 14, "is_required": True},
    {"title": "Department introduction meeting",        "category": "Training",  "order_index": 15, "is_required": True},
    {"title": "Security & compliance training",         "category": "Training",  "order_index": 16, "is_required": True},
    {"title": "Role-specific tool training",            "category": "Training",  "order_index": 17, "is_required": False},
]

OFFBOARDING_TEMPLATES = [
    # HR
    {"title": "Conduct exit interview",                "category": "HR",        "order_index": 1,  "is_required": True},
    {"title": "Collect employee ID card",              "category": "HR",        "order_index": 2,  "is_required": True},
    {"title": "Process final payslip",                 "category": "HR",        "order_index": 3,  "is_required": True},
    {"title": "Update employee status to terminated",  "category": "HR",        "order_index": 4,  "is_required": True},
    # IT
    {"title": "Revoke all system access",              "category": "IT",        "order_index": 5,  "is_required": True},
    {"title": "Disable company email account",         "category": "IT",        "order_index": 6,  "is_required": True},
    {"title": "Collect company laptop / devices",      "category": "IT",        "order_index": 7,  "is_required": True},
    {"title": "Transfer / archive files and data",     "category": "IT",        "order_index": 8,  "is_required": True},
    {"title": "Revoke VPN & remote access",            "category": "IT",        "order_index": 9,  "is_required": True},
    # Finance
    {"title": "Settle pending expense claims",         "category": "Finance",   "order_index": 10, "is_required": True},
    {"title": "Collect company credit card",           "category": "Finance",   "order_index": 11, "is_required": False},
    {"title": "Process PF / gratuity settlement",      "category": "Finance",   "order_index": 12, "is_required": True},
    # Knowledge
    {"title": "Complete knowledge transfer document",  "category": "Knowledge", "order_index": 13, "is_required": True},
    {"title": "Handover ongoing projects to team",     "category": "Knowledge", "order_index": 14, "is_required": True},
    {"title": "Brief successor or reporting manager",  "category": "Knowledge", "order_index": 15, "is_required": False},
    # Admin
    {"title": "Collect access card / office keys",     "category": "Admin",     "order_index": 16, "is_required": True},
    {"title": "Clear personal belongings from desk",   "category": "Admin",     "order_index": 17, "is_required": False},
]


def _serialize_process(proc: OnboardingProcess) -> dict:
    tasks = proc.tasks or []
    total = len(tasks)
    done  = sum(1 for t in tasks if t.is_completed)
    return {
        "id":              str(proc.id),
        "employee_id":     str(proc.employee_id),
        "employee_name":   proc.employee.full_name if proc.employee else None,
        "employee_code":   proc.employee.employee_code if proc.employee else None,
        "employee_dept":   proc.employee.department.name if proc.employee and proc.employee.department else None,
        "employee_title":  proc.employee.job_title if proc.employee else None,
        "employee_initials": proc.employee.avatar_initials if proc.employee else None,
        "process_type":    proc.process_type,
        "status":          proc.status,
        "initiated_by_name": proc.initiator.full_name if proc.initiator else None,
        "start_date":      proc.start_date.isoformat() if proc.start_date else None,
        "last_working_day": proc.last_working_day.isoformat() if proc.last_working_day else None,
        "notes":           proc.notes,
        "created_at":      proc.created_at.isoformat() if proc.created_at else None,
        "completed_at":    proc.completed_at.isoformat() if proc.completed_at else None,
        "task_total":      total,
        "task_done":       done,
        "progress":        round(done / total * 100) if total else 0,
        "tasks":           [_serialize_task(t) for t in tasks],
    }


def _serialize_task(task: OnboardingTask) -> dict:
    return {
        "id":           str(task.id),
        "process_id":   str(task.process_id),
        "title":        task.title,
        "description":  task.description,
        "category":     task.category,
        "assigned_to":  str(task.assigned_to) if task.assigned_to else None,
        "assignee_name": task.assignee.full_name if task.assignee else None,
        "due_date":     task.due_date.isoformat() if task.due_date else None,
        "is_completed": task.is_completed,
        "completed_at": task.completed_at.isoformat() if task.completed_at else None,
        "completed_by_name": task.completer.full_name if task.completer else None,
        "order_index":  task.order_index,
        "is_required":  task.is_required,
    }


# ── Endpoints ─────────────────────────────────────────────────────────────────

@router.get("/summary")
def summary(db: Session = Depends(get_db), _=Depends(require_hr_admin)):
    """KPI counts for dashboard / page header."""
    from sqlalchemy import func
    active_on  = db.query(OnboardingProcess).filter(
        OnboardingProcess.process_type == "onboarding",
        OnboardingProcess.status == "in_progress").count()
    active_off = db.query(OnboardingProcess).filter(
        OnboardingProcess.process_type == "offboarding",
        OnboardingProcess.status == "in_progress").count()
    done_on    = db.query(OnboardingProcess).filter(
        OnboardingProcess.process_type == "onboarding",
        OnboardingProcess.status == "completed").count()
    done_off   = db.query(OnboardingProcess).filter(
        OnboardingProcess.process_type == "offboarding",
        OnboardingProcess.status == "completed").count()
    return {
        "active_onboarding":  active_on,
        "active_offboarding": active_off,
        "completed_onboarding":  done_on,
        "completed_offboarding": done_off,
    }


@router.get("/processes")
def list_processes(
    process_type: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    q = db.query(OnboardingProcess)
    if current_user.role == "employee":
        q = q.filter(OnboardingProcess.employee_id == current_user.id)
    if process_type:
        q = q.filter(OnboardingProcess.process_type == process_type)
    if status:
        q = q.filter(OnboardingProcess.status == status)
    procs = q.order_by(OnboardingProcess.created_at.desc()).limit(200).all()
    return [_serialize_process(p) for p in procs]


@router.get("/processes/{proc_id}")
def get_process(
    proc_id: UUID,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    proc = db.query(OnboardingProcess).filter(OnboardingProcess.id == proc_id).first()
    if not proc:
        raise HTTPException(404, "Process not found")
    if current_user.role == "employee" and proc.employee_id != current_user.id:
        raise HTTPException(403, "Not authorized")
    return _serialize_process(proc)


@router.post("/processes", status_code=201)
def create_process(
    request: Request,
    employee_id: UUID,
    process_type: str,
    start_date: Optional[date] = None,
    last_working_day: Optional[date] = None,
    notes: Optional[str] = None,
    db: Session = Depends(get_db),
    current_admin: Employee = Depends(require_hr_admin),
):
    if process_type not in ("onboarding", "offboarding"):
        raise HTTPException(400, "process_type must be 'onboarding' or 'offboarding'")

    emp = db.query(Employee).filter(Employee.id == employee_id).first()
    if not emp:
        raise HTTPException(404, "Employee not found")

    # Prevent duplicate active process
    existing = db.query(OnboardingProcess).filter(
        OnboardingProcess.employee_id == employee_id,
        OnboardingProcess.process_type == process_type,
        OnboardingProcess.status == "in_progress",
    ).first()
    if existing:
        raise HTTPException(400, f"An active {process_type} process already exists for this employee")

    proc = OnboardingProcess(
        employee_id=employee_id,
        process_type=process_type,
        status="in_progress",
        initiated_by=current_admin.id,
        start_date=start_date,
        last_working_day=last_working_day,
        notes=notes,
    )
    db.add(proc)
    db.flush()  # get proc.id

    templates = ONBOARDING_TEMPLATES if process_type == "onboarding" else OFFBOARDING_TEMPLATES
    for tmpl in templates:
        db.add(OnboardingTask(process_id=proc.id, **tmpl))

    db.commit()
    db.refresh(proc)

    log_action(db, action=f"{process_type}_started", resource_type="onboarding",
               actor=current_admin, target_id=emp.id, target_name=emp.full_name,
               request=request, details={"process_type": process_type})

    return _serialize_process(proc)


@router.patch("/processes/{proc_id}")
def update_process(
    proc_id: UUID,
    status: Optional[str] = None,
    notes: Optional[str] = None,
    last_working_day: Optional[date] = None,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    proc = db.query(OnboardingProcess).filter(OnboardingProcess.id == proc_id).first()
    if not proc:
        raise HTTPException(404, "Process not found")
    if current_user.role == "employee":
        raise HTTPException(403, "Not authorized")

    if status:
        if status not in ("in_progress", "completed", "cancelled"):
            raise HTTPException(400, "Invalid status")
        proc.status = status
        if status == "completed":
            proc.completed_at = datetime.utcnow()
            # Offboarding complete → deactivate the employee
            if proc.process_type == "offboarding":
                _deactivate_employee(db, proc.employee_id)
    if notes is not None:
        proc.notes = notes
    if last_working_day is not None:
        proc.last_working_day = last_working_day

    db.commit()
    db.refresh(proc)
    return _serialize_process(proc)


@router.post("/processes/{proc_id}/tasks", status_code=201)
def add_task(
    proc_id: UUID,
    title: str,
    category: str,
    description: Optional[str] = None,
    assigned_to: Optional[UUID] = None,
    due_date: Optional[date] = None,
    is_required: bool = True,
    db: Session = Depends(get_db),
    _=Depends(require_hr_admin),
):
    proc = db.query(OnboardingProcess).filter(OnboardingProcess.id == proc_id).first()
    if not proc:
        raise HTTPException(404, "Process not found")

    max_order = max((t.order_index for t in proc.tasks), default=0)
    task = OnboardingTask(
        process_id=proc_id,
        title=title,
        category=category,
        description=description,
        assigned_to=assigned_to,
        due_date=due_date,
        is_required=is_required,
        order_index=max_order + 1,
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return _serialize_task(task)


@router.patch("/tasks/{task_id}")
def update_task(
    task_id: UUID,
    is_completed: Optional[bool] = None,
    assigned_to: Optional[UUID] = None,
    due_date: Optional[date] = None,
    title: Optional[str] = None,
    description: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    task = db.query(OnboardingTask).filter(OnboardingTask.id == task_id).first()
    if not task:
        raise HTTPException(404, "Task not found")

    if is_completed is not None:
        task.is_completed = is_completed
        task.completed_at  = datetime.utcnow() if is_completed else None
        task.completed_by  = current_user.id if is_completed else None

    if current_user.role in ("hr_admin", "super_admin", "manager"):
        if assigned_to is not None:
            task.assigned_to = assigned_to
        if due_date is not None:
            task.due_date = due_date
        if title is not None:
            task.title = title
        if description is not None:
            task.description = description

    db.commit()
    db.refresh(task)

    # Auto-complete process if all required tasks done
    proc = task.process
    if proc and proc.status == "in_progress" and all(t.is_completed for t in proc.tasks if t.is_required):
        proc.status = "completed"
        proc.completed_at = datetime.utcnow()
        db.commit()
        # Offboarding complete → deactivate the employee
        if proc.process_type == "offboarding":
            _deactivate_employee(db, proc.employee_id)

    return _serialize_task(task)


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: UUID, db: Session = Depends(get_db), _=Depends(require_hr_admin)):
    task = db.query(OnboardingTask).filter(OnboardingTask.id == task_id).first()
    if not task:
        raise HTTPException(404, "Task not found")
    db.delete(task)
    db.commit()
