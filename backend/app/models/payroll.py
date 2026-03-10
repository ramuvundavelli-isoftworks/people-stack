import uuid
from datetime import datetime
from sqlalchemy import Column, String, Enum, DateTime, Numeric, Integer, ForeignKey, Text, Boolean
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.core.database import Base
import enum


class PayStatus(str, enum.Enum):
    draft      = "draft"
    processing = "processing"
    paid       = "paid"
    failed     = "failed"


class Payslip(Base):
    __tablename__ = "payslips"

    id              = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    employee_id     = Column(UUID(as_uuid=True), ForeignKey("employees.id"), nullable=False)
    month           = Column(Integer, nullable=False)   # 1–12
    year            = Column(Integer, nullable=False)
    basic           = Column(Numeric(12, 2), default=0)
    hra             = Column(Numeric(12, 2), default=0)
    bonus           = Column(Numeric(12, 2), default=0)
    other_allowances = Column(Numeric(12, 2), default=0)
    tax_deduction   = Column(Numeric(12, 2), default=0)
    pf_deduction    = Column(Numeric(12, 2), default=0)
    other_deductions = Column(Numeric(12, 2), default=0)
    gross           = Column(Numeric(12, 2), default=0)
    net_pay         = Column(Numeric(12, 2), default=0)
    status          = Column(Enum(PayStatus), default=PayStatus.draft)
    paid_at         = Column(DateTime, nullable=True)
    anomaly_flag    = Column(Boolean, default=False)
    anomaly_note    = Column(Text)           # AI-generated anomaly description
    created_at      = Column(DateTime, default=datetime.utcnow)

    employee = relationship("Employee", back_populates="payslips")
