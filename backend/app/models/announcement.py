import uuid
from datetime import datetime
from sqlalchemy import Column, String, Text, DateTime, Boolean, Enum, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.core.database import Base
import enum


class AnnouncementPriority(str, enum.Enum):
    normal = "normal"
    high = "high"
    urgent = "urgent"


class Announcement(Base):
    __tablename__ = "announcements"

    id         = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title      = Column(String(255), nullable=False)
    content    = Column(Text, nullable=False)
    priority   = Column(Enum(AnnouncementPriority), default=AnnouncementPriority.normal)
    created_by = Column(UUID(as_uuid=True), ForeignKey("employees.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    is_active  = Column(Boolean, default=True)

    author = relationship("Employee", foreign_keys=[created_by])
