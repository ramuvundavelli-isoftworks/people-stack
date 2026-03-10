import uuid
from sqlalchemy import Column, String, Text, Date, Integer, Enum
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base
import enum


class HolidayType(str, enum.Enum):
    public   = "public"
    company  = "company"
    optional = "optional"


class Holiday(Base):
    __tablename__ = "holidays"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name        = Column(String(200), nullable=False)
    date        = Column(Date, nullable=False)
    type        = Column(Enum(HolidayType), default=HolidayType.public)
    description = Column(Text)
    year        = Column(Integer, nullable=False)
