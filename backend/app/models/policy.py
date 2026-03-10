import uuid
from datetime import datetime
from sqlalchemy import Column, String, Text, DateTime, Boolean
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base


class Policy(Base):
    __tablename__ = "policies"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title       = Column(String(200), nullable=False)
    category    = Column(String(100))
    content     = Column(Text, nullable=False)     # Full policy text
    summary     = Column(Text)                     # AI-generated summary
    icon        = Column(String(10), default="📄")
    is_active   = Column(Boolean, default=True)
    version     = Column(String(20), default="1.0")
    indexed     = Column(Boolean, default=False)   # ChromaDB indexed?
    created_at  = Column(DateTime, default=datetime.utcnow)
    updated_at  = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class ChatHistory(Base):
    __tablename__ = "chat_history"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    employee_id = Column(String(36), nullable=False)
    role        = Column(String(20), nullable=False)   # "user" or "assistant"
    content     = Column(Text, nullable=False)
    session_id  = Column(String(100))
    created_at  = Column(DateTime, default=datetime.utcnow)
