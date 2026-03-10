from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session
from typing import List, Optional
from uuid import UUID
import uuid

from app.core.database import get_db
from app.core.security import get_current_user, require_hr_admin, hash_password
from app.api.v1.endpoints.notifications import create_notification
from app.models.employee import Employee, Department
from app.models.leave import LeaveBalance
from app.schemas.schemas import EmployeeCreate, EmployeeUpdate, EmployeeOut, DepartmentOut

router = APIRouter(prefix="/employees", tags=["employees"])


def _make_code(db: Session) -> str:
    count = db.query(Employee).count()
    return f"EMP{count + 1:04d}"


@router.get("", response_model=List[EmployeeOut])
def list_employees(
    search: Optional[str] = Query(None),
    dept_id: Optional[UUID] = None,
    status: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    q = db.query(Employee)
    if search:
        q = q.filter(
            (Employee.first_name.ilike(f"%{search}%")) |
            (Employee.last_name.ilike(f"%{search}%")) |
            (Employee.email.ilike(f"%{search}%")) |
            (Employee.job_title.ilike(f"%{search}%"))
        )
    if dept_id:
        q = q.filter(Employee.department_id == dept_id)
    if status:
        q = q.filter(Employee.status == status)
    emps = q.offset(skip).limit(limit).all()
    # hide salaries from ordinary employees viewing others
    if current_user.role == "employee":
        for e in emps:
            if e.id != current_user.id:
                e.salary = None
    return emps


@router.get("/org-chart")
def org_chart(
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    emps = db.query(Employee).filter(Employee.is_active == True).all()
    return [
        {
            "id": str(e.id),
            "name": e.full_name,
            "job_title": e.job_title or "",
            "department": e.department.name if e.department else None,
            "avatar_initials": e.avatar_initials or "?",
            "manager_id": str(e.manager_id) if e.manager_id else None,
            "role": e.role,
        }
        for e in emps
    ]


@router.get("/{emp_id}", response_model=EmployeeOut)
def get_employee(emp_id: UUID, db: Session = Depends(get_db), current_user: Employee = Depends(get_current_user)):
    emp = db.query(Employee).filter(Employee.id == emp_id).first()
    if not emp:
        raise HTTPException(404, "Employee not found")
    if current_user.role == "employee" and emp.id != current_user.id:
        emp.salary = None
    return emp


@router.post("", response_model=EmployeeOut, status_code=201)
def create_employee(
    request: Request,
    data: EmployeeCreate,
    db: Session = Depends(get_db),
    current_admin=Depends(require_hr_admin),
):
    if db.query(Employee).filter(Employee.email == data.email).first():
        raise HTTPException(400, "Email already registered")

    emp = Employee(
        employee_code=_make_code(db),
        first_name=data.first_name,
        last_name=data.last_name,
        email=data.email,
        phone=data.phone,
        job_title=data.job_title,
        role=data.role,
        department_id=data.department_id,
        manager_id=data.manager_id,
        date_of_joining=data.date_of_joining,
        salary=data.salary,
        avatar_initials=(data.first_name[0] + data.last_name[0]).upper(),
        password_hash=hash_password(data.password),
    )
    db.add(emp)
    db.flush()

    # Create default leave balance
    lb = LeaveBalance(employee_id=emp.id)
    db.add(lb)
    db.commit()
    # notify the new employee
    try:
        create_notification(db, emp.id, "Your employee account has been created.")
    except Exception:
        pass
    db.refresh(emp)

    from app.api.v1.endpoints.audit import log_action
    log_action(db, action="employee_created", resource_type="employee", actor=current_admin,
               target_id=emp.id, target_name=emp.full_name, request=request,
               details={"email": emp.email, "role": emp.role, "job_title": emp.job_title})
    return emp


@router.patch("/{emp_id}", response_model=EmployeeOut)
def update_employee(
    emp_id: UUID,
    request: Request,
    data: EmployeeUpdate,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    emp = db.query(Employee).filter(Employee.id == emp_id).first()
    if not emp:
        raise HTTPException(404, "Employee not found")
    # allow if current_user is HR admin or updating their own record
    if current_user.id != emp.id and current_user.role not in ("hr_admin", "super_admin"):
        raise HTTPException(status_code=403, detail="Not authorized to update this employee")
    changed_fields = list(data.model_dump(exclude_none=True).keys())
    for field, val in data.model_dump(exclude_none=True).items():
        setattr(emp, field, val)
    db.commit()
    db.refresh(emp)

    from app.api.v1.endpoints.audit import log_action
    log_action(db, action="employee_updated", resource_type="employee", actor=current_user,
               target_id=emp.id, target_name=emp.full_name, request=request,
               details={"fields_changed": changed_fields})
    return emp


@router.delete("/{emp_id}", status_code=204)
def delete_employee(emp_id: UUID, request: Request, db: Session = Depends(get_db), current_admin=Depends(require_hr_admin)):
    emp = db.query(Employee).filter(Employee.id == emp_id).first()
    if not emp:
        raise HTTPException(404, "Employee not found")
    emp.status = "terminated"
    emp.is_active = False
    db.commit()

    from app.api.v1.endpoints.audit import log_action
    log_action(db, action="employee_terminated", resource_type="employee", actor=current_admin,
               target_id=emp.id, target_name=emp.full_name, request=request)


# ── Departments ────────────────────────────────────────────────────────────────
dept_router = APIRouter(prefix="/departments", tags=["departments"])

@dept_router.get("", response_model=List[DepartmentOut])
def list_departments(db: Session = Depends(get_db), _=Depends(get_current_user)):
    return db.query(Department).all()

@dept_router.post("", response_model=DepartmentOut, status_code=201)
def create_department(name: str, description: Optional[str] = None, db: Session = Depends(get_db), _=Depends(require_hr_admin)):
    dept = Department(name=name, description=description)
    db.add(dept)
    db.commit()
    db.refresh(dept)
    return dept
