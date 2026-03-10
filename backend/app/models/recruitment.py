import uuid
from datetime import date, datetime
from sqlalchemy import Column, String, Text, Enum, DateTime, Date, Integer, ForeignKey, Numeric
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.core.database import Base
import enum


class JobStatus(str, enum.Enum):
    open    = "open"
    paused  = "paused"
    closed  = "closed"


class JobType(str, enum.Enum):
    full_time  = "full_time"
    part_time  = "part_time"
    contract   = "contract"
    internship = "internship"


class ApplicationStatus(str, enum.Enum):
    applied    = "applied"
    screening  = "screening"
    interview  = "interview"
    offer      = "offer"
    hired      = "hired"
    rejected   = "rejected"


class JobPosting(Base):
    __tablename__ = "job_postings"

    id           = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title        = Column(String(200), nullable=False)
    department   = Column(String(100))
    location     = Column(String(100))
    job_type     = Column(Enum(JobType), default=JobType.full_time)
    description  = Column(Text)
    requirements = Column(Text)
    salary_min   = Column(Integer)
    salary_max   = Column(Integer)
    openings     = Column(Integer, default=1)
    status       = Column(Enum(JobStatus), default=JobStatus.open)
    deadline     = Column(Date)
    created_by   = Column(UUID(as_uuid=True), ForeignKey("employees.id"))
    created_at   = Column(DateTime, default=datetime.utcnow)

    candidates   = relationship("Candidate", back_populates="job", cascade="all, delete-orphan")
    creator      = relationship("Employee", foreign_keys=[created_by])


class Candidate(Base):
    __tablename__ = "candidates"

    id               = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    job_id           = Column(UUID(as_uuid=True), ForeignKey("job_postings.id"), nullable=False)
    full_name        = Column(String(200), nullable=False)
    email            = Column(String(200))
    phone            = Column(String(50))
    experience_years = Column(Integer, default=0)
    resume_url       = Column(String(500))
    status           = Column(Enum(ApplicationStatus), default=ApplicationStatus.applied)
    notes            = Column(Text)
    applied_at       = Column(DateTime, default=datetime.utcnow)
    updated_at       = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    job              = relationship("JobPosting", back_populates="candidates")
