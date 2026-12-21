from datetime import date
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from ..database import get_db
from .. import models, schemas
from ..auth import get_current_user

router = APIRouter(prefix="/api/budgets", tags=["budgets"])


def enrich_budget(db: Session, user_id: int, budget: models.Budget) -> schemas.BudgetOut:
    start = date(budget.year, budget.month, 1)
    # end of month
    if budget.month == 12:
        end = date(budget.year + 1, 1, 1)
    else:
        end = date(budget.year, budget.month + 1, 1)

    spent = (
        db.query(func.coalesce(func.sum(models.Transaction.amount), 0.0))
        .filter(
            models.Transaction.user_id == user_id,
            models.Transaction.type == models.TransactionType.expense,
            models.Transaction.category == budget.category,
            models.Transaction.date >= start,
            models.Transaction.date < end,
        )
        .scalar()
    )
    spent = float(spent or 0.0)
    limit = float(budget.limit_amount)
    remaining = max(limit - spent, 0.0)
    utilization = (spent / limit * 100) if limit > 0 else 0.0
    if utilization >= 100:
        status = "exceeded"
    elif utilization >= 80:
        status = "warning"
    else:
        status = "ok"

    return schemas.BudgetOut(
        id=budget.id,
        user_id=budget.user_id,
        category=budget.category,
        month=budget.month,
        year=budget.year,
        limit_amount=limit,
        spent_amount=round(spent, 2),
        remaining_amount=round(remaining, 2),
        utilization_percent=round(utilization, 2),
        status=status,
        created_at=budget.created_at,
        updated_at=budget.updated_at,
    )


@router.get("", response_model=List[schemas.BudgetOut])
def list_budgets(
    month: int | None = None,
    year: int | None = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    q = db.query(models.Budget).filter(models.Budget.user_id == current_user.id)
    if month:
        q = q.filter(models.Budget.month == month)
    if year:
        q = q.filter(models.Budget.year == year)
    q = q.order_by(models.Budget.year.desc(), models.Budget.month.desc(), models.Budget.category.asc())
    budgets = q.all()
    return [enrich_budget(db, current_user.id, b) for b in budgets]


@router.post("", response_model=schemas.BudgetOut, status_code=201)
def create_budget(
    payload: schemas.BudgetCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    existing = (
        db.query(models.Budget)
        .filter(
            models.Budget.user_id == current_user.id,
            models.Budget.category == payload.category,
            models.Budget.month == payload.month,
            models.Budget.year == payload.year,
        )
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="A budget for this category and month already exists.")

    budget = models.Budget(user_id=current_user.id, **payload.model_dump())
    db.add(budget)
    db.commit()
    db.refresh(budget)
    return enrich_budget(db, current_user.id, budget)


@router.put("/{budget_id}", response_model=schemas.BudgetOut)
def update_budget(
    budget_id: int,
    payload: schemas.BudgetUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    budget = (
        db.query(models.Budget)
        .filter(models.Budget.id == budget_id, models.Budget.user_id == current_user.id)
        .first()
    )
    if not budget:
        raise HTTPException(status_code=404, detail="Budget not found.")

    data = payload.model_dump(exclude_unset=True)
    # Check duplicate if key fields change
    new_category = data.get("category", budget.category)
    new_month = data.get("month", budget.month)
    new_year = data.get("year", budget.year)
    dup = (
        db.query(models.Budget)
        .filter(
            models.Budget.user_id == current_user.id,
            models.Budget.id != budget.id,
            models.Budget.category == new_category,
            models.Budget.month == new_month,
            models.Budget.year == new_year,
        )
        .first()
    )
    if dup:
        raise HTTPException(status_code=400, detail="A budget for this category and month already exists.")

    for k, v in data.items():
        setattr(budget, k, v)
    db.commit()
    db.refresh(budget)
    return enrich_budget(db, current_user.id, budget)


@router.delete("/{budget_id}", status_code=204)
def delete_budget(
    budget_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    budget = (
        db.query(models.Budget)
        .filter(models.Budget.id == budget_id, models.Budget.user_id == current_user.id)
        .first()
    )
    if not budget:
        raise HTTPException(status_code=404, detail="Budget not found.")
    db.delete(budget)
    db.commit()
    return None
