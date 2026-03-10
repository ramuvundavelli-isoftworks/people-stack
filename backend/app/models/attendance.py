import uuid
from datetime import datetime
from sqlalchemy import Column, String, Enum, Date, DateTime, Time, Numeric, ForeignKey, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.core.database import Base
import enum


class AttendanceStatus(str, enum.Enum):
    present  = "present"
    absent   = "absent"
    wfh      = "wfh"
    leave    = "leave"
    holiday  = "holiday"
    half_day = "half_day"


class Attendance(Base):
    __tablename__ = "attendance"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    employee_id = Column(UUID(as_uuid=True), ForeignKey("employees.id"), nullable=False)
    date        = Column(Date, nullable=False)
    status      = Column(Enum(AttendanceStatus), nullable=False, default=AttendanceStatus.present)
    clock_in    = Column(DateTime, nullable=True)
    clock_out   = Column(DateTime, nullable=True)
    hours_worked = Column(Numeric(4, 2), default=0)
    notes       = Column(Text)
    created_at  = Column(DateTime, default=datetime.utcnow)

    employee = relationship("Employee", back_populates="attendance")
