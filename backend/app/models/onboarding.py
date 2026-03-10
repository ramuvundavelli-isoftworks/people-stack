import uuid
from datetime import datetime
from sqlalchemy import Column, String, Boolean, DateTime, Date, Integer, Text, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.core.database import Base


class OnboardingProcess(Base):
    __tablename__ = "onboarding_processes"

    id            = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    employee_id   = Column(UUID(as_uuid=True), ForeignKey("employees.id", ondelete="CASCADE"), nullable=False, index=True)
    process_type  = Column(String(20), nullable=False)          # "onboarding" | "offboarding"
    status        = Column(String(20), nullable=False, default="in_progress")  # in_progress | completed | cancelled
    initiated_by  = Column(UUID(as_uuid=True), ForeignKey("employees.id", ondelete="SET NULL"), nullable=True)
    start_date    = Column(Date, nullable=True)
    last_working_day = Column(Date, nullable=True)              # offboarding only
    notes         = Column(Text, nullable=True)
    created_at    = Column(DateTime, default=datetime.utcnow)
    completed_at  = Column(DateTime, nullable=True)

    employee  = relationship("Employee", foreign_keys=[employee_id])
    initiator = relationship("Employee", foreign_keys=[initiated_by])
    tasks     = relationship("OnboardingTask", back_populates="process",
                             cascade="all, delete-orphan", order_by="OnboardingTask.order_index")


class OnboardingTask(Base):
    __tablename__ = "onboarding_tasks"

    id           = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    process_id   = Column(UUID(as_uuid=True), ForeignKey("onboarding_processes.id", ondelete="CASCADE"), nullable=False, index=True)
    title        = Column(String(255), nullable=False)
    description  = Column(Text, nullable=True)
    category     = Column(String(50), nullable=False)   # HR | IT | Equipment | Training | Finance | Admin
    assigned_to  = Column(UUID(as_uuid=True), ForeignKey("employees.id", ondelete="SET NULL"), nullable=True)
    due_date     = Column(Date, nullable=True)
    is_completed = Column(Boolean, default=False, nullable=False)
    completed_at = Column(DateTime, nullable=True)
    completed_by = Column(UUID(as_uuid=True), ForeignKey("employees.id", ondelete="SET NULL"), nullable=True)
    order_index  = Column(Integer, default=0)
    is_required  = Column(Boolean, default=True)
    created_at   = Column(DateTime, default=datetime.utcnow)

    process   = relationship("OnboardingProcess", back_populates="tasks")
    assignee  = relationship("Employee", foreign_keys=[assigned_to])
    completer = relationship("Employee", foreign_keys=[completed_by])
