from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger
import json

from app.core.config import settings
from app.core.database import init_db, SessionLocal
from app.api.v1.router import api_router


app = FastAPI(
    title="Cotelligent HRMS API",
    description="Enterprise HR Management System with AI — powered by FastAPI + PostgreSQL + Ollama",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# ── CORS ──────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routes ────────────────────────────────────────────────────────────────────
app.include_router(api_router)


@app.get("/", tags=["health"])
def root():
    return {"status": "ok", "app": settings.APP_NAME, "version": "1.0.0", "docs": "/docs"}

@app.get("/health", tags=["health"])
def health():
    return {"status": "healthy"}


# ── Startup ───────────────────────────────────────────────────────────────────
@app.on_event("startup")
def startup():
    logger.info("Starting Humi HRMS...")

    # 1. Create all DB tables synchronously (fast — just DDL)
    init_db()
    logger.info("Database tables created/verified.")

    # 2. Seed demo data + AI checks in a background thread so the server
    #    starts accepting requests immediately (including /docs).
    import threading
    def _bg_startup():
        import time
        time.sleep(1)  # tiny pause to let ASGI fully bind
        _seed_demo_data()
        try:
            from app.ai.engine import check_ollama_available
            check_ollama_available()
        except Exception as e:
            logger.warning(f"AI check skipped: {e}")
        logger.info("Humi HRMS background startup complete.")

    threading.Thread(target=_bg_startup, daemon=True).start()
    logger.info(f"Humi HRMS ready → http://localhost:8000/docs")


def _reset_schema():
    """Drop all tables and recreate them from the current models."""
    from app.core.database import Base, engine
    from sqlalchemy import text
    logger.info("Schema mismatch detected — dropping and recreating all tables...")
    with engine.connect() as conn:
        conn.execute(text("DROP SCHEMA public CASCADE"))
        conn.execute(text("CREATE SCHEMA public"))
        conn.commit()
    Base.metadata.create_all(bind=engine)
    logger.info("Schema reset complete.")


def _seed_demo_data():
    """Seed departments, employees, policies, payslips if DB is empty."""
    from app.models.employee import Employee, Department
    from app.models.leave import LeaveBalance, LeaveRequest
    from app.models.attendance import Attendance
    from app.models.payroll import Payslip
    from app.models.policy import Policy
    from app.core.security import hash_password
    from app.ai.engine import index_policy, summarize_policy
    from datetime import date, datetime, timedelta
    import random, uuid

    db = SessionLocal()
    try:
        # Detect schema mismatch (new columns not yet in DB) and auto-reset
        try:
            emp_count = db.query(Employee).count()
            has_hierarchy = db.query(Employee).filter(Employee.manager_id != None).count() > 0
        except Exception as schema_err:
            db.rollback()
            db.close()
            _reset_schema()
            db = SessionLocal()
            emp_count = 0
            has_hierarchy = False

        if emp_count > 0 and has_hierarchy:
            logger.info("DB already seeded with hierarchy — skipping.")
            return

        if emp_count > 0 and not has_hierarchy:
            logger.info("Existing data found without hierarchy. Dropping and re-seeding...")
            db.close()
            _reset_schema()
            db = SessionLocal()

        logger.info("Seeding demo data...")

        # ── Departments ────────────────────────────────────────────────────
        depts_data = [
            ("Engineering",    "Software development and infrastructure"),
            ("Design",         "Product design and UX research"),
            ("Marketing",      "Brand, growth and communications"),
            ("Human Resources","People operations"),
            ("Analytics",      "Data and business intelligence"),
            ("Finance",        "Accounting and financial planning"),
        ]
        depts = {}
        for name, desc in depts_data:
            d = Department(name=name, description=desc)
            db.add(d)
            db.flush()
            depts[name] = d

        # ── Employees ──────────────────────────────────────────────────────
        # Format: first, last, email, title, dept, role, salary, doj, password
        employees_data = [
            # ─ Level 0: CEO ─────────────────────────────────────────────────
            ("Admin",   "User",     "admin@humi.hr",   "Chief Executive Officer",  "Human Resources", "super_admin", 200000, "2019-01-01", "Admin123!"),
            # ─ Level 1: Department Heads ────────────────────────────────────
            ("Marcus",  "Johnson",  "marcus@humi.hr",  "VP Engineering",           "Engineering",     "manager",     165000, "2021-01-10", "Pass123!"),
            ("Priya",   "Sharma",   "priya@humi.hr",   "HR Director",              "Human Resources", "hr_admin",    125000, "2020-06-01", "Pass123!"),
            ("Sarah",   "Chen",     "sarah@humi.hr",   "Head of Design",           "Design",          "manager",     118000, "2022-03-15", "Pass123!"),
            ("James",   "Wilson",   "james@humi.hr",   "Finance Director",         "Finance",         "manager",     145000, "2020-09-01", "Pass123!"),
            ("Chloe",   "Martinez", "chloe@humi.hr",   "Marketing Lead",           "Marketing",       "manager",     105000, "2021-08-01", "Pass123!"),
            # ─ Level 2: Engineering (reports to Marcus) ────────────────────
            ("Jordan",  "Kim",      "jordan@humi.hr",  "DevOps Engineer",          "Engineering",     "employee",    125000, "2022-02-20", "Pass123!"),
            ("Liam",    "Park",     "liam@humi.hr",    "Frontend Engineer",        "Engineering",     "employee",    108000, "2023-03-01", "Pass123!"),
            ("Maya",    "Singh",    "maya@humi.hr",    "Backend Engineer",         "Engineering",     "employee",    115000, "2022-11-15", "Pass123!"),
            ("Zara",    "Ahmed",    "zara@humi.hr",    "QA Engineer",              "Engineering",     "employee",     95000, "2023-07-01", "Pass123!"),
            # ─ Level 2: HR (reports to Priya) ──────────────────────────────
            ("Alex",    "Rivera",   "alex@humi.hr",    "Data Analyst",             "Analytics",       "employee",     88000, "2023-09-01", "Pass123!"),
            ("Noah",    "Torres",   "noah@humi.hr",    "HR Specialist",            "Human Resources", "employee",     75000, "2024-01-10", "Pass123!"),
            ("Ethan",   "Moore",    "ethan@humi.hr",   "Talent Recruiter",         "Human Resources", "employee",     72000, "2024-02-01", "Pass123!"),
            # ─ Level 2: Design (reports to Sarah) ──────────────────────────
            ("Emma",    "Davis",    "emma@humi.hr",    "UX Researcher",            "Design",          "employee",     90000, "2023-07-01", "Pass123!"),
            ("Lucas",   "White",    "lucas@humi.hr",   "UI Designer",              "Design",          "employee",     88000, "2023-05-15", "Pass123!"),
            # ─ Level 2: Finance (reports to James) ─────────────────────────
            ("Olivia",  "Brown",    "olivia@humi.hr",  "Finance Analyst",          "Finance",         "employee",     85000, "2023-08-01", "Pass123!"),
            ("Sophie",  "Clark",    "sophie@humi.hr",  "Senior Accountant",        "Finance",         "employee",     92000, "2022-06-01", "Pass123!"),
            # ─ Level 2: Marketing (reports to Chloe) ───────────────────────
            ("Ryan",    "Lee",      "ryan@humi.hr",    "Marketing Specialist",     "Marketing",       "employee",     78000, "2024-01-15", "Pass123!"),
        ]

        emps = {}
        code_counter = 1
        for first, last, email, title, dept_name, role, salary, doj, pwd in employees_data:
            e = Employee(
                employee_code=f"EMP{code_counter:04d}",
                first_name=first, last_name=last, email=email,
                job_title=title,
                department_id=depts[dept_name].id,
                role=role,
                salary=salary,
                date_of_joining=date.fromisoformat(doj),
                avatar_initials=(first[0] + last[0]).upper(),
                password_hash=hash_password(pwd),
                status="active",
                is_active=True,
            )
            db.add(e)
            db.flush()
            emps[email] = e
            code_counter += 1

            # Leave balance
            lb = LeaveBalance(employee_id=e.id, annual=12, sick=5, wfh=15,
                               used_annual=random.randint(0,4), used_sick=random.randint(0,2), used_wfh=random.randint(0,5))
            db.add(lb)

            # sample notifications
            from app.models.notification import Notification
            db.add(Notification(employee_id=e.id, message="Welcome to Humi HRMS!"))

        # ── Employee profile enrichment ────────────────────────────────────
        enrichment = {
            "admin@humi.hr":  {"skills":'["Leadership","Strategy","Finance","Operations"]',  "gender":"male",   "blood_group":"O+",  "shift_start":"08:00","shift_end":"17:00","shift_type":"morning",  "work_location":"office", "employment_type":"full_time","address_line1":"123 Executive Blvd","city":"San Francisco","state":"CA","country":"USA","zip_code":"94105","emergency_contact_name":"Jane User",  "emergency_contact_phone":"+1 415-555-0001"},
            "marcus@humi.hr": {"skills":'["Python","JavaScript","AWS","Kubernetes","System Design"]',"gender":"male",   "blood_group":"A+",  "shift_start":"09:00","shift_end":"18:00","shift_type":"flexible","work_location":"hybrid", "employment_type":"full_time","address_line1":"456 Tech Street",    "city":"San Francisco","state":"CA","country":"USA","zip_code":"94102","emergency_contact_name":"Maria Johnson","emergency_contact_phone":"+1 415-555-0002"},
            "priya@humi.hr":  {"skills":'["HR Management","Recruiting","Employee Relations","HRIS","Compliance"]',"gender":"female","blood_group":"B+",  "shift_start":"09:00","shift_end":"18:00","shift_type":"flexible","work_location":"office", "employment_type":"full_time","address_line1":"789 People Ave",     "city":"Oakland",      "state":"CA","country":"USA","zip_code":"94612","emergency_contact_name":"Raj Sharma",   "emergency_contact_phone":"+1 510-555-0003"},
            "sarah@humi.hr":  {"skills":'["Figma","UX Design","Design Systems","Prototyping","User Research"]',"gender":"female","blood_group":"AB+", "shift_start":"10:00","shift_end":"19:00","shift_type":"flexible","work_location":"hybrid", "employment_type":"full_time","address_line1":"321 Creative Lane",  "city":"San Francisco","state":"CA","country":"USA","zip_code":"94110","emergency_contact_name":"Tom Chen",     "emergency_contact_phone":"+1 415-555-0004"},
            "james@humi.hr":  {"skills":'["Financial Planning","Excel","Power BI","Accounting","Risk Management"]',"gender":"male","blood_group":"O-","shift_start":"08:30","shift_end":"17:30","shift_type":"morning",  "work_location":"office", "employment_type":"full_time","address_line1":"555 Finance Blvd",  "city":"San Jose",     "state":"CA","country":"USA","zip_code":"95101","emergency_contact_name":"Claire Wilson", "emergency_contact_phone":"+1 408-555-0005"},
            "chloe@humi.hr":  {"skills":'["Digital Marketing","SEO","Content Strategy","Social Media","Analytics"]',"gender":"female","blood_group":"A-","shift_start":"09:00","shift_end":"18:00","shift_type":"flexible","work_location":"hybrid","employment_type":"full_time","address_line1":"88 Market Street","city":"San Francisco","state":"CA","country":"USA","zip_code":"94103","emergency_contact_name":"David Martinez","emergency_contact_phone":"+1 415-555-0006"},
            "jordan@humi.hr": {"skills":'["DevOps","Docker","Kubernetes","CI/CD","Terraform"]',    "gender":"male",   "blood_group":"B-",  "shift_start":"09:00","shift_end":"18:00","shift_type":"flexible","work_location":"remote",  "employment_type":"full_time","address_line1":"12 Cloud Way",       "city":"Austin",       "state":"TX","country":"USA","zip_code":"73301","emergency_contact_name":"Sun Kim",      "emergency_contact_phone":"+1 512-555-0007"},
            "liam@humi.hr":   {"skills":'["React","TypeScript","Tailwind CSS","Next.js","GraphQL"]',"gender":"male",   "blood_group":"A+",  "shift_start":"10:00","shift_end":"19:00","shift_type":"flexible","work_location":"hybrid", "employment_type":"full_time","address_line1":"34 Frontend Rd",     "city":"Seattle",      "state":"WA","country":"USA","zip_code":"98101","emergency_contact_name":"Kim Park",     "emergency_contact_phone":"+1 206-555-0008"},
            "maya@humi.hr":   {"skills":'["Python","FastAPI","PostgreSQL","Redis","Microservices"]',"gender":"female","blood_group":"O+",  "shift_start":"09:00","shift_end":"18:00","shift_type":"flexible","work_location":"remote",  "employment_type":"full_time","address_line1":"67 Backend Blvd",   "city":"Remote",       "state":"CA","country":"USA","zip_code":"00000","emergency_contact_name":"Arun Singh",    "emergency_contact_phone":"+1 415-555-0009"},
            "zara@humi.hr":   {"skills":'["Selenium","Jest","Cypress","API Testing","Test Plans"]', "gender":"female","blood_group":"AB-", "shift_start":"09:00","shift_end":"18:00","shift_type":"flexible","work_location":"hybrid", "employment_type":"full_time","address_line1":"90 QA Road",        "city":"San Francisco","state":"CA","country":"USA","zip_code":"94107","emergency_contact_name":"Hassan Ahmed",  "emergency_contact_phone":"+1 415-555-0010"},
            "alex@humi.hr":   {"skills":'["SQL","Python","Tableau","Data Analysis","Excel"]',       "gender":"male",   "blood_group":"O+",  "shift_start":"09:00","shift_end":"18:00","shift_type":"flexible","work_location":"hybrid", "employment_type":"full_time","address_line1":"11 Data Street",    "city":"San Francisco","state":"CA","country":"USA","zip_code":"94104","emergency_contact_name":"Sofia Rivera",  "emergency_contact_phone":"+1 415-555-0011"},
            "noah@humi.hr":   {"skills":'["HR Policies","Onboarding","Employee Engagement","HRIS"]',"gender":"male",   "blood_group":"A+",  "shift_start":"09:00","shift_end":"18:00","shift_type":"morning",  "work_location":"office", "employment_type":"full_time","address_line1":"23 People Blvd",   "city":"Oakland",      "state":"CA","country":"USA","zip_code":"94601","emergency_contact_name":"Ana Torres",    "emergency_contact_phone":"+1 510-555-0012"},
            "ethan@humi.hr":  {"skills":'["Recruiting","LinkedIn","Sourcing","Interviewing","ATS"]',"gender":"male",   "blood_group":"B+",  "shift_start":"09:00","shift_end":"18:00","shift_type":"flexible","work_location":"hybrid", "employment_type":"full_time","address_line1":"45 Talent Way",    "city":"San Francisco","state":"CA","country":"USA","zip_code":"94105","emergency_contact_name":"Grace Moore",   "emergency_contact_phone":"+1 415-555-0013"},
            "emma@humi.hr":   {"skills":'["User Research","Figma","Usability Testing","Wireframing","Prototyping"]',"gender":"female","blood_group":"O+","shift_start":"10:00","shift_end":"19:00","shift_type":"flexible","work_location":"hybrid","employment_type":"full_time","address_line1":"78 UX Lane","city":"San Francisco","state":"CA","country":"USA","zip_code":"94110","emergency_contact_name":"Mark Davis","emergency_contact_phone":"+1 415-555-0014"},
            "lucas@humi.hr":  {"skills":'["UI Design","Figma","Adobe XD","Design Systems","CSS"]',  "gender":"male",   "blood_group":"A-",  "shift_start":"09:00","shift_end":"18:00","shift_type":"flexible","work_location":"hybrid", "employment_type":"full_time","address_line1":"56 Design Drive",  "city":"San Francisco","state":"CA","country":"USA","zip_code":"94108","emergency_contact_name":"Sophie White",  "emergency_contact_phone":"+1 415-555-0015"},
            "olivia@humi.hr": {"skills":'["Financial Analysis","Excel","Forecasting","Budgeting","SAP"]',"gender":"female","blood_group":"B+","shift_start":"09:00","shift_end":"17:00","shift_type":"morning","work_location":"office","employment_type":"full_time","address_line1":"99 Finance Row","city":"San Jose","state":"CA","country":"USA","zip_code":"95110","emergency_contact_name":"Henry Brown","emergency_contact_phone":"+1 408-555-0016"},
            "sophie@humi.hr": {"skills":'["Accounting","QuickBooks","GAAP","Tax","Audit"]',         "gender":"female","blood_group":"AB+", "shift_start":"08:30","shift_end":"17:30","shift_type":"morning",  "work_location":"office", "employment_type":"full_time","address_line1":"77 Ledger Lane",   "city":"San Jose",     "state":"CA","country":"USA","zip_code":"95112","emergency_contact_name":"Peter Clark",   "emergency_contact_phone":"+1 408-555-0017"},
            "ryan@humi.hr":   {"skills":'["Content Writing","SEO","Social Media","Canva","Email Marketing"]',"gender":"male","blood_group":"O+","shift_start":"09:00","shift_end":"18:00","shift_type":"flexible","work_location":"hybrid","employment_type":"full_time","address_line1":"33 Campaign St","city":"San Francisco","state":"CA","country":"USA","zip_code":"94103","emergency_contact_name":"Lily Lee","emergency_contact_phone":"+1 415-555-0018"},
        }
        for email, extra in enrichment.items():
            if email in emps:
                for field, val in extra.items():
                    setattr(emps[email], field, val)
        db.flush()

        # ── Manager hierarchy ──────────────────────────────────────────────
        # Level 1: All dept heads → CEO (Admin)
        for email in ["marcus@humi.hr", "priya@humi.hr", "sarah@humi.hr", "james@humi.hr", "chloe@humi.hr"]:
            emps[email].manager_id = emps["admin@humi.hr"].id
        # Level 2: Engineering → Marcus
        for email in ["jordan@humi.hr", "liam@humi.hr", "maya@humi.hr", "zara@humi.hr"]:
            emps[email].manager_id = emps["marcus@humi.hr"].id
        # Level 2: HR → Priya
        for email in ["alex@humi.hr", "noah@humi.hr", "ethan@humi.hr"]:
            emps[email].manager_id = emps["priya@humi.hr"].id
        # Level 2: Design → Sarah
        for email in ["emma@humi.hr", "lucas@humi.hr"]:
            emps[email].manager_id = emps["sarah@humi.hr"].id
        # Level 2: Finance → James
        for email in ["olivia@humi.hr", "sophie@humi.hr"]:
            emps[email].manager_id = emps["james@humi.hr"].id
        # Level 2: Marketing → Chloe
        emps["ryan@humi.hr"].manager_id = emps["chloe@humi.hr"].id
        # Set department heads
        depts["Engineering"].head_id    = emps["marcus@humi.hr"].id
        depts["Design"].head_id         = emps["sarah@humi.hr"].id
        depts["Human Resources"].head_id = emps["priya@humi.hr"].id
        depts["Finance"].head_id        = emps["james@humi.hr"].id
        depts["Marketing"].head_id      = emps["chloe@humi.hr"].id
        db.flush()

        # ── Sample leave requests ──────────────────────────────────────────
        leave_samples = [
            (emps["marcus@humi.hr"].id, "annual", "2025-03-10", "2025-03-14", 5, "Family vacation",  "pending"),
            (emps["alex@humi.hr"].id,   "sick",   "2025-02-20", "2025-02-22", 3, "Medical",          "approved"),
            (emps["jordan@humi.hr"].id, "wfh",    "2025-03-01", "2025-03-05", 5, "Home renovation",  "approved"),
            (emps["sarah@humi.hr"].id,  "annual", "2025-03-18", "2025-03-19", 2, "Personal",         "rejected"),
            (emps["liam@humi.hr"].id,   "wfh",    "2025-03-10", "2025-03-12", 3, "Focus work",       "approved"),
            (emps["emma@humi.hr"].id,   "sick",   "2025-02-28", "2025-02-28", 1, "Not feeling well", "approved"),
            (emps["chloe@humi.hr"].id,  "annual", "2025-04-01", "2025-04-05", 5, "Spring holiday",   "pending"),
            (emps["ryan@humi.hr"].id,   "wfh",    "2025-03-03", "2025-03-07", 5, "Client project",   "approved"),
        ]
        for emp_id, ltype, fr, to, days, reason, status in leave_samples:
            lr = LeaveRequest(
                employee_id=emp_id, leave_type=ltype,
                from_date=date.fromisoformat(fr), to_date=date.fromisoformat(to),
                days=days, reason=reason, status=status,
                ai_recommendation="AI analysis: Request appears reasonable based on balance.",
            )
            db.add(lr)

        # ── Sample attendance (last 7 days) ────────────────────────────────
        statuses = ["present", "present", "wfh", "present", "leave", "present", "present"]
        for emp_email, emp_obj in list(emps.items())[:5]:
            for i, st in enumerate(statuses):
                d = date.today() - timedelta(days=6 - i)
                if d.weekday() >= 5:
                    continue
                clock_in  = datetime.combine(d, datetime.min.time()).replace(hour=9, minute=random.randint(0,15))
                clock_out = clock_in + timedelta(hours=8, minutes=random.randint(0,60))
                att = Attendance(
                    employee_id=emp_obj.id, date=d, status=st,
                    clock_in=clock_in if st in ("present","wfh") else None,
                    clock_out=clock_out if st in ("present","wfh") else None,
                    hours_worked=round((clock_out - clock_in).total_seconds() / 3600, 2) if st in ("present","wfh") else 0,
                )
                db.add(att)

        # ── Sample payslips (last 6 months for ALL employees) ──────────────
        today = date.today()
        for emp_email, emp_obj in emps.items():
            for offset in range(6):
                m = today.month - offset
                y = today.year
                if m <= 0:
                    m += 12; y -= 1
                basic   = float(emp_obj.salary) / 12
                hra     = basic * 0.30
                bonus   = random.choice([0, 0, 0, 1000, 1500, 2000]) if offset == 0 else 0
                other_allowances = round(random.uniform(0, 500), 2)
                gross   = basic + hra + bonus + other_allowances
                tax     = gross * 0.10 if gross > 5000 else 0
                pf      = basic * 0.12
                net     = gross - tax - pf
                is_paid = offset > 0  # current month is draft, previous are paid
                slip = Payslip(
                    employee_id=emp_obj.id, month=m, year=y,
                    basic=round(basic, 2), hra=round(hra, 2), bonus=round(bonus, 2),
                    other_allowances=other_allowances,
                    other_deductions=0,
                    tax_deduction=round(tax, 2), pf_deduction=round(pf, 2),
                    gross=round(gross, 2), net_pay=round(net, 2),
                    status="paid" if is_paid else "draft",
                    paid_at=datetime.utcnow() if is_paid else None,
                )
                db.add(slip)

        # ── HR Policies ────────────────────────────────────────────────────
        policies_data = [
            ("Remote Work Policy", "Work Arrangements", "🏠",
             """Employees may work remotely up to 3 days per week, subject to manager approval.

Core hours: 10:00 AM – 4:00 PM in the employee's local timezone must be observed on all working days.

Requirements:
- Stable internet connection (minimum 10 Mbps)
- Dedicated workspace free from distractions
- Availability on Slack/Teams during core hours
- Camera on for scheduled video meetings

WFH requests must be submitted at least 24 hours in advance through the HRMS portal.

Quarterly in-person collaboration weeks are mandatory for all remote employees.

Exceptions may be granted for medical emergencies with documentation."""),

            ("Leave & Time Off Policy", "Benefits", "📅",
             """Annual Leave: 12 days per calendar year, accrued monthly (1 day/month).
Sick Leave: 5 days per year. Medical certificate required for leaves > 2 consecutive days.
Work From Home (WFH): 15 days per year, requires manager approval.
Maternity Leave: 90 days paid leave for eligible employees.
Paternity Leave: 10 days for new fathers.
Unpaid Leave: Available after all paid leaves are exhausted with HR approval.

Leave Carry Forward: Up to 5 unused annual leaves may be carried forward to the next year.
Leave Encashment: Remaining annual leaves beyond carry-forward limit will be encashed at basic salary rate.

Application Process: All leave requests must be submitted via HRMS portal minimum 48 hours in advance (except sick leave). Emergency leaves must be notified to manager on the same day."""),

            ("Code of Conduct", "Compliance", "⚖️",
             """All employees must maintain professional conduct at all times.

Workplace Respect:
- Treat all colleagues with dignity and respect
- Zero tolerance for harassment, bullying, or discrimination
- Maintain confidentiality of sensitive business information

Ethics:
- Avoid conflicts of interest; disclose any potential conflicts to HR
- Do not accept gifts exceeding $50 from vendors or clients
- Company resources are for business use; limited personal use is acceptable

Disciplinary Process: Violations may result in verbal warning, written warning, suspension, or termination depending on severity."""),

            ("Performance Review Policy", "Growth", "📊",
             """Performance reviews occur twice annually: March (Q1) and September (Q3).

Review Components:
- OKR achievement (50% weight)
- Core competencies assessment (30% weight)
- Manager evaluation (20% weight)

Ratings: Exceptional / Exceeds Expectations / Meets Expectations / Needs Improvement

Rating outcomes affect annual compensation adjustments:
- Exceptional: 10–15% salary increase
- Exceeds: 7–10% salary increase
- Meets: 3–5% salary increase
- Needs Improvement: Performance Improvement Plan (PIP)

Employees may submit self-evaluations 1 week before the review meeting."""),

            ("Travel & Expenses Policy", "Finance", "✈️",
             """Pre-approval required for business travel exceeding $500 total cost.

Eligible Expenses:
- Economy class flights for domestic; business class for international > 6 hours
- Hotel: Up to $150/night in metro cities, $100/night elsewhere
- Meals: Up to $50/day per diem
- Ground transport: Actual cost with receipts

Reimbursement:
- Submit expense report within 30 days of travel
- All expenses > $25 require original receipts
- Processed within 2 weeks of approval

Personal vehicle use: Reimbursed at $0.67/mile (IRS standard rate)."""),

            ("Health & Safety Policy", "Compliance", "🛡️",
             """Humi is committed to maintaining a safe and healthy workplace.

Employee Responsibilities:
- Report unsafe conditions to HR or facilities immediately
- Participate in mandatory safety training (annual)
- Follow evacuation procedures during emergencies

Health Benefits:
- Comprehensive medical insurance (employee + family)
- Dental and vision coverage
- Employee Assistance Program (EAP) for mental health support
- Annual health checkup reimbursement up to $300

Emergency Contacts: HR at hr@humi.hr | Facilities at facilities@humi.hr
Emergency services: Dial 911"""),
        ]

        policy_objects = []
        for title, category, icon, content in policies_data:
            # Save immediately with a plain summary — AI enrichment runs in background
            summary = content[:200] + "…"
            p = Policy(
                title=title, category=category, icon=icon,
                content=content, summary=summary, version="1.0",
                indexed=False,
            )
            db.add(p)
            db.flush()
            policy_objects.append((str(p.id), title, content, category))

        db.commit()

        # AI summarization + ChromaDB indexing in a background thread so startup
        # is not blocked by Ollama response times.
        def _bg_index():
            import time
            time.sleep(2)  # let startup finish first
            bg_db = SessionLocal()
            try:
                for pid, title, content, category in policy_objects:
                    from app.models.policy import Policy as _P
                    pol = bg_db.query(_P).filter(_P.id == pid).first()
                    if not pol:
                        continue
                    try:
                        pol.summary = summarize_policy(title, content) or pol.summary
                    except Exception:
                        pass
                    try:
                        pol.indexed = index_policy(pid, title, content, category)
                    except Exception:
                        pol.indexed = False
                    bg_db.commit()
                logger.info("Background AI policy indexing complete.")
            except Exception as e:
                logger.warning(f"Background AI indexing error: {e}")
            finally:
                bg_db.close()

        import threading
        threading.Thread(target=_bg_index, daemon=True).start()
        logger.success("Demo data seeded successfully!")
        logger.info("─── Demo Login Credentials ──────────────────────────────")
        logger.info("  CEO:          admin@humi.hr   / Admin123!")
        logger.info("  VP Eng:       marcus@humi.hr  / Pass123!")
        logger.info("  HR Director:  priya@humi.hr   / Pass123!")
        logger.info("  Design Head:  sarah@humi.hr   / Pass123!")
        logger.info("  Finance Dir:  james@humi.hr   / Pass123!")
        logger.info("  Employee:     liam@humi.hr    / Pass123!")
        logger.info("─────────────────────────────────────────────────────────")

    except Exception as e:
        db.rollback()
        logger.error(f"Seed failed: {e}")
    finally:
        db.close()
