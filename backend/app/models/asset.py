import uuid
from datetime import date, datetime
from sqlalchemy import Column, String, Text, Enum, DateTime, Date, ForeignKey, Numeric
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.core.database import Base
import enum


class AssetCategory(str, enum.Enum):
    laptop     = "laptop"
    phone      = "phone"
    monitor    = "monitor"
    keyboard   = "keyboard"
    furniture  = "furniture"
    vehicle    = "vehicle"
    software   = "software"
    other      = "other"


class AssetStatus(str, enum.Enum):
    available   = "available"
    assigned    = "assigned"
    maintenance = "maintenance"
    retired     = "retired"


class Asset(Base):
    __tablename__ = "assets"

    id               = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name             = Column(String(200), nullable=False)
    category         = Column(Enum(AssetCategory), default=AssetCategory.other)
    brand            = Column(String(100))
    model            = Column(String(100))
    serial_number    = Column(String(200), unique=True)
    asset_tag        = Column(String(100), unique=True)
    status           = Column(Enum(AssetStatus), default=AssetStatus.available)
    purchase_date    = Column(Date)
    purchase_cost    = Column(Numeric(12, 2))
    warranty_expiry  = Column(Date)
    assigned_to      = Column(UUID(as_uuid=True), ForeignKey("employees.id"), nullable=True)
    assigned_date    = Column(Date)
    notes            = Column(Text)
    created_at       = Column(DateTime, default=datetime.utcnow)
    updated_at       = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    employee         = relationship("Employee", foreign_keys=[assigned_to])
