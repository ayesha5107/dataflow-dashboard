from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from config import Config


class Base(DeclarativeBase):
    pass


# SQLite needs check_same_thread=False; PostgreSQL/MySQL don't need it
connect_args = {"check_same_thread": False} if Config.DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(
    Config.DATABASE_URL,
    connect_args=connect_args,
    echo=False,
    pool_pre_ping=True,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db():
    """Provide a database session (context manager / dependency)."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
