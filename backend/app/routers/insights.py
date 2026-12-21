from datetime import date
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..database import get_db
from .. import models, schemas
from ..auth import get_current_user
from ..services.analytics import get_category_expenses, get_month_totals, get_monthly_trend
from ..services.insights_engine import generate_insights, predict_month_end
import calendar

router = APIRouter(prefix="/api/insights", tags=["insights"])


@router.get("", response_model=dict)
def get_insights(
    month: int | None = None,
    year: int | None = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    today = date.today()
    month = month or today.month
    year = year or today.year
    prev_month = month - 1 or 12
    prev_year = year if month > 1 else year - 1

    totals = get_month_totals(db, current_user.id, year, month)
    prev_totals = get_month_totals(db, current_user.id, prev_year, prev_month)
    income = totals["income"]
    expenses = totals["expense"]
    prev_expenses = prev_totals["expense"]
    savings_rate = round(((income - expenses) / income * 100), 2) if income > 0 else 0.0

    # budget adherence
    from .budgets import enrich_budget
    budgets = (
        db.query(models.Budget)
        .filter(models.Budget.user_id == current_user.id, models.Budget.month == month, models.Budget.year == year)
        .all()
    )
    enriched_budgets = [enrich_budget(db, current_user.id, b) for b in budgets]
    budgets_on_track = sum(1 for b in enriched_budgets if b.status != "exceeded")
    budget_adherence = round((budgets_on_track / len(enriched_budgets) * 100), 2) if enriched_budgets else 100.0

    # spending consistency
    from sqlalchemy import func
    start = date(year, month, 1)
    end = date(year + 1, 1, 1) if month == 12 else date(year, month + 1, 1)
    daily_rows = (
        db.query(func.coalesce(func.sum(models.Transaction.amount), 0.0))
        .filter(
            models.Transaction.user_id == current_user.id,
            models.Transaction.type == models.TransactionType.expense,
            models.Transaction.date >= start,
            models.Transaction.date < end,
        )
        .group_by(models.Transaction.date)
        .all()
    )
    consistency_score = 100.0
    consistency_label = "No expense data"
    if len(daily_rows) >= 3:
        values = [float(r[0]) for r in daily_rows]
        mean_d = sum(values) / len(values)
        std_d = (sum((x - mean_d) ** 2 for x in values) / len(values)) ** 0.5
        cv = (std_d / mean_d * 100) if mean_d > 0 else 0
        consistency_score = round(max(0, min(100, 100 - cv / 2)), 2)
        consistency_label = "Consistent" if cv < 60 else "Moderately variable" if cv < 120 else "Highly variable"

    # balance trend (last 6 months net)
    trend = get_monthly_trend(db, current_user.id, months=6)
    balance_trend = "stable"
    if len(trend) >= 2:
        recent = trend[-1]["savings"]
        earlier = trend[0]["savings"]
        if recent > earlier + 50:
            balance_trend = "improving"
        elif recent < earlier - 50:
            balance_trend = "declining"

    prediction = predict_month_end(db, current_user.id, year, month)
    insights = generate_insights(db, current_user.id, year, month)

    # category comparison
    current_cats = {c["category"]: c["amount"] for c in get_category_expenses(db, current_user.id, year, month)}
    prev_cats = {c["category"]: c["amount"] for c in get_category_expenses(db, current_user.id, prev_year, prev_month)}
    all_cats = sorted(set(current_cats.keys()) | set(prev_cats.keys()))
    category_comparison = []
    for c in all_cats:
        cur = current_cats.get(c, 0.0)
        prev = prev_cats.get(c, 0.0)
        change = ((cur - prev) / prev * 100) if prev > 0 else None
        category_comparison.append({
            "category": c,
            "current": round(cur, 2),
            "previous": round(prev, 2),
            "change_percent": round(change, 2) if change is not None else None,
        })
    category_comparison.sort(key=lambda x: x["current"], reverse=True)

    return {
        "month": month,
        "year": year,
        "month_name": calendar.month_name[month],
        "summary": {
            "income": round(income, 2),
            "expenses": round(expenses, 2),
            "previous_expenses": round(prev_expenses, 2),
            "savings_rate": savings_rate,
            "budget_adherence": budget_adherence,
            "consistency_score": consistency_score,
            "consistency_label": consistency_label,
            "balance_trend": balance_trend,
        },
        "category_breakdown": get_category_expenses(db, current_user.id, year, month),
        "category_comparison": category_comparison,
        "monthly_trend": trend,
        "prediction": prediction,
        "insights": insights,
    }
