"""
Seed the database with 365 days of realistic finance + health data.
Run: python database/seed.py
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import numpy as np
import pandas as pd
from datetime import date, datetime, timedelta
from database.connection import engine, SessionLocal
from database.connection import Base
from models import (
    Transaction, Budget, Investment, PortfolioSnapshot,
    Vital, Activity, Sleep, Nutrition, HealthGoal
)

np.random.seed(2024)
BASE_DATE = date.today() - timedelta(days=365)
TODAY     = date.today()


def date_range(start=BASE_DATE, end=TODAY):
    d = start
    while d <= end:
        yield d
        d += timedelta(days=1)


# ── FINANCE DATA ──────────────────────────────────────────────────────────────
INCOME_CATEGORIES = {
    'Salary':     (4500, 0),
    'Freelance':  (800,  600),
    'Dividends':  (200,  150),
    'Interest':   (45,   20),
}

EXPENSE_CATEGORIES = {
    'Housing':       (1450, 50,   'Rent + utilities'),
    'Food & Dining': (420,  120,  'Groceries & restaurants'),
    'Transport':     (180,  60,   'Gas, transit, ride-share'),
    'Healthcare':    (95,   80,   'Copays, prescriptions'),
    'Entertainment': (110,  70,   'Streaming, events'),
    'Shopping':      (200,  150,  'Clothing, electronics'),
    'Education':     (60,   40,   'Courses, books'),
    'Utilities':     (130,  30,   'Internet, phone'),
    'Fitness':       (55,   20,   'Gym, classes'),
    'Travel':        (0,    350,  'Flights, hotels'),
}

TICKERS = [
    ('AAPL',  'Apple Inc.',         180.0, 'stock'),
    ('MSFT',  'Microsoft Corp.',    420.0, 'stock'),
    ('GOOGL', 'Alphabet Inc.',      175.0, 'stock'),
    ('NVDA',  'NVIDIA Corp.',       780.0, 'stock'),
    ('VTI',   'Vanguard Total Mkt', 245.0, 'etf'),
    ('BTC',   'Bitcoin',            62000.0,'crypto'),
    ('AGG',   'iShares Core Bond',  97.0,  'bond'),
]
SHARES = [25, 15, 30, 12, 50, 0.15, 40]


def seed_finance(db):
    print("  Seeding finance data...")

    # Transactions
    transactions = []
    for d in date_range():
        # Monthly income (1st of month)
        if d.day == 1:
            for cat, (base, var) in INCOME_CATEGORIES.items():
                amt = base + np.random.normal(0, var) if var > 0 else base
                if cat == 'Freelance' and np.random.random() < 0.4:
                    continue  # Not every month
                if amt > 0:
                    transactions.append(Transaction(
                        date=d, amount=round(abs(amt), 2), category=cat,
                        description=f'{cat} payment', type='income', account='Checking'
                    ))

        # Daily expenses (1–4 per day)
        n_expenses = np.random.choice([0, 1, 2, 3, 4], p=[0.15, 0.35, 0.30, 0.15, 0.05])
        cats_today = np.random.choice(list(EXPENSE_CATEGORIES.keys()), n_expenses, replace=False)
        for cat in cats_today:
            base, var, desc = EXPENSE_CATEGORIES[cat]
            if cat == 'Travel' and np.random.random() < 0.95:
                continue
            amt = max(5, base / 4 + np.random.normal(0, var / 3))
            transactions.append(Transaction(
                date=d, amount=round(amt, 2), category=cat,
                description=desc, type='expense', account='Checking'
            ))

    db.bulk_save_objects(transactions)

    # Budgets
    budgets = [
        Budget(category='Housing',       amount=1500, period='monthly'),
        Budget(category='Food & Dining', amount=450,  period='monthly'),
        Budget(category='Transport',     amount=200,  period='monthly'),
        Budget(category='Entertainment', amount=150,  period='monthly'),
        Budget(category='Shopping',      amount=250,  period='monthly'),
        Budget(category='Healthcare',    amount=120,  period='monthly'),
        Budget(category='Utilities',     amount=150,  period='monthly'),
        Budget(category='Fitness',       amount=70,   period='monthly'),
    ]
    db.bulk_save_objects(budgets)

    # Investments — daily portfolio snapshots
    investments = []
    snapshots   = []
    prices = np.array([t[2] for t in TICKERS], dtype=float)

    for i, d in enumerate(date_range()):
        # Random walk prices
        daily_returns = np.random.normal(0.0003, 0.018, len(TICKERS))
        prices = prices * (1 + daily_returns)

        total_value = sum(prices[j] * SHARES[j] for j in range(len(TICKERS)))
        base_value  = sum(TICKERS[j][2] * SHARES[j] for j in range(len(TICKERS)))
        total_gain  = total_value - base_value
        gain_pct    = (total_gain / base_value) * 100

        # Record weekly investment snapshots
        if i % 7 == 0:
            for j, (ticker, name, _, atype) in enumerate(TICKERS):
                investments.append(Investment(
                    date=d, ticker=ticker, name=name,
                    shares=SHARES[j], price=round(prices[j], 2),
                    value=round(prices[j] * SHARES[j], 2),
                    change_pct=round(daily_returns[j] * 100, 3),
                    asset_type=atype
                ))

        snapshots.append(PortfolioSnapshot(
            snapshot_at=datetime.combine(d, datetime.min.time()),
            total_value=round(total_value, 2),
            total_gain=round(total_gain, 2),
            gain_pct=round(gain_pct, 3),
        ))

    db.bulk_save_objects(investments)
    db.bulk_save_objects(snapshots)
    print(f"    ✅ {len(transactions)} transactions, {len(investments)} investment records, {len(snapshots)} snapshots")


# ── HEALTH DATA ───────────────────────────────────────────────────────────────
def seed_health(db):
    print("  Seeding health data...")
    vitals = []
    activities = []
    sleep_logs = []
    nutrition  = []

    for d in date_range():
        day_of_week = d.weekday()  # 0=Mon, 6=Sun
        is_weekend  = day_of_week >= 5

        # ── Vitals (3× per day)
        for hour in [7, 13, 21]:
            dt = datetime.combine(d, datetime.min.time()).replace(hour=hour)

            # Heart rate: higher after exercise, lower at rest
            hr_base = 62 + np.random.normal(0, 4)
            if hour == 13: hr_base += np.random.uniform(5, 15)
            vitals.append(Vital(recorded_at=dt, metric='heart_rate',
                                value=round(max(48, hr_base), 1), unit='bpm'))

            # Blood pressure systolic
            bp = 115 + np.random.normal(0, 8) + (5 if is_weekend else 0)
            vitals.append(Vital(recorded_at=dt, metric='bp_systolic',
                                value=round(bp, 1), unit='mmHg'))

            # SpO2
            spo2 = min(100, max(94, np.random.normal(97.8, 0.8)))
            vitals.append(Vital(recorded_at=dt, metric='spo2',
                                value=round(spo2, 1), unit='%'))

            # Temperature (morning only)
            if hour == 7:
                temp = np.random.normal(98.4, 0.3)
                vitals.append(Vital(recorded_at=dt, metric='temperature',
                                    value=round(temp, 1), unit='°F'))

        # ── Activity
        base_steps = 9000 if not is_weekend else 12000
        steps = max(1500, int(np.random.normal(base_steps, 2000)))
        cal   = steps * 0.042 + np.random.normal(0, 30)
        exercises = ['Running', 'Cycling', 'Yoga', 'Swimming', 'Walking', 'HIIT', 'Weightlifting', None]
        exercise_prob = [0.12, 0.10, 0.08, 0.06, 0.15, 0.08, 0.10, 0.31]
        ex = np.random.choice(exercises, p=exercise_prob)
        activities.append(Activity(
            date=d, steps=steps, calories=round(cal, 1),
            active_mins=int(steps / 100 + np.random.uniform(10, 40)),
            distance_km=round(steps * 0.00075, 2),
            exercise=ex,
            intensity='high' if ex in ['Running','HIIT','Swimming'] else 'moderate' if ex else 'low',
        ))

        # ── Sleep
        bed_h   = 22 + np.random.randint(-1, 2) + (1 if is_weekend else 0)
        bed_m   = np.random.randint(0, 60)
        dur     = np.random.normal(7.2, 0.7) + (0.5 if is_weekend else 0)
        dur     = round(max(4.0, min(10.0, dur)), 2)
        deep    = round(dur * np.random.uniform(0.18, 0.25), 2)
        rem     = round(dur * np.random.uniform(0.20, 0.28), 2)
        light   = round(dur - deep - rem, 2)
        score   = int(min(100, max(40, 65 + (dur - 7) * 8 + np.random.normal(0, 5))))
        sleep_logs.append(Sleep(
            date=d,
            bedtime=f"{bed_h%24:02d}:{bed_m:02d}",
            wake_time=f"{int((bed_h + dur) % 24):02d}:{int((bed_m + (dur % 1)*60) % 60):02d}",
            duration_hrs=dur,
            deep_sleep_hrs=max(0, deep),
            rem_sleep_hrs=max(0, rem),
            light_sleep_hrs=max(0, light),
            sleep_score=score,
        ))

        # ── Nutrition (3-4 meals/day)
        meals_data = {
            'breakfast': (450, 30, 55, 15, 5),
            'lunch':     (650, 40, 70, 20, 8),
            'dinner':    (700, 45, 75, 25, 10),
            'snack':     (200, 8,  25, 8,  3),
        }
        for meal, (base_cal, prot, carbs, fat, fiber) in meals_data.items():
            if meal == 'snack' and np.random.random() < 0.25:
                continue
            noise = lambda x: max(0, x + np.random.normal(0, x * 0.15))
            nutrition.append(Nutrition(
                date=d, meal=meal,
                food_item=f'{meal.capitalize()} — balanced meal',
                calories=round(noise(base_cal), 1),
                protein_g=round(noise(prot), 1),
                carbs_g=round(noise(carbs), 1),
                fat_g=round(noise(fat), 1),
                fiber_g=round(noise(fiber), 1),
                water_ml=round(np.random.uniform(200, 600), 0),
            ))

    # Health Goals
    goals = [
        HealthGoal(metric='steps',        target=10000, unit='steps/day'),
        HealthGoal(metric='sleep',        target=8.0,   unit='hours'),
        HealthGoal(metric='heart_rate',   target=70,    unit='bpm resting'),
        HealthGoal(metric='calories',     target=2000,  unit='kcal/day'),
        HealthGoal(metric='water',        target=2500,  unit='ml/day'),
        HealthGoal(metric='active_mins',  target=30,    unit='min/day'),
    ]

    db.bulk_save_objects(vitals)
    db.bulk_save_objects(activities)
    db.bulk_save_objects(sleep_logs)
    db.bulk_save_objects(nutrition)
    db.bulk_save_objects(goals)
    print(f"    ✅ {len(vitals)} vitals, {len(activities)} activities, {len(sleep_logs)} sleep logs, {len(nutrition)} nutrition entries")


def run_seed():
    print("\n🌱 Seeding database...")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # Clear existing data
        for Model in [Transaction, Budget, Investment, PortfolioSnapshot,
                      Vital, Activity, Sleep, Nutrition, HealthGoal]:
            db.query(Model).delete()
        db.commit()

        seed_finance(db)
        seed_health(db)
        db.commit()
        print("\n✅ Database seeded successfully!\n")
    except Exception as e:
        db.rollback()
        print(f"\n❌ Seed failed: {e}")
        raise
    finally:
        db.close()


if __name__ == '__main__':
    run_seed()
