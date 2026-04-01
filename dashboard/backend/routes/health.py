from flask import Blueprint, request, jsonify
from database.connection import SessionLocal
from services import analytics as svc

health_bp = Blueprint("health", __name__, url_prefix="/api/health")


def _db():
    return SessionLocal()


@health_bp.get("/overview")
def overview():
    days = int(request.args.get("days", 30))
    db = _db()
    try:
        return jsonify(svc.get_health_overview(db, days))
    finally:
        db.close()


@health_bp.get("/vitals/<metric>")
def vitals(metric):
    valid = {"heart_rate", "spo2", "bp_systolic", "temperature"}
    if metric not in valid:
        return jsonify({"error": f"metric must be one of {valid}"}), 400
    days = int(request.args.get("days", 30))
    db = _db()
    try:
        return jsonify(svc.get_vitals_timeseries(db, metric, days))
    finally:
        db.close()


@health_bp.get("/activity")
def activity():
    days = int(request.args.get("days", 30))
    db = _db()
    try:
        return jsonify(svc.get_activity_trend(db, days))
    finally:
        db.close()


@health_bp.get("/sleep")
def sleep():
    days = int(request.args.get("days", 30))
    db = _db()
    try:
        return jsonify(svc.get_sleep_analysis(db, days))
    finally:
        db.close()


@health_bp.get("/nutrition")
def nutrition():
    days = int(request.args.get("days", 7))
    db = _db()
    try:
        return jsonify(svc.get_nutrition_summary(db, days))
    finally:
        db.close()


@health_bp.get("/goals")
def goals():
    db = _db()
    try:
        return jsonify(svc.get_health_goals_progress(db))
    finally:
        db.close()