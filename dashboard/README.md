# 📊 DataFlow — Finance & Health Dashboard

A full-stack analytics dashboard with Flask + React + Pandas + Plotly/D3.js.

## 🚀 Quick Start

### Local (SQLite — zero setup)
```bash
# Terminal 1: Backend
cd dashboard/backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python app.py           # auto-seeds 6,300+ records

# Terminal 2: Frontend
cd dashboard/frontend
npm install && npm start
```
Open http://localhost:3000

### Docker (PostgreSQL included)
```bash
cd dashboard
docker-compose up --build
```

## 📡 API Endpoints (16 total)

| Endpoint | Description |
|----------|-------------|
| GET /api/finance/overview?days=30 | Income, expenses, savings KPIs |
| GET /api/finance/expenses/categories | Category breakdown |
| GET /api/finance/cashflow | Daily cash flow time series |
| GET /api/finance/budget | Budget vs actual (current month) |
| GET /api/finance/portfolio/history | Portfolio value history |
| GET /api/finance/portfolio/holdings | Current holdings + allocation |
| GET /api/finance/transactions | Paginated transaction list |
| GET /api/health/overview | Avg HR, SpO2, steps, sleep score |
| GET /api/health/vitals/<metric> | Vital signs time series |
| GET /api/health/activity | Steps, calories, exercise trend |
| GET /api/health/sleep | Sleep stages + quality score |
| GET /api/health/nutrition | Daily macro breakdown |
| GET /api/health/goals | Progress vs targets |
| GET /api/analytics/combined-overview | All KPIs in one call |
| GET /api/analytics/scheduler/jobs | Live cron job status |
| GET /api/analytics/correlation | Steps ↔ spend correlation |

## ⏰ Scheduled Jobs (APScheduler)

| Job | Schedule | Action |
|-----|----------|--------|
| vitals_agg | Every 5 min | Rolling 1h averages for vitals |
| finance_kpis | Every hour | Recalculate income/expense KPIs |
| portfolio_snap | Daily 23:59 | End-of-day portfolio snapshot |
| weekly_health | Mon 08:00 | Weekly health summary report |

## 🗄️ Database

SQLite by default. Set DATABASE_URL env var for PostgreSQL/MySQL:
```
DATABASE_URL=postgresql://user:pass@localhost/dashboard
```

## 📊 Seeded Data (365 days)

- 560 transactions (income + expenses)
- 366 daily activity logs
- 3,660 vital sign readings
- 366 sleep logs
- 1,373 nutrition entries
- 366 portfolio snapshots
- 371 investment records

**Total: 6,300+ records**
