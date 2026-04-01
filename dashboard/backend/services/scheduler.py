"""
Scheduled Analytics Jobs — APScheduler (Celery-compatible interface).

Jobs:
  • Every 5 min  — aggregate real-time vitals
  • Every hour   — recalculate finance KPIs
  • Every night  — portfolio snapshot + daily health summary
  • Every Monday — weekly report generation
"""
import logging
from datetime import datetime
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
from database.connection import SessionLocal

log = logging.getLogger(__name__)
_scheduler = None


def _with_db(fn):
    """Run a job function with a fresh DB session."""
    db = SessionLocal()
    try:
        fn(db)
        db.commit()
    except Exception as e:
        db.rollback()
        log.error(f"Scheduled job error in {fn.__name__}: {e}")
    finally:
        db.close()


# ── Job definitions ───────────────────────────────────────────────────────────
def _aggregate_vitals(db):
    """5-min job: compute rolling averages for latest vitals."""
    from models import Vital
    from datetime import timedelta
    from sqlalchemy import func

    since = datetime.now() - timedelta(minutes=60)
    latest = db.query(
        Vital.metric, func.avg(Vital.value).label('avg'), func.count().label('n')
    ).filter(Vital.recorded_at >= since).group_by(Vital.metric).all()

    for row in latest:
        log.debug(f"  [{row.metric}] 1h avg={row.avg:.2f} (n={row.n})")


def _refresh_finance_kpis(db):
    """Hourly: recompute finance summary and cache."""
    from services.analytics import get_finance_overview, get_expense_by_category
    overview = get_finance_overview(db, days=30)
    log.info(f"Finance KPIs refreshed — income=${overview['income']:.2f} expenses=${overview['expenses']:.2f}")


def _daily_portfolio_snapshot(db):
    """Nightly: record a portfolio snapshot."""
    from models import Investment, PortfolioSnapshot
    from sqlalchemy import func

    # Get latest holding values
    rows = db.query(Investment).order_by(Investment.ticker, Investment.date.desc()).all()
    seen, total = {}, 0
    for r in rows:
        if r.ticker not in seen:
            seen[r.ticker] = r.value
            total += r.value

    if total > 0:
        snap = PortfolioSnapshot(
            snapshot_at=datetime.now(),
            total_value=round(total, 2),
            total_gain=0,
            gain_pct=0,
        )
        db.add(snap)
        log.info(f"Daily portfolio snapshot: ${total:,.2f}")


def _weekly_health_report(db):
    """Monday 08:00: generate weekly health summary."""
    from services.analytics import get_health_overview
    summary = get_health_overview(db, days=7)
    log.info(
        f"Weekly health report — "
        f"steps={summary['avg_steps']:,} "
        f"sleep={summary['avg_sleep_hrs']:.1f}h "
        f"HR={summary['avg_heart_rate']:.0f}bpm"
    )


# ── Scheduler lifecycle ───────────────────────────────────────────────────────
def start_scheduler():
    global _scheduler
    if _scheduler and _scheduler.running:
        return

    _scheduler = BackgroundScheduler(timezone='UTC')

    # Every 5 minutes
    _scheduler.add_job(
        lambda: _with_db(_aggregate_vitals),
        trigger='interval', minutes=5, id='vitals_agg',
        name='Aggregate vitals'
    )
    # Every hour
    _scheduler.add_job(
        lambda: _with_db(_refresh_finance_kpis),
        trigger='interval', hours=1, id='finance_kpis',
        name='Refresh finance KPIs'
    )
    # Daily at 23:59
    _scheduler.add_job(
        lambda: _with_db(_daily_portfolio_snapshot),
        trigger=CronTrigger(hour=23, minute=59), id='portfolio_snap',
        name='Daily portfolio snapshot'
    )
    # Monday 08:00
    _scheduler.add_job(
        lambda: _with_db(_weekly_health_report),
        trigger=CronTrigger(day_of_week='mon', hour=8), id='weekly_health',
        name='Weekly health report'
    )

    _scheduler.start()
    log.info("✅ Scheduler started with 4 jobs")


def stop_scheduler():
    global _scheduler
    if _scheduler and _scheduler.running:
        _scheduler.shutdown(wait=False)
        log.info("Scheduler stopped")


def get_job_status() -> list:
    if not _scheduler:
        return []
    return [{
        'id':       job.id,
        'name':     job.name,
        'next_run': str(job.next_run_time),
    } for job in _scheduler.get_jobs()]
