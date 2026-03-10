import uuid
from datetime import date, datetime
from sqlalchemy import Column, String, Text, Enum, DateTime, Date, ForeignKey, Numeric
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.core.database import Base
import enum


class ExpenseCategory(str, enum.Enum):
    food          = "food"
    transport     = "transport"
    accommodation = "accommodation"
    equipment     = "equipment"
    training      = "training"
    medical       = "medical"
    other         = "other"


class ExpenseStatus(str, enum.Enum):
    draft     = "draft"
    submitted = "submitted"
    approved  = "approved"
    rejected  = "rejected"
    paid      = "paid"


class Expense(Base):
    __tablename__ = "expenses"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    employee_id = Column(UUID(as_uuid=True), ForeignKey("employees.id"), nullable=False)
    title       = Column(String(200), nullable=False)
    category    = Column(Enum(ExpenseCategory), default=ExpenseCategory.other)
    amount      = Column(Numeric(12, 2), nullable=False)
    currency    = Column(String(10), default="USD")
    expense_date= Column(Date, nullable=False)
    description = Column(Text)
    receipt_url = Column(String(500))
    status      = Column(Enum(ExpenseStatus), default=ExpenseStatus.draft)
    approved_by = Column(UUID(as_uuid=True), ForeignKey("employees.id"), nullable=True)
    notes       = Column(Text)
    created_at  = Column(DateTime, default=datetime.utcnow)
    updated_at  = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    employee    = relationship("Employee", foreign_keys=[employee_id])
    approver    = relationship("Employee", foreign_keys=[approved_by])
