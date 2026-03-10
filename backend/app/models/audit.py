import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Text, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    action = Column(String(64), nullable=False, index=True)
    resource_type = Column(String(32), nullable=False, index=True)  # employee / leave / payslip / auth
    actor_id = Column(UUID(as_uuid=True), ForeignKey("employees.id", ondelete="SET NULL"), nullable=True)
    actor_name = Column(String(120), nullable=True)
    actor_email = Column(String(120), nullable=True)
    target_id = Column(UUID(as_uuid=True), nullable=True)
    target_name = Column(String(120), nullable=True)
    details = Column(Text, nullable=True)    # free-form JSON string
    ip_address = Column(String(45), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
