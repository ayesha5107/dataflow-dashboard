"""
Data-Driven Dashboard — Flask Backend
Finance + Health Tracker with Pandas analytics pipelines
"""
import logging
import atexit
from flask import Flask, jsonify
from flask_cors import CORS

from config import Config
from database.connection import engine, Base
from routes.finance   import finance_bp
from routes.health    import health_bp
from routes.analytics import analytics_bp
from services.scheduler import start_scheduler, stop_scheduler


# ── Logging ───────────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(name)s: %(message)s',
)
log = logging.getLogger(__name__)


def create_app() -> Flask:
    app = Flask(__name__)
    app.config.from_object(Config)

    # ── CORS ──────────────────────────────────────────────────────────────────
    CORS(app, origins=Config.CORS_ORIGINS, supports_credentials=True)

    # ── Database ──────────────────────────────────────────────────────────────
    Base.metadata.create_all(bind=engine)
    log.info("✅ Database schema created / verified")

    # ── Blueprints ────────────────────────────────────────────────────────────
    app.register_blueprint(finance_bp)
    app.register_blueprint(health_bp)
    app.register_blueprint(analytics_bp)
    log.info("✅ Blueprints registered")

    # ── Scheduler ─────────────────────────────────────────────────────────────
    start_scheduler()
    atexit.register(stop_scheduler)

    # ── Global error handlers ─────────────────────────────────────────────────
    @app.errorhandler(404)
    def not_found(_):
        return jsonify({"error": "endpoint not found"}), 404

    @app.errorhandler(500)
    def server_error(e):
        return jsonify({"error": str(e)}), 500

    # ── Health / root ─────────────────────────────────────────────────────────
    @app.get("/")
    def root():
        return jsonify({
            "name": "Data-Driven Dashboard API",
            "version": "1.0.0",
            "endpoints": [
                "GET  /api/finance/overview?days=30",
                "GET  /api/finance/expenses/categories",
                "GET  /api/finance/cashflow",
                "GET  /api/finance/budget",
                "GET  /api/finance/portfolio/history",
                "GET  /api/finance/portfolio/holdings",
                "GET  /api/finance/transactions",
                "GET  /api/health/overview?days=30",
                "GET  /api/health/vitals/<metric>",
                "GET  /api/health/activity",
                "GET  /api/health/sleep",
                "GET  /api/health/nutrition",
                "GET  /api/health/goals",
                "GET  /api/analytics/combined-overview",
                "GET  /api/analytics/correlation",
                "GET  /api/analytics/scheduler/jobs",
            ]
        })

    @app.get("/health")
    def health():
        return jsonify({"status": "ok", "db": str(Config.DATABASE_URL.split("///")[0])})

    return app


if __name__ == "__main__":
    app = create_app()

    # Auto-seed if DB is empty
    from database.connection import SessionLocal
    from models import Transaction
    db = SessionLocal()
    try:
        count = db.query(Transaction).count()
        if count == 0:
            log.info("🌱 Database empty — running seed...")
            from database.seed import run_seed
            run_seed()
    finally:
        db.close()

    log.info("🚀 Starting Flask on http://localhost:5000")
    app.run(host="0.0.0.0", port=5000, debug=Config.DEBUG, use_reloader=False)
