"""
Analytics Service — Pandas-powered aggregation pipelines.
All heavy computation lives here; routes stay thin.
"""
import numpy as np
import pandas as pd
from datetime import date, datetime, timedelta
from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from models import (
    Transaction, Budget, Investment, PortfolioSnapshot,
    Vital, Activity, Sleep, Nutrition, HealthGoal
)


# ══════════════════════════════════════════════════════════════════════════════
# FINANCE ANALYTICS
# ══════════════════════════════════════════════════════════════════════════════

def get_finance_overview(db: Session, days: int = 30) -> dict:
    """KPI cards for the finance overview panel."""
    since = date.today() - timedelta(days=days)

    rows = db.query(Transaction).filter(Transaction.date >= since).all()
    if not rows:
        return _empty_finance_overview()

    df = pd.DataFrame([{
        'date': r.date, 'amount': r.amount,
        'category': r.category, 'type': r.type,
    } for r in rows])

    income  = df[df['type'] == 'income']['amount'].sum()
    expense = df[df['type'] == 'expense']['amount'].sum()
    savings = income - expense
    savings_rate = (savings / income * 100) if income > 0 else 0.0

    # MoM comparison
    prev_since = since - timedelta(days=days)
    prev_rows = db.query(Transaction).filter(
        and_(Transaction.date >= prev_since, Transaction.date < since)
    ).all()
    prev_df  = pd.DataFrame([{'amount': r.amount, 'type': r.type} for r in prev_rows]) if prev_rows else pd.DataFrame()
    prev_exp = prev_df[prev_df['type'] == 'expense']['amount'].sum() if not prev_df.empty else 0

    return {
        'income':         round(income,  2),
        'expenses':       round(expense, 2),
        'savings':        round(savings, 2),
        'savings_rate':   round(savings_rate, 1),
        'expense_change': round(((expense - prev_exp) / prev_exp * 100) if prev_exp > 0 else 0, 1),
        'transaction_count': len(df),
        'period_days':    days,
    }


def get_expense_by_category(db: Session, days: int = 30) -> list:
    """Category breakdown for donut/bar chart."""
    since = date.today() - timedelta(days=days)
    rows  = db.query(Transaction).filter(
        and_(Transaction.date >= since, Transaction.type == 'expense')
    ).all()
    if not rows:
        return []

    df = pd.DataFrame([{'category': r.category, 'amount': r.amount} for r in rows])
    grouped = df.groupby('category')['amount'].agg(['sum', 'count']).reset_index()
    grouped.columns = ['category', 'total', 'count']
    grouped['pct'] = (grouped['total'] / grouped['total'].sum() * 100).round(1)
    grouped = grouped.sort_values('total', ascending=False)

    return grouped.to_dict(orient='records')


def get_cash_flow_trend(db: Session, days: int = 90) -> list:
    """Daily income vs expense for line/area chart."""
    since = date.today() - timedelta(days=days)
    rows  = db.query(Transaction).filter(Transaction.date >= since).all()
    if not rows:
        return []

    df = pd.DataFrame([{'date': r.date, 'amount': r.amount, 'type': r.type} for r in rows])
    df['date'] = pd.to_datetime(df['date'])

    pivot = df.pivot_table(index='date', columns='type', values='amount',
                           aggfunc='sum', fill_value=0).reset_index()
    pivot.columns.name = None
    for col in ['income', 'expense']:
        if col not in pivot.columns:
            pivot[col] = 0.0
    pivot['net'] = pivot.get('income', 0) - pivot.get('expense', 0)
    pivot['date'] = pivot['date'].dt.strftime('%Y-%m-%d')

    return pivot.to_dict(orient='records')


def get_budget_vs_actual(db: Session) -> list:
    """Current month budget utilisation."""
    today = date.today()
    since = today.replace(day=1)

    budgets = {b.category: b.amount for b in db.query(Budget).all()}
    rows    = db.query(Transaction).filter(
        and_(Transaction.date >= since, Transaction.type == 'expense')
    ).all()

    df = pd.DataFrame([{'category': r.category, 'amount': r.amount} for r in rows]) \
         if rows else pd.DataFrame(columns=['category', 'amount'])

    actual = df.groupby('category')['amount'].sum().to_dict() if not df.empty else {}
    result = []
    for cat, budget in budgets.items():
        spent = actual.get(cat, 0.0)
        result.append({
            'category': cat,
            'budget':   round(budget, 2),
            'spent':    round(spent,  2),
            'remaining':round(max(0, budget - spent), 2),
            'pct_used': round((spent / budget * 100) if budget > 0 else 0, 1),
            'over_budget': spent > budget,
        })
    return sorted(result, key=lambda x: x['pct_used'], reverse=True)


