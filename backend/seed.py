"""
Humi HRMS — Seed Script
========================
Run this to load sample data into your PostgreSQL database.

Usage:
    cd backend
    venv\\Scripts\\activate          (Windows)
    python seed.py                  ← loads data
    python seed.py --reset          ← wipes & reloads fresh
    python seed.py --check          ← just check what's in DB
"""

import sys
import os
from datetime import date, datetime, timedelta
import random

# ── Bootstrap path so app imports work ────────────────────────────────────────
sys.path.insert(0, os.path.dirname(__file__))

from dotenv import load_dotenv
load_dotenv()

from app.core.database import SessionLocal, Base, engine
from app.core.security import hash_password
from app.models.employee import Employee, Department
from app.models.leave import LeaveRequest, LeaveBalance
from app.models.attendance import Attendance
from app.models.payroll import Payslip
from app.models.policy import Policy, ChatHistory
# Import all models so Base knows about them
import app.models  # noqa

RESET = "--reset" in sys.argv
CHECK = "--check" in sys.argv

# ─────────────────────────────────────────────────────────────────────────────
def check_db(db):
    print("\n📊 Current database status:")
    print(f"   Employees   : {db.query(Employee).count()}")
    print(f"   Departments : {db.query(Department).count()}")
    print(f"   Leave Reqs  : {db.query(LeaveRequest).count()}")
    print(f"   Attendance  : {db.query(Attendance).count()}")
    print(f"   Payslips    : {db.query(Payslip).count()}")
    print(f"   Policies    : {db.query(Policy).count()}")
    print()

def wipe_db(db):
    print("🗑  Wiping existing data...")
    db.query(ChatHistory).delete()
    db.query(Payslip).delete()
    db.query(Attendance).delete()
    db.query(LeaveRequest).delete()
    db.query(LeaveBalance).delete()
    # Set FKs to None before deleting employees/departments
    db.query(Employee).update({Employee.manager_id: None, Employee.department_id: None})
    db.query(Department).update({Department.head_id: None})
    db.commit()
    db.query(Employee).delete()
    db.query(Department).delete()
    db.query(Policy).delete()
    db.commit()
    print("✅ Wiped.\n")

