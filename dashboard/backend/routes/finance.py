from flask import Blueprint, request, jsonify
from database.connection import SessionLocal
from services import analytics as svc

finance_bp = Blueprint("finance", __name__, url_prefix="/api/finance")


def _db():
    return SessionLocal()


@finance_bp.get("/overview")
def overview():
    days = int(request.args.get("days", 30))
    db = _db()
    try:
        return jsonify(svc.get_finance_overview(db, days))
    finally:
        db.close()


@finance_bp.get("/expenses/categories")
def expense_categories():
    days = int(request.args.get("days", 30))
    db = _db()
    try:
        return jsonify(svc.get_expense_by_category(db, days))
    finally:
        db.close()


@finance_bp.get("/cashflow")
def cashflow():
    days = int(request.args.get("days", 90))
    db = _db()
    try:
        return jsonify(svc.get_cash_flow_trend(db, days))
    finally:
        db.close()


@finance_bp.get("/budget")
def budget():
    db = _db()
    try:
        return jsonify(svc.get_budget_vs_actual(db))
    finally:
        db.close()


@finance_bp.get("/portfolio/history")
def portfolio_history():
    days = int(request.args.get("days", 90))
    db = _db()
    try:
        return jsonify(svc.get_portfolio_history(db, days))
    finally:
        db.close()


@finance_bp.get("/portfolio/holdings")
def holdings():
    db = _db()
    try:
        return jsonify(svc.get_latest_holdings(db))
    finally:
        db.close()


@finance_bp.get("/transactions")
def transactions():
    db = _db()
    try:
        return jsonify(svc.get_transactions(
            db,
            page=int(request.args.get("page", 1)),
            per_page=int(request.args.get("per_page", 20)),
            category=request.args.get("category"),
            type_filter=request.args.get("type"),
            days=int(request.args.get("days", 30)),
        ))
    finally:
        db.close()