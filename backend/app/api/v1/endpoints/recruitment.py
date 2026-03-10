from datetime import datetime
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_hr_admin
from app.models.employee import Employee
from app.models.recruitment import JobPosting, Candidate, JobStatus, ApplicationStatus

router = APIRouter(prefix="/recruitment", tags=["recruitment"])


# ── Job Postings ───────────────────────────────────────────────────────────────

@router.get("/jobs")
def list_jobs(
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    q = db.query(JobPosting)
    if status:
        q = q.filter(JobPosting.status == status)
    jobs = q.order_by(JobPosting.created_at.desc()).all()
    result = []
    for j in jobs:
        count = db.query(Candidate).filter(Candidate.job_id == j.id).count()
        result.append({
            "id": str(j.id), "title": j.title, "department": j.department,
            "location": j.location, "job_type": j.job_type, "status": j.status,
            "openings": j.openings, "deadline": str(j.deadline) if j.deadline else None,
            "salary_min": j.salary_min, "salary_max": j.salary_max,
            "description": j.description, "requirements": j.requirements,
            "created_at": str(j.created_at), "applicant_count": count,
        })
    return result


@router.post("/jobs", status_code=201)
def create_job(
    data: dict,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(require_hr_admin),
):
    job = JobPosting(
        title=data["title"],
        department=data.get("department"),
        location=data.get("location"),
        job_type=data.get("job_type", "full_time"),
        description=data.get("description"),
        requirements=data.get("requirements"),
        salary_min=data.get("salary_min"),
        salary_max=data.get("salary_max"),
        openings=data.get("openings", 1),
        deadline=data.get("deadline"),
        created_by=current_user.id,
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    return {"id": str(job.id), "title": job.title, "status": job.status}


@router.patch("/jobs/{job_id}")
def update_job(
    job_id: UUID,
    data: dict,
    db: Session = Depends(get_db),
    _=Depends(require_hr_admin),
):
    job = db.query(JobPosting).filter(JobPosting.id == job_id).first()
    if not job:
        raise HTTPException(404, "Job not found")
    for k, v in data.items():
        if hasattr(job, k) and v is not None:
            setattr(job, k, v)
    db.commit()
    return {"id": str(job.id), "status": job.status}


@router.delete("/jobs/{job_id}", status_code=204)
def delete_job(
    job_id: UUID,
    db: Session = Depends(get_db),
    _=Depends(require_hr_admin),
):
    job = db.query(JobPosting).filter(JobPosting.id == job_id).first()
    if not job:
        raise HTTPException(404, "Job not found")
    db.delete(job)
    db.commit()


# ── Candidates ─────────────────────────────────────────────────────────────────

@router.get("/jobs/{job_id}/candidates")
def list_candidates(
    job_id: UUID,
    db: Session = Depends(get_db),
    _: Employee = Depends(get_current_user),
):
    candidates = db.query(Candidate).filter(Candidate.job_id == job_id).order_by(Candidate.applied_at.desc()).all()
    return [
        {"id": str(c.id), "full_name": c.full_name, "email": c.email, "phone": c.phone,
         "experience_years": c.experience_years, "status": c.status, "notes": c.notes,
         "applied_at": str(c.applied_at), "job_id": str(c.job_id)}
        for c in candidates
    ]


@router.post("/jobs/{job_id}/candidates", status_code=201)
def add_candidate(
    job_id: UUID,
    data: dict,
    db: Session = Depends(get_db),
    _=Depends(require_hr_admin),
):
    job = db.query(JobPosting).filter(JobPosting.id == job_id).first()
    if not job:
        raise HTTPException(404, "Job not found")
    c = Candidate(
        job_id=job_id,
        full_name=data["full_name"],
        email=data.get("email"),
        phone=data.get("phone"),
        experience_years=data.get("experience_years", 0),
        notes=data.get("notes"),
    )
    db.add(c)
    db.commit()
    db.refresh(c)
    return {"id": str(c.id), "full_name": c.full_name, "status": c.status}


@router.patch("/candidates/{candidate_id}")
def update_candidate(
    candidate_id: UUID,
    data: dict,
    db: Session = Depends(get_db),
    _=Depends(require_hr_admin),
):
    c = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not c:
        raise HTTPException(404, "Candidate not found")
    for k, v in data.items():
        if hasattr(c, k) and v is not None:
            setattr(c, k, v)
    c.updated_at = datetime.utcnow()
    db.commit()
    return {"id": str(c.id), "status": c.status}


@router.delete("/candidates/{candidate_id}", status_code=204)
def delete_candidate(
    candidate_id: UUID,
    db: Session = Depends(get_db),
    _=Depends(require_hr_admin),
):
    c = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not c:
        raise HTTPException(404, "Candidate not found")
    db.delete(c)
    db.commit()


@router.get("/stats")
def recruitment_stats(
    db: Session = Depends(get_db),
    _: Employee = Depends(get_current_user),
):
    total_jobs    = db.query(JobPosting).count()
    open_jobs     = db.query(JobPosting).filter(JobPosting.status == "open").count()
    total_apps    = db.query(Candidate).count()
    hired         = db.query(Candidate).filter(Candidate.status == "hired").count()
    interviewing  = db.query(Candidate).filter(Candidate.status == "interview").count()
    return {
        "total_jobs": total_jobs, "open_jobs": open_jobs,
        "total_applicants": total_apps, "hired": hired, "interviewing": interviewing,
    }
