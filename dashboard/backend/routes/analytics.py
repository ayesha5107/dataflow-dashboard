from flask import Blueprint, jsonify, request
from database.connection import SessionLocal
from services.scheduler import get_job_status
from services import analytics as svc
import pandas as pd
from datetime import datetime, timedelta
from models import Transaction, Vital, Activity
from sqlalchemy import and_

analytics_bp = Blueprint("analytics", __name__, url_prefix="/api/analytics")


def _db():
    return SessionLocal()


@analytics_bp.get("/scheduler/jobs")
def scheduler_jobs():
    return jsonify(get_job_status())


@analytics_bp.get("/combined-overview")
def combined_overview():
    """Single endpoint for the main overview page."""
    db = _db()
    try:
        return jsonify({
            "finance": svc.get_finance_overview(db, 30),
            "health":  svc.get_health_overview(db, 30),
            "budget":  svc.get_budget_vs_actual(db)[:4],
            "goals":   svc.get_health_goals_progress(db),
        })
    finally:
        db.close()


@analytics_bp.get("/correlation")
def correlation():
    """Correlate steps vs expenses (Pandas pivot example)."""
    days = int(request.args.get("days", 30))
    since = datetime.now().date() - timedelta(days=days)
    db = _db()
    try:
        acts = db.query(Activity).filter(Activity.date >= since).all()
        txns = db.query(Transaction).filter(
            and_(Transaction.date >= since, Transaction.type == "expense")
        ).all()

        a_df = pd.DataFrame([{"date": str(r.date), "steps": r.steps} for r in acts])
        t_df = pd.DataFrame([{"date": str(r.date), "amount": r.amount} for r in txns])

        if a_df.empty or t_df.empty:
            return jsonify([])

        merged = a_df.merge(
            t_df.groupby("date")["amount"].sum().reset_index(),
            on="date", how="inner"
        )
        corr = float(merged["steps"].corr(merged["amount"]))

        return jsonify({
            "correlation": round(corr, 4),
            "interpretation": (
                "Moderate positive" if corr > 0.3 else
                "Moderate negative" if corr < -0.3 else "Weak"
            ),
            "data": merged.to_dict(orient="records"),
        })
    finally:
        db.close()