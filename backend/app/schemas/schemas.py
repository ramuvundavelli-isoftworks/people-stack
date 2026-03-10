from pydantic import BaseModel, EmailStr, field_validator
from typing import Optional, List
from datetime import date, datetime
from uuid import UUID
from enum import Enum


# ── Auth ──────────────────────────────────────────────────────────────────────
class LoginRequest(BaseModel):
    email: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    employee: dict


# ── Department ────────────────────────────────────────────────────────────────
class DepartmentOut(BaseModel):
    id: UUID
    name: str
    description: Optional[str] = None
    class Config: from_attributes = True


# ── Employee ──────────────────────────────────────────────────────────────────
class EmployeeCreate(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    phone: Optional[str] = None
    job_title: Optional[str] = None
    role: str = "employee"
    department_id: Optional[UUID] = None
    manager_id: Optional[UUID] = None
    date_of_joining: date
    salary: float
    password: str
    # Personal
    gender: Optional[str] = None
    blood_group: Optional[str] = None
    date_of_birth: Optional[date] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    # Address
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    country: Optional[str] = None
    zip_code: Optional[str] = None
    # Work
    employment_type: Optional[str] = "full_time"
    work_location: Optional[str] = "hybrid"
    shift_start: Optional[str] = "09:00"
    shift_end: Optional[str] = "18:00"
    shift_type: Optional[str] = "flexible"
    skills: Optional[str] = None
    linkedin_url: Optional[str] = None

class EmployeeUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    job_title: Optional[str] = None
    department_id: Optional[UUID] = None
    manager_id: Optional[UUID] = None
    salary: Optional[float] = None
    status: Optional[str] = None
    role: Optional[str] = None
    # Personal
    gender: Optional[str] = None
    blood_group: Optional[str] = None
    date_of_birth: Optional[date] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    # Address
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    country: Optional[str] = None
    zip_code: Optional[str] = None
    # Work
    employment_type: Optional[str] = None
    work_location: Optional[str] = None
    shift_start: Optional[str] = None
    shift_end: Optional[str] = None
    shift_type: Optional[str] = None
    skills: Optional[str] = None
    linkedin_url: Optional[str] = None

class EmployeeOut(BaseModel):
    id: UUID
    employee_code: str
    first_name: str
    last_name: str
    full_name: str
    email: str
    phone: Optional[str] = None
    role: str
    job_title: Optional[str] = None
    status: str
    date_of_joining: date
    date_of_birth: Optional[date] = None
    salary: Optional[float] = None
    avatar_initials: Optional[str] = None
    manager_id: Optional[UUID] = None
    department: Optional[DepartmentOut] = None
    # Personal
    gender: Optional[str] = None
    blood_group: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    # Address
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    country: Optional[str] = None
    zip_code: Optional[str] = None
    # Work
    employment_type: Optional[str] = None
    work_location: Optional[str] = None
    shift_start: Optional[str] = None
    shift_end: Optional[str] = None
    shift_type: Optional[str] = None
    skills: Optional[str] = None
    linkedin_url: Optional[str] = None
    class Config: from_attributes = True

class EmployeeMe(EmployeeOut):
    """Current user — includes leave balance."""
    leave_balance: Optional[dict] = None


# ── Leave ─────────────────────────────────────────────────────────────────────
class LeaveCreate(BaseModel):
    leave_type: str
    from_date: date
    to_date: date
    reason: Optional[str] = None

    @field_validator("to_date")
    @classmethod
    def to_after_from(cls, v, info):
        if "from_date" in info.data and v < info.data["from_date"]:
            raise ValueError("to_date must be >= from_date")
        return v

class LeaveOut(BaseModel):
    id: UUID
    leave_type: str
    from_date: date
    to_date: date
    days: int
    reason: Optional[str] = None
    status: str
    ai_recommendation: Optional[str] = None
    created_at: datetime
    employee: Optional[EmployeeOut] = None
    class Config: from_attributes = True

class LeaveAction(BaseModel):
    action: str   # "approve" | "reject"
    remarks: Optional[str] = None

class LeaveBalanceOut(BaseModel):
    annual: int
    sick: int
    wfh: int
    used_annual: int
    used_sick: int
    used_wfh: int
    remaining_annual: int
    remaining_sick: int
    remaining_wfh: int
    class Config: from_attributes = True


# ── Attendance ────────────────────────────────────────────────────────────────
class AttendanceOut(BaseModel):
    id: UUID
    date: date
    status: str
    clock_in: Optional[datetime] = None
    clock_out: Optional[datetime] = None
    hours_worked: Optional[float] = None
    class Config: from_attributes = True

class ClockIn(BaseModel):
    status: str = "present"   # "present" | "wfh"

class ClockOut(BaseModel):
    notes: Optional[str] = None


# ── Payroll ───────────────────────────────────────────────────────────────────
class PayslipOut(BaseModel):
    id: UUID
    month: int
    year: int
    basic: float
    hra: float
    bonus: float
    other_allowances: float
    tax_deduction: float
    pf_deduction: float
    other_deductions: float
    gross: float
    net_pay: float
    status: str
    anomaly_flag: bool
    anomaly_note: Optional[str] = None
    paid_at: Optional[datetime] = None
    employee_name: Optional[str] = None

    @classmethod
    def from_orm_with_name(cls, slip, employee):
        data = cls.from_orm(slip)
        data.employee_name = employee.full_name if employee else None
        return data

    class Config: from_attributes = True


# ── Policy ────────────────────────────────────────────────────────────────────
class PolicyCreate(BaseModel):
    title: str
    category: Optional[str] = None
    content: str
    icon: Optional[str] = "📄"

class PolicyOut(BaseModel):
    id: UUID
    title: str
    category: Optional[str] = None
    summary: Optional[str] = None
    icon: Optional[str] = None
    version: str
    updated_at: datetime
    class Config: from_attributes = True

class PolicyDetail(PolicyOut):
    content: str


# ── Chat ──────────────────────────────────────────────────────────────────────
class ChatMessage(BaseModel):
    message: str
    session_id: Optional[str] = None

class ChatResponse(BaseModel):
    reply: str
    session_id: str
    sources: List[str] = []   # policy titles used in RAG


# ── Dashboard ─────────────────────────────────────────────────────────────────
class DashboardStats(BaseModel):
    total_employees: int
    present_today: int
    wfh_today: int
    on_leave_today: int
    pending_leaves: int
    monthly_payroll: float
    attendance_rate: float


# ── Notifications ─────────────────────────────────────────────────────────────
class NotificationOut(BaseModel):
    id: UUID
    message: str
    is_read: bool
    created_at: datetime
    class Config: from_attributes = True


# ── Performance ────────────────────────────────────────────────────────────────

class GoalCreate(BaseModel):
    title: str
    description: Optional[str] = None
    category: str = "professional"
    priority: str = "medium"
    target_date: date
    progress: int = 0

class GoalUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    priority: Optional[str] = None
    progress: Optional[int] = None
    status: Optional[str] = None
    target_date: Optional[date] = None

class GoalOut(BaseModel):
    id: UUID
    employee_id: UUID
    title: str
    description: Optional[str] = None
    category: str
    priority: str
    progress: int
    status: str
    target_date: date
    created_at: datetime
    updated_at: datetime
    employee: Optional["EmployeeOut"] = None
    class Config: from_attributes = True


class KPICreate(BaseModel):
    name: str
    description: Optional[str] = None
    target_value: float
    actual_value: float = 0
    unit: str = "%"
    period: str = "Annual"
    year: Optional[int] = None

class KPIUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    target_value: Optional[float] = None
    actual_value: Optional[float] = None
    unit: Optional[str] = None
    period: Optional[str] = None

class KPIOut(BaseModel):
    id: UUID
    employee_id: UUID
    name: str
    description: Optional[str] = None
    target_value: float
    actual_value: float
    unit: str
    period: str
    year: int
    achievement_pct: float
    created_at: datetime
    updated_at: datetime
    employee: Optional["EmployeeOut"] = None
    class Config: from_attributes = True


class ReviewCreate(BaseModel):
    employee_id: UUID
    review_period: str
    year: int

class ReviewSelfUpdate(BaseModel):
    self_rating: int
    self_assessment: str
    strengths: Optional[str] = None
    areas_for_improvement: Optional[str] = None

class ReviewManagerUpdate(BaseModel):
    manager_rating: int
    manager_comments: Optional[str] = None
    overall_rating: int

class ReviewOut(BaseModel):
    id: UUID
    employee_id: UUID
    reviewer_id: Optional[UUID] = None
    review_period: str
    year: int
    status: str
    self_rating: Optional[int] = None
    self_assessment: Optional[str] = None
    strengths: Optional[str] = None
    areas_for_improvement: Optional[str] = None
    manager_rating: Optional[int] = None
    manager_comments: Optional[str] = None
    overall_rating: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    employee: Optional["EmployeeOut"] = None
    reviewer: Optional["EmployeeOut"] = None
    class Config: from_attributes = True


# ── Announcements ─────────────────────────────────────────────────────────────
class AnnouncementCreate(BaseModel):
    title: str
    content: str
    priority: str = "normal"

class AnnouncementOut(BaseModel):
    id: UUID
    title: str
    content: str
    priority: str
    created_at: datetime
    author: Optional[EmployeeOut] = None
    class Config: from_attributes = True


# ── Holidays ──────────────────────────────────────────────────────────────────
class HolidayCreate(BaseModel):
    name: str
    date: date
    type: str = "public"
    description: Optional[str] = None

class HolidayOut(BaseModel):
    id: UUID
    name: str
    date: date
    type: str
    description: Optional[str] = None
    year: int
    class Config: from_attributes = True
