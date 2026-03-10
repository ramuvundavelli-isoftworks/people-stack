from datetime import date, datetime
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_hr_admin
from app.models.employee import Employee
from app.models.performance import Goal, KPI, PerformanceReview, GoalStatus
from app.schemas.schemas import (
    GoalCreate, GoalUpdate, GoalOut,
    KPICreate, KPIUpdate, KPIOut,
    ReviewCreate, ReviewSelfUpdate, ReviewManagerUpdate, ReviewOut,
)

router = APIRouter(prefix="/performance", tags=["performance"])


# ── Goals ──────────────────────────────────────────────────────────────────────

@router.get("/goals", response_model=List[GoalOut])
def list_goals(
    employee_id: Optional[UUID] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    """List goals. Employees see only their own; admins can filter by employee."""
    is_admin = current_user.role in ("hr_admin", "super_admin")
    q = db.query(Goal)

    if is_admin and employee_id:
        q = q.filter(Goal.employee_id == employee_id)
    elif not is_admin:
        q = q.filter(Goal.employee_id == current_user.id)

    if status:
        q = q.filter(Goal.status == status)

    goals = q.order_by(Goal.target_date.asc()).all()

    # Auto-mark overdue goals
    today = date.today()
    for g in goals:
        if g.status == GoalStatus.in_progress and g.target_date < today:
            g.status = GoalStatus.overdue
    db.commit()

    return goals


@router.post("/goals", response_model=GoalOut, status_code=201)
def create_goal(
    data: GoalCreate,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    goal = Goal(
        employee_id=current_user.id,
        title=data.title,
        description=data.description,
        category=data.category,
        priority=data.priority,
        progress=data.progress,
        status=GoalStatus.not_started if data.progress == 0 else GoalStatus.in_progress,
        target_date=data.target_date,
    )
    db.add(goal)
    db.commit()
    db.refresh(goal)
    return goal


@router.patch("/goals/{goal_id}", response_model=GoalOut)
def update_goal(
    goal_id: UUID,
    data: GoalUpdate,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    goal = db.query(Goal).filter(Goal.id == goal_id).first()
    if not goal:
        raise HTTPException(404, "Goal not found")
    is_admin = current_user.role in ("hr_admin", "super_admin")
    if goal.employee_id != current_user.id and not is_admin:
        raise HTTPException(403, "Not authorized")

    for field, val in data.model_dump(exclude_none=True).items():
        setattr(goal, field, val)

    # Auto-set status based on progress if not explicitly set
    if data.progress is not None and data.status is None:
        if data.progress == 100:
            goal.status = GoalStatus.completed
        elif data.progress > 0:
            goal.status = GoalStatus.in_progress
        else:
            goal.status = GoalStatus.not_started

    goal.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(goal)
    return goal


@router.delete("/goals/{goal_id}", status_code=204)
def delete_goal(
    goal_id: UUID,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    goal = db.query(Goal).filter(Goal.id == goal_id).first()
    if not goal:
        raise HTTPException(404, "Goal not found")
    is_admin = current_user.role in ("hr_admin", "super_admin")
    if goal.employee_id != current_user.id and not is_admin:
        raise HTTPException(403, "Not authorized")
    db.delete(goal)
    db.commit()


# ── KPIs ───────────────────────────────────────────────────────────────────────

@router.get("/kpis", response_model=List[KPIOut])
def list_kpis(
    employee_id: Optional[UUID] = None,
    year: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    is_admin = current_user.role in ("hr_admin", "super_admin")
    q = db.query(KPI)

    if is_admin and employee_id:
        q = q.filter(KPI.employee_id == employee_id)
    elif not is_admin:
        q = q.filter(KPI.employee_id == current_user.id)

    if year:
        q = q.filter(KPI.year == year)

    return q.order_by(KPI.created_at.desc()).all()


@router.post("/kpis", response_model=KPIOut, status_code=201)
def create_kpi(
    data: KPICreate,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    kpi = KPI(
        employee_id=current_user.id,
        name=data.name,
        description=data.description,
        target_value=data.target_value,
        actual_value=data.actual_value,
        unit=data.unit,
        period=data.period,
        year=data.year or datetime.utcnow().year,
    )
    db.add(kpi)
    db.commit()
    db.refresh(kpi)
    return kpi


@router.patch("/kpis/{kpi_id}", response_model=KPIOut)
def update_kpi(
    kpi_id: UUID,
    data: KPIUpdate,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    kpi = db.query(KPI).filter(KPI.id == kpi_id).first()
    if not kpi:
        raise HTTPException(404, "KPI not found")
    is_admin = current_user.role in ("hr_admin", "super_admin")
    if kpi.employee_id != current_user.id and not is_admin:
        raise HTTPException(403, "Not authorized")
    for field, val in data.model_dump(exclude_none=True).items():
        setattr(kpi, field, val)
    kpi.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(kpi)
    return kpi


@router.delete("/kpis/{kpi_id}", status_code=204)
def delete_kpi(
    kpi_id: UUID,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    kpi = db.query(KPI).filter(KPI.id == kpi_id).first()
    if not kpi:
        raise HTTPException(404, "KPI not found")
    is_admin = current_user.role in ("hr_admin", "super_admin")
    if kpi.employee_id != current_user.id and not is_admin:
        raise HTTPException(403, "Not authorized")
    db.delete(kpi)
    db.commit()


# ── Reviews ────────────────────────────────────────────────────────────────────

@router.get("/reviews", response_model=List[ReviewOut])
def list_reviews(
    employee_id: Optional[UUID] = None,
    year: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    is_admin = current_user.role in ("hr_admin", "super_admin")
    q = db.query(PerformanceReview)

    if is_admin and employee_id:
        q = q.filter(PerformanceReview.employee_id == employee_id)
    elif not is_admin:
        q = q.filter(PerformanceReview.employee_id == current_user.id)

    if year:
        q = q.filter(PerformanceReview.year == year)

    return q.order_by(PerformanceReview.created_at.desc()).all()


@router.post("/reviews", response_model=ReviewOut, status_code=201)
def create_review(
    data: ReviewCreate,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
    _=Depends(require_hr_admin),
):
    # Check for duplicate
    existing = db.query(PerformanceReview).filter(
        PerformanceReview.employee_id == data.employee_id,
        PerformanceReview.review_period == data.review_period,
        PerformanceReview.year == data.year,
    ).first()
    if existing:
        raise HTTPException(400, "Review already exists for this period")

    review = PerformanceReview(
        employee_id=data.employee_id,
        reviewer_id=current_user.id,
        review_period=data.review_period,
        year=data.year,
    )
    db.add(review)
    db.commit()
    db.refresh(review)
    return review


@router.patch("/reviews/{review_id}/self", response_model=ReviewOut)
def submit_self_review(
    review_id: UUID,
    data: ReviewSelfUpdate,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    review = db.query(PerformanceReview).filter(PerformanceReview.id == review_id).first()
    if not review:
        raise HTTPException(404, "Review not found")
    if review.employee_id != current_user.id:
        raise HTTPException(403, "Not authorized")
    if review.status not in ("draft", "self_submitted"):
        raise HTTPException(400, "Review cannot be updated at this stage")

    review.self_rating = data.self_rating
    review.self_assessment = data.self_assessment
    review.strengths = data.strengths
    review.areas_for_improvement = data.areas_for_improvement
    review.status = "self_submitted"
    review.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(review)
    return review


@router.patch("/reviews/{review_id}/manager", response_model=ReviewOut)
def submit_manager_review(
    review_id: UUID,
    data: ReviewManagerUpdate,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
    _=Depends(require_hr_admin),
):
    review = db.query(PerformanceReview).filter(PerformanceReview.id == review_id).first()
    if not review:
        raise HTTPException(404, "Review not found")

    review.manager_rating = data.manager_rating
    review.manager_comments = data.manager_comments
    review.overall_rating = data.overall_rating
    review.reviewer_id = current_user.id
    review.status = "completed"
    review.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(review)
    return review


# ── Summary ────────────────────────────────────────────────────────────────────

@router.get("/summary")
def performance_summary(
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    """Quick stats for the performance dashboard header."""
    goals = db.query(Goal).filter(Goal.employee_id == current_user.id).all()
    kpis  = db.query(KPI).filter(KPI.employee_id == current_user.id).all()

    completed_goals  = sum(1 for g in goals if g.status == "completed")
    avg_kpi_achieve  = round(sum(k.achievement_pct for k in kpis) / len(kpis), 1) if kpis else 0

    return {
        "total_goals":     len(goals),
        "completed_goals": completed_goals,
        "in_progress_goals": sum(1 for g in goals if g.status == "in_progress"),
        "overdue_goals":   sum(1 for g in goals if g.status == "overdue"),
        "total_kpis":      len(kpis),
        "avg_kpi_achievement": avg_kpi_achieve,
    }
