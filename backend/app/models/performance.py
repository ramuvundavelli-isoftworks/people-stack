import uuid
from datetime import date, datetime
from sqlalchemy import Column, String, Enum, Date, DateTime, Integer, Text, ForeignKey, Numeric
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.core.database import Base
import enum


class GoalCategory(str, enum.Enum):
    professional = "professional"
    personal     = "personal"
    team         = "team"
    learning     = "learning"


class GoalPriority(str, enum.Enum):
    low    = "low"
    medium = "medium"
    high   = "high"


class GoalStatus(str, enum.Enum):
    not_started = "not_started"
    in_progress = "in_progress"
    completed   = "completed"
    overdue     = "overdue"
    cancelled   = "cancelled"


class ReviewPeriod(str, enum.Enum):
    q1     = "Q1"
    q2     = "Q2"
    q3     = "Q3"
    q4     = "Q4"
    annual = "Annual"


class ReviewStatus(str, enum.Enum):
    draft             = "draft"
    self_submitted    = "self_submitted"
    manager_review    = "manager_review"
    completed         = "completed"


class Goal(Base):
    __tablename__ = "goals"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    employee_id = Column(UUID(as_uuid=True), ForeignKey("employees.id"), nullable=False)
    title       = Column(String(200), nullable=False)
    description = Column(Text)
    category    = Column(Enum(GoalCategory), default=GoalCategory.professional)
    priority    = Column(Enum(GoalPriority), default=GoalPriority.medium)
    progress    = Column(Integer, default=0)          # 0-100
    status      = Column(Enum(GoalStatus), default=GoalStatus.not_started)
    target_date = Column(Date, nullable=False)
    created_at  = Column(DateTime, default=datetime.utcnow)
    updated_at  = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    employee = relationship("Employee", foreign_keys=[employee_id])


class KPI(Base):
    __tablename__ = "kpis"

    id           = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    employee_id  = Column(UUID(as_uuid=True), ForeignKey("employees.id"), nullable=False)
    name         = Column(String(200), nullable=False)
    description  = Column(Text)
    target_value = Column(Numeric(12, 2), nullable=False)
    actual_value = Column(Numeric(12, 2), default=0)
    unit         = Column(String(30), default="%")    # %, $, units, hrs, etc.
    period       = Column(Enum(ReviewPeriod), default=ReviewPeriod.annual)
    year         = Column(Integer, default=lambda: datetime.utcnow().year)
    created_at   = Column(DateTime, default=datetime.utcnow)
    updated_at   = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    employee = relationship("Employee", foreign_keys=[employee_id])

    @property
    def achievement_pct(self) -> float:
        if not self.target_value:
            return 0.0
        return round(float(self.actual_value or 0) / float(self.target_value) * 100, 1)


class PerformanceReview(Base):
    __tablename__ = "performance_reviews"

    id                   = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    employee_id          = Column(UUID(as_uuid=True), ForeignKey("employees.id"), nullable=False)
    reviewer_id          = Column(UUID(as_uuid=True), ForeignKey("employees.id"), nullable=True)
    review_period        = Column(Enum(ReviewPeriod), nullable=False)
    year                 = Column(Integer, nullable=False)
    status               = Column(Enum(ReviewStatus), default=ReviewStatus.draft)

    # Self assessment
    self_rating          = Column(Integer)           # 1-5
    self_assessment      = Column(Text)
    strengths            = Column(Text)
    areas_for_improvement = Column(Text)

    # Manager assessment
    manager_rating       = Column(Integer)           # 1-5
    manager_comments     = Column(Text)
    overall_rating       = Column(Integer)           # 1-5, set by manager

    created_at           = Column(DateTime, default=datetime.utcnow)
    updated_at           = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    employee = relationship("Employee", foreign_keys=[employee_id])
    reviewer = relationship("Employee", foreign_keys=[reviewer_id])