def seed(db):
    # ── Departments ────────────────────────────────────────────────────────────
    print("📁 Creating departments...")
    depts_data = [
        ("Engineering",     "Software development and infrastructure"),
        ("Design",          "Product design and UX research"),
        ("Marketing",       "Brand, growth and communications"),
        ("Human Resources", "People operations"),
        ("Analytics",       "Data and business intelligence"),
        ("Finance",         "Accounting and financial planning"),
    ]
    depts = {}
    for name, desc in depts_data:
        d = Department(name=name, description=desc)
        db.add(d)
        db.flush()
        depts[name] = d

    # ── Employees ──────────────────────────────────────────────────────────────
    print("👥 Creating employees...")
    employees_data = [
        # (first, last, email, title, dept, role, salary, doj, password)
        ("Sarah",   "Chen",    "sarah@humi.hr",   "Product Designer",      "Design",          "employee",   95000,  "2022-03-15", "Pass123!"),
        ("Marcus",  "Johnson", "marcus@humi.hr",  "Senior Engineer",       "Engineering",     "employee",  140000,  "2021-01-10", "Pass123!"),
        ("Priya",   "Sharma",  "priya@humi.hr",   "HR Manager",            "Human Resources", "hr_admin",  110000,  "2020-06-01", "Pass123!"),
        ("Alex",    "Rivera",  "alex@humi.hr",    "Data Analyst",          "Analytics",       "employee",   88000,  "2023-09-01", "Pass123!"),
        ("Jordan",  "Kim",     "jordan@humi.hr",  "DevOps Engineer",       "Engineering",     "employee",  125000,  "2022-02-20", "Pass123!"),
        ("Emma",    "Davis",   "emma@humi.hr",    "UX Researcher",         "Design",          "employee",   90000,  "2023-07-01", "Pass123!"),
        ("Liam",    "Chen",    "liam@humi.hr",    "Marketing Manager",     "Marketing",       "manager",   100000,  "2021-08-15", "Pass123!"),
        ("Admin",   "User",    "admin@humi.hr",   "Super Administrator",   "Human Resources", "super_admin",120000, "2019-01-01", "Admin123!"),
    ]

    emps = {}
    for i, (first, last, email, title, dept_name, role, salary, doj, pwd) in enumerate(employees_data):
        e = Employee(
            employee_code=f"EMP{i+1:04d}",
            first_name=first, last_name=last,
            email=email, job_title=title,
            department_id=depts[dept_name].id,
            role=role, salary=salary,
            date_of_joining=date.fromisoformat(doj),
            avatar_initials=(first[0] + last[0]).upper(),
            password_hash=hash_password(pwd),
            status="active", is_active=True,
        )
        db.add(e)
        db.flush()
        emps[email] = e

        # Leave balance
        lb = LeaveBalance(
            employee_id=e.id,
            annual=12, sick=5, wfh=15,
            used_annual=random.randint(0, 4),
            used_sick=random.randint(0, 2),
            used_wfh=random.randint(0, 5),
        )
        db.add(lb)

    # ── Leave requests ─────────────────────────────────────────────────────────
    print("📅 Creating leave requests...")
    leave_samples = [
        (emps["marcus@humi.hr"].id,  "annual", "2025-03-10", "2025-03-14", 5, "Family vacation",    "pending"),
        (emps["alex@humi.hr"].id,    "sick",   "2025-02-20", "2025-02-22", 3, "Medical",            "approved"),
        (emps["jordan@humi.hr"].id,  "wfh",    "2025-03-01", "2025-03-05", 5, "Home renovation",    "approved"),
        (emps["sarah@humi.hr"].id,   "annual", "2025-03-18", "2025-03-19", 2, "Personal",           "rejected"),
        (emps["emma@humi.hr"].id,    "sick",   "2025-02-14", "2025-02-14", 1, "Not feeling well",   "approved"),
        (emps["liam@humi.hr"].id,    "annual", "2025-04-01", "2025-04-05", 5, "Annual vacation",    "pending"),
    ]
    for emp_id, ltype, fr, to, days, reason, status in leave_samples:
        lr = LeaveRequest(
            employee_id=emp_id, leave_type=ltype,
            from_date=date.fromisoformat(fr),
            to_date=date.fromisoformat(to),
            days=days, reason=reason, status=status,
            ai_recommendation="AI analysis: Request appears reasonable based on current leave balance and history.",
        )
        db.add(lr)

    # ── Attendance (last 14 days) ──────────────────────────────────────────────
    print("⏰ Creating attendance records...")
    statuses = ["present", "present", "wfh", "present", "leave", "present", "wfh", "present", "present", "wfh", "present", "present", "wfh", "present"]
    for emp_email, emp_obj in list(emps.items())[:6]:
        for i, st in enumerate(statuses):
            d = date.today() - timedelta(days=13 - i)
            if d.weekday() >= 5:          # skip weekends
                continue
            clock_in  = datetime.combine(d, datetime.min.time()).replace(hour=9, minute=random.randint(0, 20))
            clock_out = clock_in + timedelta(hours=8, minutes=random.randint(0, 60))
            att = Attendance(
                employee_id=emp_obj.id,
                date=d, status=st,
                clock_in=clock_in  if st in ("present", "wfh") else None,
                clock_out=clock_out if st in ("present", "wfh") else None,
                hours_worked=round((clock_out - clock_in).total_seconds() / 3600, 2) if st in ("present", "wfh") else 0,
            )
            db.add(att)

    # ── Payslips (last 3 months) ───────────────────────────────────────────────
    print("💰 Creating payslips...")
    today = date.today()
    for emp_email, emp_obj in list(emps.items())[:6]:
        for offset in range(3):
            m = today.month - offset
            y = today.year
            if m <= 0: m += 12; y -= 1

            basic = float(emp_obj.salary) / 12
            hra   = basic * 0.30
            bonus = random.choice([0, 0, 0, 1000, 1500, 2000]) if offset == 0 else 0
            gross = basic + hra + bonus
            tax   = gross * 0.10
            pf    = basic * 0.12
            net   = gross - tax - pf

            slip = Payslip(
                employee_id=emp_obj.id,
                month=m, year=y,
                basic=round(basic, 2), hra=round(hra, 2),
                bonus=round(bonus, 2), other_allowances=0,
                tax_deduction=round(tax, 2), pf_deduction=round(pf, 2),
                other_deductions=0, gross=round(gross, 2),
                net_pay=round(net, 2),
                status="paid", paid_at=datetime.utcnow(),
                anomaly_flag=False,
            )
            db.add(slip)

    # ── HR Policies ────────────────────────────────────────────────────────────
    print("📖 Creating HR policies...")
    policies_data = [
        ("Remote Work Policy", "Work Arrangements", "🏠", """Employees may work remotely up to 3 days per week, subject to manager approval.

Core hours: 10:00 AM – 4:00 PM in the employee's local timezone must be observed on all working days.

Requirements:
• Stable internet connection (minimum 10 Mbps)
• Dedicated workspace free from distractions
• Availability on Slack/Teams during core hours
• Camera on for scheduled video meetings

WFH requests must be submitted at least 24 hours in advance through the HRMS portal. Quarterly in-person collaboration weeks are mandatory for all remote employees."""),

        ("Leave & Time Off Policy", "Benefits", "📅", """Annual Leave: 12 days per calendar year, accrued monthly (1 day/month).
Sick Leave: 5 days per year. Medical certificate required for leaves > 2 consecutive days.
Work From Home (WFH): 15 days per year, requires manager approval.
Maternity Leave: 90 days paid leave for eligible employees.
Paternity Leave: 10 days for new fathers.
Unpaid Leave: Available after all paid leaves are exhausted with HR approval.

Leave Carry Forward: Up to 5 unused annual leaves may be carried forward to the next year.
Leave Encashment: Remaining annual leaves beyond carry-forward limit will be encashed at basic salary rate.

Application Process: All leave requests must be submitted via HRMS portal minimum 48 hours in advance (except sick leave)."""),

        ("Code of Conduct", "Compliance", "⚖️", """All employees must maintain professional conduct at all times.

Workplace Respect:
• Treat all colleagues with dignity and respect
• Zero tolerance for harassment, bullying, or discrimination
• Maintain confidentiality of sensitive business information

Ethics:
• Avoid conflicts of interest; disclose any potential conflicts to HR
• Do not accept gifts exceeding $50 from vendors or clients
• Company resources are for business use; limited personal use is acceptable

Disciplinary Process: Violations may result in verbal warning, written warning, suspension, or termination depending on severity."""),

        ("Performance Review Policy", "Growth", "📊", """Performance reviews occur twice annually: March (Q1) and September (Q3).

Review Components:
• OKR achievement (50% weight)
• Core competencies assessment (30% weight)
• Manager evaluation (20% weight)

Ratings: Exceptional / Exceeds Expectations / Meets Expectations / Needs Improvement

Rating outcomes affect annual compensation adjustments:
• Exceptional: 10–15% salary increase
• Exceeds: 7–10% salary increase
• Meets: 3–5% salary increase
• Needs Improvement: Performance Improvement Plan (PIP)"""),

        ("Travel & Expenses Policy", "Finance", "✈️", """Pre-approval required for business travel exceeding $500 total cost.

Eligible Expenses:
• Economy class flights for domestic; business class for international > 6 hours
• Hotel: Up to $150/night in metro cities, $100/night elsewhere
• Meals: Up to $50/day per diem
• Ground transport: Actual cost with receipts

Reimbursement:
• Submit expense report within 30 days of travel
• All expenses > $25 require original receipts
• Processed within 2 weeks of approval"""),

        ("Health & Safety Policy", "Compliance", "🛡️", """Humi is committed to maintaining a safe and healthy workplace.

Employee Responsibilities:
• Report unsafe conditions to HR or facilities immediately
• Participate in mandatory safety training (annual)
• Follow evacuation procedures during emergencies

Health Benefits:
• Comprehensive medical insurance (employee + family)
• Dental and vision coverage
• Employee Assistance Program (EAP) for mental health support
• Annual health checkup reimbursement up to $300"""),
    ]

    for title, category, icon, content in policies_data:
        p = Policy(
            title=title, category=category, icon=icon,
            content=content, version="1.0", is_active=True,
            summary=content[:200].replace('\n', ' ') + "...",
        )
        db.add(p)
        db.flush()

        # Index into ChromaDB if Ollama is available
        try:
            from app.ai.engine import index_policy
            ok = index_policy(str(p.id), title, content, category)
            p.indexed = ok
            if ok:
                print(f"   ✅ Indexed policy: {title}")
            else:
                print(f"   ⚠️  ChromaDB index skipped (Ollama may not be running): {title}")
        except Exception as e:
            p.indexed = False
            print(f"   ⚠️  ChromaDB skipped: {e}")

    db.commit()

