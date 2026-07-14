import datetime
from sqlalchemy import Column, Integer, String, Boolean, Float, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from .database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    is_admin = Column(Boolean, default=False)
    is_verified = Column(Boolean, default=False)
    verification_token = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    saved_designs = relationship("SavedDesign", back_populates="user", cascade="all, delete-orphan")
    orders = relationship("Order", back_populates="user")

class Frame(Base):
    __tablename__ = "frames"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    price_usd = Column(Float, default=0.0)
    is_active = Column(Boolean, default=True)

    mockups = relationship("Mockup", back_populates="frame", cascade="all, delete-orphan")
    orders = relationship("Order", back_populates="frame")

class Mockup(Base):
    __tablename__ = "mockups"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    frame_id = Column(Integer, ForeignKey("frames.id"), nullable=False)
    psd_path = Column(String, nullable=False)
    thumbnail_path = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)

    frame = relationship("Frame", back_populates="mockups")
    orders = relationship("Order", back_populates="mockup")

class SavedDesign(Base):
    __tablename__ = "saved_designs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String, nullable=False)
    map_config = Column(Text, nullable=False) # JSON serialized
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    user = relationship("User", back_populates="saved_designs")

class Order(Base):
    __tablename__ = "orders"

    id = Column(String, primary_key=True, index=True) # UUID string
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    customer_email = Column(String, nullable=False)
    customer_name = Column(String, nullable=True)
    shipping_address = Column(Text, nullable=True)
    
    frame_id = Column(Integer, ForeignKey("frames.id"), nullable=True)
    mockup_id = Column(Integer, ForeignKey("mockups.id"), nullable=True)
    map_config = Column(Text, nullable=False) # JSON serialized

    amount_total = Column(Integer, nullable=False) # in cents
    payment_status = Column(String, default="pending") # "pending", "paid", "failed"
    stripe_session_id = Column(String, unique=True, index=True, nullable=True)
    final_rendered_image_path = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    user = relationship("User", back_populates="orders")
    frame = relationship("Frame", back_populates="orders")
    mockup = relationship("Mockup", back_populates="orders")

class CustomMapTheme(Base):
    __tablename__ = "custom_map_themes"

    id = Column(String, primary_key=True, index=True)
    label = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    theme_group = Column(String, default="Custom")
    tile_url = Column(String, nullable=True)
    is_dark = Column(Boolean, default=False)
    swatch_colors = Column(String, default="#ffffff,#cccccc,#999999")
    is_enabled = Column(Boolean, default=True)
    config = Column(Text, nullable=True)
