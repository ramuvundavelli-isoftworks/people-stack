import uuid
from datetime import date, datetime
from sqlalchemy import Column, String, Enum, Date, DateTime, Numeric, ForeignKey, Boolean, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.core.database import Base
import enum


class UserRole(str, enum.Enum):
    employee  = "employee"
    manager   = "manager"
    hr_admin  = "hr_admin"
    super_admin = "super_admin"


class EmpStatus(str, enum.Enum):
    active     = "active"
    on_leave   = "on_leave"
    terminated = "terminated"
    probation  = "probation"


class Employee(Base):
    __tablename__ = "employees"

    id              = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    employee_code   = Column(String(20), unique=True, nullable=False)
    first_name      = Column(String(100), nullable=False)
    last_name       = Column(String(100), nullable=False)
    email           = Column(String(255), unique=True, nullable=False)
    phone           = Column(String(20))
    role            = Column(Enum(UserRole), nullable=False, default=UserRole.employee)
    job_title       = Column(String(150))
    department_id   = Column(UUID(as_uuid=True), ForeignKey("departments.id"), nullable=True)
    manager_id      = Column(UUID(as_uuid=True), ForeignKey("employees.id"), nullable=True)
    status          = Column(Enum(EmpStatus), nullable=False, default=EmpStatus.active)
    date_of_joining = Column(Date, nullable=False)
    date_of_birth   = Column(Date)
    salary          = Column(Numeric(12, 2), nullable=False, default=0)
    avatar_initials = Column(String(3))
    is_active       = Column(Boolean, default=True)
    password_hash   = Column(String(255))
    # ── Personal ────────────────────────────────────────────────────────
    gender              = Column(String(20))
    blood_group         = Column(String(10))
    emergency_contact_name  = Column(String(100))
    emergency_contact_phone = Column(String(30))
    # ── Address ─────────────────────────────────────────────────────────
    address_line1 = Column(String(255))
    address_line2 = Column(String(255))
    city          = Column(String(100))
    state         = Column(String(100))
    country       = Column(String(100), default="United States")
    zip_code      = Column(String(20))
    # ── Work settings ────────────────────────────────────────────────────
    employment_type = Column(String(30), default="full_time")   # full_time|part_time|contract|intern
    work_location   = Column(String(20), default="hybrid")       # office|remote|hybrid
    shift_start     = Column(String(10), default="09:00")
    shift_end       = Column(String(10), default="18:00")
    shift_type      = Column(String(20), default="flexible")     # morning|evening|night|flexible
    # ── Skills & Social ──────────────────────────────────────────────────
    skills       = Column(Text)          # JSON array string: '["Python","React"]'
    linkedin_url = Column(String(255))
    created_at   = Column(DateTime, default=datetime.utcnow)
    updated_at   = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    department    = relationship("Department", back_populates="employees", foreign_keys=[department_id])
    manager       = relationship("Employee", remote_side="Employee.id", foreign_keys=[manager_id])
    leave_requests = relationship("LeaveRequest", back_populates="employee", foreign_keys="LeaveRequest.employee_id")
    leave_balance  = relationship("LeaveBalance", back_populates="employee", uselist=False)
    attendance     = relationship("Attendance", back_populates="employee")
    payslips       = relationship("Payslip", back_populates="employee")
    notifications   = relationship("Notification", back_populates="employee")

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}"


class Department(Base):
    __tablename__ = "departments"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name        = Column(String(100), unique=True, nullable=False)
    description = Column(Text)
    head_id     = Column(UUID(as_uuid=True), ForeignKey("employees.id"), nullable=True)
    created_at  = Column(DateTime, default=datetime.utcnow)

    employees = relationship("Employee", back_populates="department", foreign_keys="Employee.department_id")
    head      = relationship("Employee", foreign_keys=[head_id])
