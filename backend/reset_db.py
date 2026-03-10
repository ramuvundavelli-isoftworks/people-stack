"""
Reset the Cotelligent HRMS database.
Run from the backend directory:
    python reset_db.py

This drops ALL tables and recreates them.
The next server start will automatically re-seed with 18 demo employees.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))

from loguru import logger
from sqlalchemy import text
from app.core.database import Base, engine

# Import all models so Base.metadata knows about every table
from app.models import employee, payroll, leave, attendance, audit, onboarding  # noqa: F401
try:
    from app.models import performance  # noqa: F401
except ImportError:
    pass

def reset():
    logger.info("Dropping schema...")
    with engine.connect() as conn:
        conn.execute(text("DROP SCHEMA public CASCADE"))
        conn.execute(text("CREATE SCHEMA public"))
        conn.commit()
    logger.info("Recreating all tables...")
    Base.metadata.create_all(bind=engine)
    logger.success("Database reset complete!")
    logger.info("Now restart the FastAPI server — it will auto-seed 18 demo employees.")
    logger.info("  CEO:         admin@humi.hr  / Admin123!")
    logger.info("  VP Eng:      marcus@humi.hr / Pass123!")
    logger.info("  HR Director: priya@humi.hr  / Pass123!")

if __name__ == "__main__":
    reset()
