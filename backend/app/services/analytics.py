from datetime import date, timedelta
from collections import defaultdict
from typing import List, Dict, Tuple
from sqlalchemy.orm import Session
from sqlalchemy import func
from .. import models


def month_range(year: int, month: int) -> Tuple[date, date]:
    start = date(year, month, 1)
    if month == 12:
        end = date(year + 1, 1, 1)
    else:
        end = date(year, month + 1, 1)
    return start, end


def get_month_totals(db: Session, user_id: int, year: int, month: int) -> Dict[str, float]:
    start, end = month_range(year, month)
    rows = (
        db.query(models.Transaction.type, func.coalesce(func.sum(models.Transaction.amount), 0.0))
        .filter(
            models.Transaction.user_id == user_id,
            models.Transaction.date >= start,
            models.Transaction.date < end,
        )
        .group_by(models.Transaction.type)
        .all()
    )
    totals = {"income": 0.0, "expense": 0.0}
    for t, amount in rows:
        key = t.value if hasattr(t, "value") else str(t)
        totals[key] = float(amount or 0.0)
    return totals


def get_category_expenses(db: Session, user_id: int, year: int, month: int) -> List[Dict]:
    start, end = month_range(year, month)
    rows = (
        db.query(models.Transaction.category, func.coalesce(func.sum(models.Transaction.amount), 0.0))
        .filter(
            models.Transaction.user_id == user_id,
            models.Transaction.type == models.TransactionType.expense,
            models.Transaction.date >= start,
            models.Transaction.date < end,
        )
        .group_by(models.Transaction.category)
        .order_by(func.sum(models.Transaction.amount).desc())
        .all()
    )
    total = sum(float(a or 0) for _, a in rows)
    result = []
    for cat, amount in rows:
        amt = float(amount or 0.0)
        result.append(
            {
                "category": cat,
                "amount": round(amt, 2),
                "percentage": round((amt / total * 100) if total > 0 else 0.0, 2),
            }
        )
    return result


def get_monthly_trend(db: Session, user_id: int, months: int = 6) -> List[Dict]:
    """Return last `months` months including current month."""
    today = date.today()
    # build month list
    points = []
    y, m = today.year, today.month
    # go back months-1
    month_list = []
    for i in range(months - 1, -1, -1):
        mm = m - i
        yy = y
        while mm <= 0:
            mm += 12
            yy -= 1
        month_list.append((yy, mm))

    import calendar

    for yy, mm in month_list:
        totals = get_month_totals(db, user_id, yy, mm)
        income = totals["income"]
        expenses = totals["expense"]
        points.append(
            {
                "month": f"{calendar.month_abbr[mm]} {yy}",
                "income": round(income, 2),
                "expenses": round(expenses, 2),
                "savings": round(income - expenses, 2),
            }
        )
    return points


def get_weekly_spending(db: Session, user_id: int, year: int, month: int) -> List[Dict]:
    start, end = month_range(year, month)
    rows = (
        db.query(models.Transaction.date, func.coalesce(func.sum(models.Transaction.amount), 0.0))
        .filter(
            models.Transaction.user_id == user_id,
            models.Transaction.type == models.TransactionType.expense,
            models.Transaction.date >= start,
            models.Transaction.date < end,
        )
        .group_by(models.Transaction.date)
        .all()
    )
    by_day = {d: float(a or 0) for d, a in rows}

    # bucket into weeks of month (1-7, 8-14, 15-21, 22-end)
    buckets = [
        {"label": "Week 1", "start": 1, "end": 7, "amount": 0.0},
        {"label": "Week 2", "start": 8, "end": 14, "amount": 0.0},
        {"label": "Week 3", "start": 15, "end": 21, "amount": 0.0},
        {"label": "Week 4", "start": 22, "end": 31, "amount": 0.0},
    ]
    for d, amt in by_day.items():
        for b in buckets:
            if b["start"] <= d.day <= b["end"]:
                b["amount"] += amt
                break
    return [{"week": b["label"], "amount": round(b["amount"], 2)} for b in buckets]


def get_budget_utilization(db: Session, user_id: int, year: int, month: int) -> float:
    budgets = (
        db.query(models.Budget)
        .filter(models.Budget.user_id == user_id, models.Budget.year == year, models.Budget.month == month)
        .all()
    )
    if not budgets:
        return 0.0
    total_limit = sum(float(b.limit_amount) for b in budgets)
    if total_limit <= 0:
        return 0.0
    start, end = month_range(year, month)
    # total spent in budgeted categories for the month
    budgeted_cats = [b.category for b in budgets]
    spent = (
        db.query(func.coalesce(func.sum(models.Transaction.amount), 0.0))
        .filter(
            models.Transaction.user_id == user_id,
            models.Transaction.type == models.TransactionType.expense,
            models.Transaction.date >= start,
            models.Transaction.date < end,
            models.Transaction.category.in_(budgeted_cats),
        )
        .scalar()
    )
    return round((float(spent or 0.0) / total_limit) * 100, 2)
