from datetime import date
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import desc
from ..database import get_db
from .. import models, schemas
from ..auth import get_current_user
from ..services.analytics import (
    get_month_totals,
    get_category_expenses,
    get_monthly_trend,
    get_weekly_spending,
    get_budget_utilization,
)
from ..services.insights_engine import generate_insights
from .budgets import enrich_budget
from .goals import enrich_goal

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("", response_model=schemas.DashboardResponse)
def get_dashboard(
    month: int | None = None,
    year: int | None = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    today = date.today()
    month = month or today.month
    year = year or today.year

    totals = get_month_totals(db, current_user.id, year, month)
    income = totals["income"]
    expenses = totals["expense"]
    balance = income - expenses
    savings_rate = round((balance / income * 100), 2) if income > 0 else 0.0

    # total savings from goals (current amounts) as "total savings" metric
    goals = (
        db.query(models.SavingsGoal)
        .filter(models.SavingsGoal.user_id == current_user.id)
        .order_by(models.SavingsGoal.target_date.asc())
        .all()
    )
    total_savings = round(sum(float(g.current_amount) for g in goals), 2)

    budget_util = get_budget_utilization(db, current_user.id, year, month)

    tx_count = (
        db.query(models.Transaction)
        .filter(models.Transaction.user_id == current_user.id)
        .count()
    )

    summary = schemas.DashboardSummary(
        total_income=round(income, 2),
        total_expenses=round(expenses, 2),
        available_balance=round(balance, 2),
        total_savings=total_savings,
        savings_rate=savings_rate,
        budget_utilization=budget_util,
        month=month,
        year=year,
        transaction_count=tx_count,
    )

    recent = (
        db.query(models.Transaction)
        .filter(models.Transaction.user_id == current_user.id)
        .order_by(desc(models.Transaction.date), desc(models.Transaction.id))
        .limit(8)
        .all()
    )

    budgets = (
        db.query(models.Budget)
        .filter(models.Budget.user_id == current_user.id, models.Budget.month == month, models.Budget.year == year)
        .order_by(models.Budget.category.asc())
        .all()
    )

    insights = generate_insights(db, current_user.id, year, month)

    return schemas.DashboardResponse(
        summary=summary,
        monthly_trend=get_monthly_trend(db, current_user.id, months=6),
        category_breakdown=get_category_expenses(db, current_user.id, year, month),
        weekly_spending=get_weekly_spending(db, current_user.id, year, month),
        recent_transactions=recent,
        budgets=[enrich_budget(db, current_user.id, b) for b in budgets],
        goals=[enrich_goal(db, current_user.id, g) for g in goals],
        insights=insights,
    )