def get_portfolio_history(db: Session, days: int = 90) -> list:
    """Portfolio value time series."""
    since = datetime.now() - timedelta(days=days)
    rows  = db.query(PortfolioSnapshot).filter(
        PortfolioSnapshot.snapshot_at >= since
    ).order_by(PortfolioSnapshot.snapshot_at).all()

    return [{
        'date':        r.snapshot_at.strftime('%Y-%m-%d'),
        'total_value': round(r.total_value, 2),
        'total_gain':  round(r.total_gain,  2),
        'gain_pct':    round(r.gain_pct,    3),
    } for r in rows]


def get_latest_holdings(db: Session) -> list:
    """Most recent investment data per ticker."""
    rows = db.query(Investment).order_by(
        Investment.ticker, Investment.date.desc()
    ).all()

    seen = {}
    for r in rows:
        if r.ticker not in seen:
            seen[r.ticker] = {
                'ticker':     r.ticker,
                'name':       r.name,
                'shares':     r.shares,
                'price':      round(r.price, 2),
                'value':      round(r.value, 2),
                'change_pct': round(r.change_pct, 3),
                'asset_type': r.asset_type,
            }

    holdings = list(seen.values())
    total    = sum(h['value'] for h in holdings)
    for h in holdings:
        h['allocation_pct'] = round((h['value'] / total * 100) if total > 0 else 0, 1)
    return sorted(holdings, key=lambda x: x['value'], reverse=True)


