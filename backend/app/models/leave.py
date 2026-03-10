import uuid
from datetime import datetime
from sqlalchemy import Column, String, Enum, Date, DateTime, Integer, Text, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.core.database import Base
import enum


class LeaveType(str, enum.Enum):
    annual       = "annual"
    sick         = "sick"
    wfh          = "wfh"
    maternity    = "maternity"
    paternity    = "paternity"
    unpaid       = "unpaid"
    compensatory = "compensatory"


class LeaveStatus(str, enum.Enum):
    pending   = "pending"
    approved  = "approved"
    rejected  = "rejected"
    cancelled = "cancelled"


class LeaveRequest(Base):
    __tablename__ = "leave_requests"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    employee_id = Column(UUID(as_uuid=True), ForeignKey("employees.id"), nullable=False)
    leave_type  = Column(Enum(LeaveType), nullable=False)
    from_date   = Column(Date, nullable=False)
    to_date     = Column(Date, nullable=False)
    days        = Column(Integer, nullable=False)
    reason      = Column(Text)
    status      = Column(Enum(LeaveStatus), default=LeaveStatus.pending)
    approved_by = Column(UUID(as_uuid=True), ForeignKey("employees.id"), nullable=True)
    approved_at = Column(DateTime, nullable=True)
    remarks     = Column(Text)
    ai_recommendation = Column(Text)      # AI suggestion stored here
    created_at  = Column(DateTime, default=datetime.utcnow)
    updated_at  = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    employee    = relationship("Employee", back_populates="leave_requests", foreign_keys=[employee_id])
    approver    = relationship("Employee", foreign_keys=[approved_by])


class LeaveBalance(Base):
    __tablename__ = "leave_balances"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    employee_id = Column(UUID(as_uuid=True), ForeignKey("employees.id"), unique=True, nullable=False)
    year        = Column(Integer, default=lambda: datetime.utcnow().year)
    annual      = Column(Integer, default=12)
    sick        = Column(Integer, default=5)
    wfh         = Column(Integer, default=15)
    maternity   = Column(Integer, default=90)
    paternity   = Column(Integer, default=10)
    used_annual = Column(Integer, default=0)
    used_sick   = Column(Integer, default=0)
    used_wfh    = Column(Integer, default=0)
    updated_at  = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    employee = relationship("Employee", back_populates="leave_balance")

    @property
    def remaining_annual(self):
        return self.annual - self.used_annual

    @property
    def remaining_sick(self):
        return self.sick - self.used_sick

    @property
    def remaining_wfh(self):
        return self.wfh - self.used_wfh
