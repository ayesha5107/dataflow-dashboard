import os

class Config:
    # ── Database ────────────────────────────────────────────────────────────
    # SQLite (default — zero setup)
    DATABASE_URL = os.getenv('DATABASE_URL', 'sqlite:///dashboard.db')

    # PostgreSQL — uncomment and set env var:
    # DATABASE_URL = os.getenv('DATABASE_URL', 'postgresql://user:pass@localhost/dashboard')

    # MySQL — uncomment and set env var:
    # DATABASE_URL = os.getenv('DATABASE_URL', 'mysql+mysqlclient://user:pass@localhost/dashboard')

    # ── Flask ───────────────────────────────────────────────────────────────
    SECRET_KEY = os.getenv('SECRET_KEY', 'dev-secret-key-change-in-prod')
    DEBUG      = os.getenv('FLASK_DEBUG', 'true').lower() == 'true'

    # ── CORS ────────────────────────────────────────────────────────────────
    CORS_ORIGINS = os.getenv('CORS_ORIGINS', 'http://localhost:3000').split(',')

    # ── Analytics ───────────────────────────────────────────────────────────
    AGGREGATION_INTERVAL_MINUTES = int(os.getenv('AGG_INTERVAL_MINUTES', '5'))
    DATA_RETENTION_DAYS          = int(os.getenv('DATA_RETENTION_DAYS', '365'))

    # ── Pagination ──────────────────────────────────────────────────────────
    DEFAULT_PAGE_SIZE = 20
    MAX_PAGE_SIZE     = 100
