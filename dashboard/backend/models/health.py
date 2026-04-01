from sqlalchemy import Column, String, Float, Integer, Date, DateTime, Text
from sqlalchemy.sql import func
from database.connection import Base


class Vital(Base):
    """Heart rate, blood pressure, SpO2, temperature — time-series."""
    __tablename__ = "vitals"

    id         = Column(Integer, primary_key=True, index=True)
    recorded_at = Column(DateTime, nullable=False, index=True)
    metric     = Column(String(60), nullable=False, index=True)  # heart_rate | bp_systolic | spo2 | temperature
    value      = Column(Float, nullable=False)
    unit       = Column(String(20))
    notes      = Column(String(255))
    created_at = Column(DateTime, server_default=func.now())


class Activity(Base):
    """Daily activity logs — steps, calories, exercise."""
    __tablename__ = "activities"

    id          = Column(Integer, primary_key=True, index=True)
    date        = Column(Date,    nullable=False, index=True)
    steps       = Column(Integer, default=0)
    calories    = Column(Float,   default=0.0)
    active_mins = Column(Integer, default=0)
    distance_km = Column(Float,   default=0.0)
    exercise    = Column(String(80))
    intensity   = Column(String(20), default="moderate")  # low | moderate | high
    created_at  = Column(DateTime, server_default=func.now())


class Sleep(Base):
    """Nightly sleep logs."""
    __tablename__ = "sleep_logs"

    id             = Column(Integer, primary_key=True, index=True)
    date           = Column(Date,  nullable=False, index=True)
    bedtime        = Column(String(8))  # HH:MM
    wake_time      = Column(String(8))
    duration_hrs   = Column(Float, default=0.0)
    deep_sleep_hrs = Column(Float, default=0.0)
    rem_sleep_hrs  = Column(Float, default=0.0)
    light_sleep_hrs= Column(Float, default=0.0)
    sleep_score    = Column(Integer, default=0)   # 0-100
    created_at     = Column(DateTime, server_default=func.now())


class Nutrition(Base):
    """Daily nutrition tracking."""
    __tablename__ = "nutrition"

    id           = Column(Integer, primary_key=True, index=True)
    date         = Column(Date,  nullable=False, index=True)
    meal         = Column(String(40), default="snack")  # breakfast | lunch | dinner | snack
    food_item    = Column(String(120))
    calories     = Column(Float, default=0.0)
    protein_g    = Column(Float, default=0.0)
    carbs_g      = Column(Float, default=0.0)
    fat_g        = Column(Float, default=0.0)
    fiber_g      = Column(Float, default=0.0)
    water_ml     = Column(Float, default=0.0)
    created_at   = Column(DateTime, server_default=func.now())


class HealthGoal(Base):
    """Health targets."""
    __tablename__ = "health_goals"

    id         = Column(Integer, primary_key=True, index=True)
    metric     = Column(String(60), nullable=False, unique=True)
    target     = Column(Float,   nullable=False)
    unit       = Column(String(20))
    created_at = Column(DateTime, server_default=func.now())
