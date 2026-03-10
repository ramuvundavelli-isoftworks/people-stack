import uuid
from datetime import date, datetime
from sqlalchemy import Column, String, Text, Enum, DateTime, Date, ForeignKey, Numeric, Integer
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.core.database import Base
import enum


class TimesheetStatus(str, enum.Enum):
    draft     = "draft"
    submitted = "submitted"
    approved  = "approved"
    rejected  = "rejected"


class TimesheetEntry(Base):
    __tablename__ = "timesheet_entries"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    employee_id = Column(UUID(as_uuid=True), ForeignKey("employees.id"), nullable=False)
    entry_date  = Column(Date, nullable=False)
    hours       = Column(Numeric(4, 2), nullable=False)
    project     = Column(String(200))
    task        = Column(String(300))
    description = Column(Text)
    status      = Column(Enum(TimesheetStatus), default=TimesheetStatus.draft)
    approved_by = Column(UUID(as_uuid=True), ForeignKey("employees.id"), nullable=True)
    week_start  = Column(Date)   # Monday of the week
    created_at  = Column(DateTime, default=datetime.utcnow)
    updated_at  = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    employee    = relationship("Employee", foreign_keys=[employee_id])
    approver    = relationship("Employee", foreign_keys=[approved_by])
