from fastapi import APIRouter
from app.api.v1.endpoints import (
    auth, employees, leave, attendance, payroll, chat, dashboard,
    notifications, performance, announcements, holidays, audit, onboarding,
    recruitment, expenses, assets, timesheets,
)

api_router = APIRouter(prefix="/api/v1")

api_router.include_router(auth.router)
api_router.include_router(employees.router)
api_router.include_router(employees.dept_router)
api_router.include_router(leave.router)
api_router.include_router(attendance.router)
api_router.include_router(payroll.router)
api_router.include_router(chat.router)
api_router.include_router(chat.chat_router)
api_router.include_router(dashboard.router)
api_router.include_router(notifications.router)
api_router.include_router(performance.router)
api_router.include_router(announcements.router)
api_router.include_router(holidays.router)
api_router.include_router(audit.router)
api_router.include_router(onboarding.router)
api_router.include_router(recruitment.router)
api_router.include_router(expenses.router)
api_router.include_router(assets.router)
api_router.include_router(timesheets.router)