# ─────────────────────────────────────────────────────────────────────────────
def main():
    print("\n" + "═" * 55)
    print("  Humi HRMS — Data Seeder")
    print("═" * 55)

    # Ensure tables exist
    print("\n🏗  Creating tables if not exist...")
    Base.metadata.create_all(bind=engine)
    print("✅ Tables ready.\n")

    db = SessionLocal()
    try:
        if CHECK:
            check_db(db)
            return

        if RESET:
            wipe_db(db)
        elif db.query(Employee).count() > 0:
            print("ℹ️  Data already exists. Use --reset to wipe and reload.")
            check_db(db)
            return

        seed(db)
        check_db(db)

        print("═" * 55)
        print("  ✅ Sample data loaded successfully!")
        print()
        print("  Login credentials:")
        print("  ┌─────────────────────────────────────────┐")
        print("  │ Employee : sarah@humi.hr  / Pass123!    │")
        print("  │ HR Admin : priya@humi.hr  / Pass123!    │")
        print("  │ Manager  : liam@humi.hr   / Pass123!    │")
        print("  │ Super    : admin@humi.hr  / Admin123!   │")
        print("  └─────────────────────────────────────────┘")
        print("═" * 55 + "\n")

    except Exception as e:
        db.rollback()
        print(f"\n❌ Error: {e}")
        import traceback; traceback.print_exc()
    finally:
        db.close()


if __name__ == "__main__":
    main()
