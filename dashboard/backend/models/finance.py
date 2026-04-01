from sqlalchemy import Column, String, Float, Integer, Date, DateTime, Text, Enum
from sqlalchemy.sql import func
from database.connection import Base
import enum


class TransactionType(str, enum.Enum):
    income  = "income"
    expense = "expense"


class Transaction(Base):
    __tablename__ = "transactions"

    id          = Column(Integer, primary_key=True, index=True)
    date        = Column(Date,    nullable=False, index=True)
    amount      = Column(Float,   nullable=False)
    category    = Column(String(80), nullable=False, index=True)
    subcategory = Column(String(80))
    description = Column(String(255))
    type        = Column(String(20), nullable=False)   # income | expense
    account     = Column(String(80), default="Main Account")
    tags        = Column(Text)
    created_at  = Column(DateTime, server_default=func.now())


class Budget(Base):
    __tablename__ = "budgets"

    id         = Column(Integer, primary_key=True, index=True)
    category   = Column(String(80), nullable=False, unique=True)
    amount     = Column(Float,   nullable=False)
    period     = Column(String(20), default="monthly")   # monthly | yearly
    created_at = Column(DateTime, server_default=func.now())


class Investment(Base):
    __tablename__ = "investments"

    id         = Column(Integer, primary_key=True, index=True)
    date       = Column(Date,  nullable=False, index=True)
    ticker     = Column(String(20), nullable=False)
    name       = Column(String(120))
    shares     = Column(Float)
    price      = Column(Float)
    value      = Column(Float)
    change_pct = Column(Float, default=0.0)
    asset_type = Column(String(40), default="stock")  # stock | bond | crypto | etf
    created_at = Column(DateTime, server_default=func.now())


class PortfolioSnapshot(Base):
    """Daily portfolio value snapshots (TimescaleDB-friendly)."""
    __tablename__ = "portfolio_snapshots"

    id          = Column(Integer, primary_key=True, index=True)
    snapshot_at = Column(DateTime, nullable=False, index=True)
    total_value = Column(Float,   nullable=False)
    total_gain  = Column(Float,   default=0.0)
    gain_pct    = Column(Float,   default=0.0)