def get_transactions(db: Session, page=1, per_page=20, category=None,
                     type_filter=None, days=30) -> dict:
    since = date.today() - timedelta(days=days)
    q = db.query(Transaction).filter(Transaction.date >= since)
    if category:    q = q.filter(Transaction.category == category)
    if type_filter: q = q.filter(Transaction.type == type_filter)
    total  = q.count()
    items  = q.order_by(Transaction.date.desc()).offset((page-1)*per_page).limit(per_page).all()
    return {
        'items': [{'id': r.id, 'date': str(r.date), 'amount': r.amount,
                   'category': r.category, 'description': r.description,
                   'type': r.type, 'account': r.account} for r in items],
        'total': total, 'page': page, 'per_page': per_page,
        'pages': max(1, (total + per_page - 1) // per_page),
    }


def _empty_finance_overview():
    return {'income': 0, 'expenses': 0, 'savings': 0, 'savings_rate': 0,
            'expense_change': 0, 'transaction_count': 0, 'period_days': 30}


# ══════════════════════════════════════════════════════════════════════════════
# HEALTH ANALYTICS
# ══════════════════════════════════════════════════════════════════════════════

def get_health_overview(db: Session, days: int = 30) -> dict:
    """KPI cards for health panel."""
    since = datetime.now() - timedelta(days=days)
    since_d = since.date()

    # Vitals
    vitals = db.query(Vital).filter(Vital.recorded_at >= since).all()
    v_df   = pd.DataFrame([{'metric': r.metric, 'value': r.value} for r in vitals])

    # Activity
    acts   = db.query(Activity).filter(Activity.date >= since_d).all()
    a_df   = pd.DataFrame([{'steps': r.steps, 'calories': r.calories,
                             'active_mins': r.active_mins} for r in acts])

    # Sleep
    slp    = db.query(Sleep).filter(Sleep.date >= since_d).all()
    s_df   = pd.DataFrame([{'duration': r.duration_hrs, 'score': r.sleep_score} for r in slp])

    def metric_avg(df, col):
        return round(df[df['metric'] == col]['value'].mean(), 1) if not df.empty and 'metric' in df else 0

    return {
        'avg_heart_rate':   metric_avg(v_df, 'heart_rate'),
        'avg_spo2':         metric_avg(v_df, 'spo2'),
        'avg_bp_systolic':  metric_avg(v_df, 'bp_systolic'),
        'avg_temperature':  metric_avg(v_df, 'temperature'),
        'avg_steps':        int(a_df['steps'].mean())        if not a_df.empty else 0,
        'avg_calories':     round(a_df['calories'].mean(), 1) if not a_df.empty else 0,
        'avg_active_mins':  int(a_df['active_mins'].mean())  if not a_df.empty else 0,
        'avg_sleep_hrs':    round(s_df['duration'].mean(), 2) if not s_df.empty else 0,
        'avg_sleep_score':  int(s_df['score'].mean())         if not s_df.empty else 0,
        'period_days':      days,
    }


def get_vitals_timeseries(db: Session, metric: str, days: int = 30) -> list:
    since = datetime.now() - timedelta(days=days)
    rows  = db.query(Vital).filter(
        and_(Vital.recorded_at >= since, Vital.metric == metric)
    ).order_by(Vital.recorded_at).all()

    return [{'datetime': r.recorded_at.strftime('%Y-%m-%d %H:%M'),
             'value': round(r.value, 2), 'unit': r.unit} for r in rows]


def get_activity_trend(db: Session, days: int = 30) -> list:
    since = date.today() - timedelta(days=days)
    rows  = db.query(Activity).filter(Activity.date >= since).order_by(Activity.date).all()

    return [{'date': str(r.date), 'steps': r.steps, 'calories': round(r.calories, 1),
             'active_mins': r.active_mins, 'distance_km': round(r.distance_km, 2),
             'exercise': r.exercise or 'Rest', 'intensity': r.intensity} for r in rows]


def get_sleep_analysis(db: Session, days: int = 30) -> dict:
    since = date.today() - timedelta(days=days)
    rows  = db.query(Sleep).filter(Sleep.date >= since).order_by(Sleep.date).all()
    if not rows:
        return {'trend': [], 'summary': {}}

    df = pd.DataFrame([{
        'date': str(r.date), 'duration': r.duration_hrs, 'deep': r.deep_sleep_hrs,
        'rem': r.rem_sleep_hrs, 'light': r.light_sleep_hrs, 'score': r.sleep_score,
    } for r in rows])

    return {
        'trend': df.to_dict(orient='records'),
        'summary': {
            'avg_duration':   round(df['duration'].mean(), 2),
            'avg_score':      int(df['score'].mean()),
            'avg_deep':       round(df['deep'].mean(), 2),
            'avg_rem':        round(df['rem'].mean(), 2),
            'best_score':     int(df['score'].max()),
            'worst_score':    int(df['score'].min()),
            'nights_optimal': int((df['duration'] >= 7).sum()),
        }
    }


def get_nutrition_summary(db: Session, days: int = 7) -> dict:
    since = date.today() - timedelta(days=days)
    rows  = db.query(Nutrition).filter(Nutrition.date >= since).all()
    if not rows:
        return {'daily': [], 'averages': {}}

    df = pd.DataFrame([{
        'date': str(r.date), 'meal': r.meal,
        'calories': r.calories, 'protein_g': r.protein_g,
        'carbs_g': r.carbs_g, 'fat_g': r.fat_g, 'water_ml': r.water_ml,
    } for r in rows])

    daily = df.groupby('date').agg({
        'calories': 'sum', 'protein_g': 'sum',
        'carbs_g': 'sum', 'fat_g': 'sum', 'water_ml': 'sum',
    }).reset_index().round(1)

    return {
        'daily':    daily.to_dict(orient='records'),
        'averages': {
            'calories':  round(daily['calories'].mean(), 1),
            'protein_g': round(daily['protein_g'].mean(), 1),
            'carbs_g':   round(daily['carbs_g'].mean(), 1),
            'fat_g':     round(daily['fat_g'].mean(), 1),
            'water_ml':  round(daily['water_ml'].mean(), 1),
        }
    }


def get_health_goals_progress(db: Session) -> list:
    goals = db.query(HealthGoal).all()
    if not goals:
        return []

    today = date.today()
    since = today - timedelta(days=7)

    # Recent averages
    acts  = db.query(Activity).filter(Activity.date >= since).all()
    slp   = db.query(Sleep).filter(Sleep.date >= since).all()
    nut   = db.query(Nutrition).filter(Nutrition.date >= since).all()
    vit   = db.query(Vital).filter(Vital.recorded_at >= datetime.combine(since, datetime.min.time())).all()

    steps_avg  = np.mean([a.steps       for a in acts]) if acts else 0
    sleep_avg  = np.mean([s.duration_hrs for s in slp]) if slp else 0
    cal_avg    = sum(n.calories for n in nut) / max(1, len(set(str(n.date) for n in nut)))
    water_avg  = sum(n.water_ml for n in nut) / max(1, len(set(str(n.date) for n in nut)))
    hr_avg     = np.mean([v.value for v in vit if v.metric == 'heart_rate']) if vit else 0
    active_avg = np.mean([a.active_mins for a in acts]) if acts else 0

    actuals = {
        'steps': steps_avg, 'sleep': sleep_avg, 'heart_rate': hr_avg,
        'calories': cal_avg, 'water': water_avg, 'active_mins': active_avg,
    }

    return [{
        'metric':   g.metric,
        'target':   g.target,
        'actual':   round(actuals.get(g.metric, 0), 1),
        'unit':     g.unit,
        'pct':      round(min(100, actuals.get(g.metric, 0) / g.target * 100) if g.target > 0 else 0, 1),
        'achieved': bool(actuals.get(g.metric, 0) >= g.target),
    } for g in goals]
