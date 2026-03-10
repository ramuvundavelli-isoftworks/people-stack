from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import verify_password, create_access_token, get_current_user
from app.models.employee import Employee
from app.schemas.schemas import LoginRequest, TokenResponse

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=TokenResponse)
def login(request: Request, form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    from app.api.v1.endpoints.audit import log_action
    emp = db.query(Employee).filter(Employee.email == form.username).first()
    if not emp or not verify_password(form.password, emp.password_hash or ""):
        log_action(db, action="login_failed", resource_type="auth",
                   target_name=form.username, request=request,
                   details={"email": form.username})
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                            detail="Incorrect email or password")

    if not emp.is_active or emp.status == "terminated":
        log_action(db, action="login_failed", resource_type="auth",
                   target_name=form.username, request=request,
                   details={"email": form.username, "reason": "account_deactivated"})
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,
                            detail="Your account has been deactivated. Please contact HR.")

    token = create_access_token({"sub": str(emp.id)})
    log_action(db, action="login", resource_type="auth", actor=emp, request=request,
               details={"role": emp.role})
    return {
        "access_token": token,
        "token_type": "bearer",
        "employee": {
            "id": str(emp.id),
            "name": emp.full_name,
            "email": emp.email,
            "role": emp.role,
            "job_title": emp.job_title,
            "avatar_initials": emp.avatar_initials,
        },
    }


@router.get("/me")
def me(current_user: Employee = Depends(get_current_user)):
    lb = current_user.leave_balance
    return {
        "id": str(current_user.id),
        "name": current_user.full_name,
        "email": current_user.email,
        "role": current_user.role,
        "job_title": current_user.job_title,
        "department": current_user.department.name if current_user.department else None,
        "salary": float(current_user.salary),
        "avatar_initials": current_user.avatar_initials,
        "leave_balance": {
            "annual": lb.remaining_annual if lb else 12,
            "sick": lb.remaining_sick if lb else 5,
            "wfh": lb.remaining_wfh if lb else 15,
        } if lb else None,
    }


@router.post("/logout")
def logout(current_user: Employee = Depends(get_current_user)):
    """Logout endpoint.

    Currently this is a no-op on the server side, but the route exists to allow
    clients to hit it for symmetry and future token revocation logic.
    """
    return {"msg": "logged out"}
